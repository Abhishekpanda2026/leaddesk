'use server';

import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { writeAuditLog } from '@/lib/admin-audit';
import { requireSuperAdmin } from '@/lib/auth';
import { sendEmail } from '@/lib/email';
import {
  clientWelcomeTemplate,
  passwordResetTemplate,
  testEmailTemplate,
} from '@/lib/email/templates';
import {
  IMPERSONATION_COOKIE_NAME,
  IMPERSONATION_TTL_MS,
  signImpersonationCookie,
  verifyImpersonationCookie,
} from '@/lib/impersonation';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  adminTenantIdSchema,
  createClientSchema,
  demoRequestIdSchema,
  toggleTenantStatusSchema,
  updateClientFeaturesSchema,
  updateClientPlanSchema,
} from '@/lib/validators/admin';
import type { DemoRequest, Profile, Tenant } from '@/types/database';

function generateStrongPassword(): string {
  return `Ld#${randomBytes(6).toString('base64url')}9!`;
}

function buildClientSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28);
  const suffix = randomBytes(3).toString('hex');
  return `${base || 'client'}-${suffix}`;
}

export interface CreateClientActionState {
  success?: boolean;
  emailSent?: boolean;
  emailError?: string;
  error?: string;
  fieldErrors?: {
    business_name?: string;
    owner_name?: string;
    owner_email?: string;
    owner_whatsapp?: string;
    business_type?: string;
    plan?: string;
  };
  credentials?: {
    tenantId: string;
    tenantName: string;
    loginUrl: string;
    email: string;
    password: string;
  };
}

export async function createClientAction(
  _prevState: CreateClientActionState,
  formData: FormData
): Promise<CreateClientActionState> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = createClientSchema.safeParse({
    business_name: formData.get('business_name') ?? '',
    owner_name: formData.get('owner_name') ?? '',
    owner_email: formData.get('owner_email') ?? '',
    owner_whatsapp: formData.get('owner_whatsapp') ?? '',
    business_type: formData.get('business_type') || 'coaching',
    plan: formData.get('plan') || 'trial',
  });

  if (!parsed.success) {
    const fieldErrors: CreateClientActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<
        CreateClientActionState['fieldErrors']
      >;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  const admin = createAdminClient();
  const password = generateStrongPassword();
  let createdTenantId: string | null = null;
  let createdUserId: string | null = null;

  try {
    const { data: tenant, error: tenantError } = await admin
      .from('tenants')
      .insert({
        name: parsed.data.business_name,
        slug: buildClientSlug(parsed.data.business_name),
        business_type: parsed.data.business_type,
        plan: parsed.data.plan,
        status: 'active',
        is_demo: false,
        owner_whatsapp: parsed.data.owner_whatsapp,
      })
      .select('*')
      .single<Tenant>();

    if (tenantError || !tenant) {
      throw new Error(tenantError?.message || 'Could not create client.');
    }
    createdTenantId = tenant.id;

    const { data: authRes, error: authError } =
      await admin.auth.admin.createUser({
        email: parsed.data.owner_email,
        password,
        email_confirm: true,
        user_metadata: { full_name: parsed.data.owner_name },
      });

    if (authError || !authRes.user) {
      if (authError?.message.toLowerCase().includes('already')) {
        await admin.from('tenants').delete().eq('id', tenant.id);
        return { error: 'A user with this email already exists.' };
      }
      throw new Error(authError?.message || 'Could not create owner login.');
    }
    createdUserId = authRes.user.id;

    const { error: profileError } = await admin.from('profiles').insert({
      id: createdUserId,
      tenant_id: tenant.id,
      role: 'owner',
      full_name: parsed.data.owner_name,
      phone: parsed.data.owner_whatsapp,
    });

    if (profileError) {
      throw new Error(profileError.message);
    }

    const appUrl = (
      process.env.APP_URL?.trim() || 'http://localhost:3000'
    ).replace(/\/+$/, '');
    const loginUrl = `${appUrl}/login`;

    const welcomeTemplate = clientWelcomeTemplate({
      ownerName: parsed.data.owner_name,
      businessName: tenant.name,
      loginUrl,
      email: parsed.data.owner_email,
      password,
    });

    const emailRes = await sendEmail({
      to: parsed.data.owner_email,
      ...welcomeTemplate,
      tenantId: tenant.id,
    });

    await writeAuditLog({
      actorId: actor.user.id,
      tenantId: tenant.id,
      action: 'client_created',
      meta: {
        business_name: tenant.name,
        owner_email: parsed.data.owner_email,
        plan: tenant.plan,
        business_type: tenant.business_type,
        email_sent: emailRes.ok,
      },
    });

    revalidatePath('/admin');
    revalidatePath('/admin/clients');

    return {
      success: true,
      emailSent: emailRes.ok,
      emailError: emailRes.error,
      credentials: {
        tenantId: tenant.id,
        tenantName: tenant.name,
        loginUrl,
        email: parsed.data.owner_email,
        password,
      },
    };
  } catch (err) {
    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId);
    }
    if (createdTenantId) {
      await admin.from('tenants').delete().eq('id', createdTenantId);
    }
    return {
      error:
        err instanceof Error
          ? err.message
          : 'Could not create client account.',
    };
  }
}

