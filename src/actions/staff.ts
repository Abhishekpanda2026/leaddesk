'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { sendEmail } from '@/lib/email';
import { staffInviteTemplate } from '@/lib/email/templates';
import { dict } from '@/lib/i18n';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import {
  createStaffSchema,
  removeStaffSchema,
} from '@/lib/validators/settings';

export interface CreateStaffActionState {
  success?: boolean;
  emailSent?: boolean;
  message?: string;
  error?: string;
  credentials?: {
    email: string;
    password: string;
    loginUrl: string;
  };
  fieldErrors?: {
    full_name?: string;
    email?: string;
    password?: string;
    phone?: string;
  };
}

export interface RemoveStaffActionState {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function createStaffAction(
  _prevState: CreateStaffActionState,
  formData: FormData
): Promise<CreateStaffActionState> {
  const current = await getCurrentUserWithTenant();

  if (
    !current ||
    !current.tenant ||
    current.profile.role !== 'owner' ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return { error: dict.settings.ownerOnlyNotice };
  }

  if (current.tenant.is_demo) {
    return { error: 'Staff management is disabled in demo accounts.' };
  }

  const parsed = createStaffSchema.safeParse({
    full_name: formData.get('full_name'),
    email: formData.get('email'),
    password: formData.get('password'),
    phone: formData.get('phone') ?? '',
  });

  if (!parsed.success) {
    const fieldErrors: CreateStaffActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === 'full_name' && !fieldErrors.full_name) {
        fieldErrors.full_name = issue.message;
      }
      if (key === 'email' && !fieldErrors.email) {
        fieldErrors.email = issue.message;
      }
      if (key === 'password' && !fieldErrors.password) {
        fieldErrors.password = issue.message;
      }
      if (key === 'phone' && !fieldErrors.phone) {
        fieldErrors.phone = issue.message;
      }
    }
    return { fieldErrors };
  }

  const admin = createAdminClient();

  const { data: createdUser, error: createUserError } =
    await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.full_name,
      },
    });

  if (createUserError || !createdUser.user) {
    const msg = createUserError?.message.toLowerCase().includes('already')
      ? 'A user with this email already exists.'
      : 'Could not create staff login. Please check the details and try again.';
    return { error: msg };
  }

  const { error: profileError } = await admin.from('profiles').insert({
    id: createdUser.user.id,
    tenant_id: current.tenant.id,
    role: 'staff',
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
  });

  if (profileError) {
    // Avoid leaving an orphaned auth user if profile insert fails
    await admin.auth.admin.deleteUser(createdUser.user.id);
    return { error: 'Could not set up staff profile. Please try again.' };
  }

  const appUrl = (
    process.env.APP_URL?.trim() || 'http://localhost:3000'
  ).replace(/\/+$/, '');
  const loginUrl = `${appUrl}/login`;

  const tpl = staffInviteTemplate({
    staffName: parsed.data.full_name,
    businessName: current.tenant.name,
    loginUrl,
    email: parsed.data.email,
    password: parsed.data.password,
  });

  const emailRes = await sendEmail({
    to: parsed.data.email,
    ...tpl,
    tenantId: current.tenant.id,
  });

  revalidatePath('/app/settings');

  return {
    success: true,
    emailSent: emailRes.ok,
    message: emailRes.ok
      ? `${dict.settings.staffAdded} Login details were emailed to ${parsed.data.email}.`
      : 'Account created, but the email could not be sent. Here are the details to share manually.',
    credentials: {
      email: parsed.data.email,
      password: parsed.data.password,
      loginUrl,
    },
  };
}

export async function removeStaffAction(
  formData: FormData
): Promise<RemoveStaffActionState> {
  const current = await getCurrentUserWithTenant();

  if (
    !current ||
    !current.tenant ||
    current.profile.role !== 'owner' ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return { error: dict.settings.ownerOnlyNotice };
  }

  if (current.tenant.is_demo) {
    return { error: 'Staff management is disabled in demo accounts.' };
  }

  const parsed = removeStaffSchema.safeParse({
    staff_id: formData.get('staff_id'),
  });

  if (!parsed.success) {
    return { error: 'Invalid staff member selected.' };
  }

  if (parsed.data.staff_id === current.profile.id) {
    return { error: 'You cannot remove your own account.' };
  }

  const admin = createAdminClient();

  const { data: targetProfile, error: lookupError } = await admin
    .from('profiles')
    .select('id, tenant_id, role')
    .eq('id', parsed.data.staff_id)
    .eq('tenant_id', current.tenant.id)
    .eq('role', 'staff')
    .maybeSingle();

  if (lookupError || !targetProfile) {
    return { error: 'Staff member not found in your account.' };
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(
    targetProfile.id
  );

  if (deleteError) {
    return { error: 'Could not remove staff member. Please try again.' };
  }

  revalidatePath('/app/settings');

  return {
    success: true,
    message: dict.settings.staffRemoved,
  };
}