export interface UpdatePlanActionState {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function updateClientPlanAction(
  _prevState: UpdatePlanActionState,
  formData: FormData
): Promise<UpdatePlanActionState> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = updateClientPlanSchema.safeParse({
    tenant_id: formData.get('tenant_id'),
    plan: formData.get('plan'),
    expires_date: formData.get('expires_date') ?? '',
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? 'Invalid plan settings.',
    };
  }

  const admin = createAdminClient();
  const { data: tenant } = await admin
    .from('tenants')
    .select('id, is_demo')
    .eq('id', parsed.data.tenant_id)
    .maybeSingle<Pick<Tenant, 'id' | 'is_demo'>>();

  if (!tenant) {
    return { error: 'Client not found.' };
  }

  const updateFields = tenant.is_demo
    ? {
        plan: parsed.data.plan,
        demo_expires_at: parsed.data.expires_date,
      }
    : {
        plan: parsed.data.plan,
        plan_expires_at: parsed.data.expires_date,
      };

  const { error } = await admin
    .from('tenants')
    .update(updateFields)
    .eq('id', tenant.id);

  if (error) {
    return { error: 'Could not update plan and expiry.' };
  }

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: tenant.id,
    action: 'client_plan_updated',
    meta: updateFields,
  });

  revalidatePath('/admin');
  revalidatePath('/admin/clients');
  revalidatePath(`/admin/clients/${tenant.id}`);

  return { success: true, message: 'Plan and expiry updated.' };
}

export async function updateClientFeaturesAction(input: {
  tenant_id: string;
  lead_alerts: boolean;
  auto_reply: boolean;
  reminders: boolean;
  reports: boolean;
  fee_reminders: boolean;
}): Promise<{ success?: boolean; error?: string }> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = updateClientFeaturesSchema.safeParse(input);
  if (!parsed.success) {
    return { error: 'Invalid feature flags.' };
  }

  const features = {
    lead_alerts: parsed.data.lead_alerts,
    auto_reply: parsed.data.auto_reply,
    reminders: parsed.data.reminders,
    reports: parsed.data.reports,
    fee_reminders: parsed.data.fee_reminders,
  };

  const admin = createAdminClient();
  const { error } = await admin
    .from('tenants')
    .update({ features })
    .eq('id', parsed.data.tenant_id);

  if (error) {
    return { error: 'Could not update feature toggles.' };
  }

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: parsed.data.tenant_id,
    action: 'client_features_updated',
    meta: { features },
  });

  revalidatePath(`/admin/clients/${parsed.data.tenant_id}`);

  return { success: true };
}

export async function toggleTenantStatusAction(input: {
  tenant_id: string;
  status: 'active' | 'suspended';
}): Promise<{ success?: boolean; error?: string }> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = toggleTenantStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: 'Invalid status request.' };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from('tenants')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.tenant_id);

  if (error) {
    return { error: 'Could not update client status.' };
  }

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: parsed.data.tenant_id,
    action:
      parsed.data.status === 'suspended'
        ? 'client_suspended'
        : 'client_reactivated',
    meta: { status: parsed.data.status },
  });

  revalidatePath('/admin');
  revalidatePath('/admin/clients');
  revalidatePath(`/admin/clients/${parsed.data.tenant_id}`);

  return { success: true };
}

export async function resetOwnerPasswordAction(tenantId: string): Promise<{
  success?: boolean;
  email?: string;
  password?: string;
  emailSent?: boolean;
  emailError?: string;
  error?: string;
}> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = adminTenantIdSchema.safeParse({ tenant_id: tenantId });
  if (!parsed.success) {
    return { error: 'Invalid client ID.' };
  }

  const admin = createAdminClient();
  const [{ data: tenant }, { data: owner }] = await Promise.all([
    admin
      .from('tenants')
      .select('id, name')
      .eq('id', parsed.data.tenant_id)
      .maybeSingle<Pick<Tenant, 'id' | 'name'>>(),
    admin
      .from('profiles')
      .select('id, full_name')
      .eq('tenant_id', parsed.data.tenant_id)
      .eq('role', 'owner')
      .limit(1)
      .maybeSingle<Pick<Profile, 'id' | 'full_name'>>(),
  ]);

  if (!owner) {
    return { error: 'No owner user found for this client.' };
  }

  const newPassword = generateStrongPassword();
  const { data: updatedUser, error: updateError } =
    await admin.auth.admin.updateUserById(owner.id, {
      password: newPassword,
    });

  if (updateError || !updatedUser.user) {
    return { error: 'Could not reset owner password.' };
  }

  const ownerEmail = updatedUser.user.email ?? undefined;
  let emailSent = false;
  let emailError: string | undefined;

  if (ownerEmail) {
    const appUrl = (
      process.env.APP_URL?.trim() || 'http://localhost:3000'
    ).replace(/\/+$/, '');
    const tpl = passwordResetTemplate({
      ownerName: owner.full_name || 'Owner',
      businessName: tenant?.name || 'LeadDesk',
      loginUrl: `${appUrl}/login`,
      email: ownerEmail,
      password: newPassword,
    });
    const emailRes = await sendEmail({
      to: ownerEmail,
      ...tpl,
      tenantId: parsed.data.tenant_id,
    });
    emailSent = emailRes.ok;
    emailError = emailRes.error;
  }

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: parsed.data.tenant_id,
    action: 'owner_password_reset',
    meta: {
      owner_id: owner.id,
      email: ownerEmail ?? null,
      email_sent: emailSent,
    },
  });

  revalidatePath(`/admin/clients/${parsed.data.tenant_id}`);

  return {
    success: true,
    email: ownerEmail,
    password: newPassword,
    emailSent,
    emailError,
  };
}

export interface SendTestEmailActionState {
  success?: boolean;
  message?: string;
  error?: string;
}

const testEmailRecipientSchema = z.object({
  to: z.string().trim().email('Enter a valid email address.'),
});

export async function sendAdminTestEmailAction(
  _prevState: SendTestEmailActionState,
  formData: FormData
): Promise<SendTestEmailActionState> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = testEmailRecipientSchema.safeParse({
    to: formData.get('to') ?? '',
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? 'Enter a valid email address.',
    };
  }

  const appUrl = (
    process.env.APP_URL?.trim() || 'http://localhost:3000'
  ).replace(/\/+$/, '');
  const tpl = testEmailTemplate({ appUrl });
  const res = await sendEmail({
    to: parsed.data.to,
    ...tpl,
    tenantId: null,
  });

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: null,
    action: 'test_email_sent',
    meta: { to: parsed.data.to, ok: res.ok, error: res.error ?? null },
  });

  revalidatePath('/admin/email-test');
  revalidatePath('/admin');

  if (!res.ok) {
    return {
      error: res.error || 'Could not send test email.',
    };
  }

  return {
    success: true,
    message:
      res.provider === 'console'
        ? `Logged test email to server console for ${parsed.data.to} (Gmail SMTP not configured yet).`
        : `Test email sent successfully to ${parsed.data.to}.`,
  };
}

export async function startImpersonationAction(
  tenantId: string
): Promise<{ error?: string }> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = adminTenantIdSchema.safeParse({ tenant_id: tenantId });
  if (!parsed.success) {
    return { error: 'Invalid client ID.' };
  }

  const admin = createAdminClient();
  const [{ data: tenant }, { data: owner }] = await Promise.all([
    admin
      .from('tenants')
      .select('id, name')
      .eq('id', parsed.data.tenant_id)
      .maybeSingle<Pick<Tenant, 'id' | 'name'>>(),
    admin
      .from('profiles')
      .select('id')
      .eq('tenant_id', parsed.data.tenant_id)
      .eq('role', 'owner')
      .limit(1)
      .maybeSingle<Pick<Profile, 'id'>>(),
  ]);

  if (!tenant || !owner) {
    return { error: 'Client owner account not found.' };
  }

  const token = signImpersonationCookie({
    superAdminId: actor.user.id,
    tenantId: tenant.id,
    ownerId: owner.id,
  });

  const cookieStore = await cookies();
  cookieStore.set(IMPERSONATION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(IMPERSONATION_TTL_MS / 1000),
  });

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: tenant.id,
    action: 'impersonate_started',
    meta: { tenant_name: tenant.name, owner_id: owner.id },
  });

  redirect('/app/leads');
}

export async function exitImpersonationAction() {
  const actor = await requireSuperAdmin();
  if (!actor) {
    redirect('/login');
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get(IMPERSONATION_COOKIE_NAME)?.value;
  const claims = verifyImpersonationCookie(raw, actor.user.id);

  cookieStore.delete(IMPERSONATION_COOKIE_NAME);

  if (claims) {
    await writeAuditLog({
      actorId: actor.user.id,
      tenantId: claims.tenantId,
      action: 'impersonate_ended',
      meta: {},
    });
    redirect(`/admin/clients/${claims.tenantId}`);
  }

  redirect('/admin/clients');
}

export async function extendDemoAction(demoRequestId: string): Promise<{
  success?: boolean;
  message?: string;
  error?: string;
}> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = demoRequestIdSchema.safeParse({
    demo_request_id: demoRequestId,
  });
  if (!parsed.success) {
    return { error: 'Invalid demo request ID.' };
  }

  const admin = createAdminClient();
  const { data: req } = await admin
    .from('demo_requests')
    .select('*')
    .eq('id', parsed.data.demo_request_id)
    .maybeSingle<DemoRequest>();

  if (!req || !req.tenant_id) {
    return { error: 'Demo request or workspace not found.' };
  }

  const { data: tenant } = await admin
    .from('tenants')
    .select('id, demo_expires_at, is_demo')
    .eq('id', req.tenant_id)
    .maybeSingle<Pick<Tenant, 'id' | 'demo_expires_at' | 'is_demo'>>();

  if (!tenant || !tenant.is_demo) {
    return { error: 'This demo has already been converted.' };
  }

  const baseMs = Math.max(
    Date.now(),
    tenant.demo_expires_at ? new Date(tenant.demo_expires_at).getTime() : 0
  );
  const nextExpiresIso = new Date(
    baseMs + 7 * 24 * 60 * 60 * 1000
  ).toISOString();

  await admin
    .from('tenants')
    .update({
      demo_expires_at: nextExpiresIso,
      status: 'active',
    })
    .eq('id', tenant.id);

  await admin
    .from('demo_requests')
    .update({ status: 'active' })
    .eq('id', req.id)
    .in('status', ['created', 'expired']);

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: tenant.id,
    action: 'demo_extended',
    meta: { demo_request_id: req.id, demo_expires_at: nextExpiresIso },
  });

  revalidatePath('/admin');
  revalidatePath('/admin/demo-requests');
  revalidatePath(`/admin/clients/${tenant.id}`);

  return { success: true, message: 'Demo extended by 7 days.' };
}

export async function convertDemoToClientAction(
  demoRequestId: string
): Promise<{
  success?: boolean;
  tenantId?: string;
  error?: string;
}> {
  const actor = await requireSuperAdmin();
  if (!actor) {
    return { error: 'Unauthorized.' };
  }

  const parsed = demoRequestIdSchema.safeParse({
    demo_request_id: demoRequestId,
  });
  if (!parsed.success) {
    return { error: 'Invalid demo request ID.' };
  }

  const admin = createAdminClient();
  const { data: req } = await admin
    .from('demo_requests')
    .select('*')
    .eq('id', parsed.data.demo_request_id)
    .maybeSingle<DemoRequest>();

  if (!req || !req.tenant_id) {
    return { error: 'Demo request or workspace not found.' };
  }

  // Remove seeded demo leads (cascades lead_events) and demo message logs
  await admin
    .from('leads')
    .delete()
    .eq('tenant_id', req.tenant_id)
    .eq('is_demo_data', true);

  await admin.from('message_logs').delete().eq('tenant_id', req.tenant_id);

  const { error: updateTenantError } = await admin
    .from('tenants')
    .update({
      is_demo: false,
      demo_expires_at: null,
      plan: 'trial',
      status: 'active',
      plan_expires_at: null,
    })
    .eq('id', req.tenant_id);

  if (updateTenantError) {
    return { error: 'Could not convert demo tenant.' };
  }

  await admin
    .from('demo_requests')
    .update({ status: 'converted' })
    .eq('id', req.id);

  await writeAuditLog({
    actorId: actor.user.id,
    tenantId: req.tenant_id,
    action: 'demo_converted',
    meta: { demo_request_id: req.id, email: req.email },
  });

  revalidatePath('/admin');
  revalidatePath('/admin/clients');
  revalidatePath('/admin/demo-requests');
  revalidatePath(`/admin/clients/${req.tenant_id}`);

  return { success: true, tenantId: req.tenant_id };
}
