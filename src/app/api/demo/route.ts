import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { resolveAppUrl } from '@/lib/app-url';
import { formatIstDateTime } from '@/lib/date';
import { createDemoMagicToken } from '@/lib/demo/magic-token';
import { seedDemoData } from '@/lib/demo/seed';
import { sendEmail } from '@/lib/email';
import { demoCredentialsTemplate } from '@/lib/email/templates';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import {
  demoRequestSchema,
  type DemoBusinessType,
} from '@/lib/validators/demo';
import { getWhatsAppProvider } from '@/lib/whatsapp';
import type { DemoRequest, Tenant } from '@/types/database';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getDemoTenantName(name: string, businessType: DemoBusinessType): string {
  const firstName = name.split(/\s+/)[0] || name;
  const suffixMap: Record<DemoBusinessType, string> = {
    coaching: 'Demo Institute',
    clinic: 'Demo Clinic',
    gym: 'Demo Gym',
    shop: 'Demo Store',
    other: 'Demo Business',
  };
  return `${firstName}'s ${suffixMap[businessType]}`;
}

function buildDemoSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const suffix = randomBytes(3).toString('hex');
  return `demo-${base || 'account'}-${suffix}`;
}

function generateStrongPassword(): string {
  return `Ld#${randomBytes(6).toString('base64url')}9!`;
}

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return true;
  }
  if (!token) {
    return false;
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', token);
    if (ip !== 'unknown') {
      form.set('remoteip', ip);
    }

    const res = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(5000),
      }
    );
    const data = (await res.json().catch(() => null)) as {
      success?: boolean;
    } | null;
    return Boolean(data?.success);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`demo:ip:${ip}`, 5, 10 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many demo requests. Please try again shortly.' },
      {
        status: 429,
        headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  let rawBody: Record<string, unknown>;
  try {
    const parsedJson = await request.json();
    if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid request body.' },
        { status: 400 }
      );
    }
    rawBody = parsedJson as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const honeypot = String(rawBody._hp ?? rawBody.website ?? '').trim();
  if (honeypot.length > 0) {
    return NextResponse.json(
      { ok: false, error: 'Invalid submission.' },
      { status: 400 }
    );
  }

  const parsed = demoRequestSchema.safeParse({
    name: typeof rawBody.name === 'string' ? rawBody.name : '',
    email: typeof rawBody.email === 'string' ? rawBody.email : '',
    whatsapp: typeof rawBody.whatsapp === 'string' ? rawBody.whatsapp : '',
    business_type:
      typeof rawBody.business_type === 'string'
        ? rawBody.business_type
        : 'coaching',
    turnstile_token:
      typeof rawBody.turnstile_token === 'string'
        ? rawBody.turnstile_token
        : '',
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid form data.',
        fieldErrors,
      },
      { status: 400 }
    );
  }

  const turnstileOk = await verifyTurnstile(parsed.data.turnstile_token, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { ok: false, error: 'Verification failed. Please refresh and try again.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { name, email, whatsapp, business_type } = parsed.data;

  // Enforce one active demo per email and per WhatsApp number
  const [byEmailRes, byWhatsappRes] = await Promise.all([
    admin
      .from('demo_requests')
      .select('id, tenant_id, status')
      .eq('email', email)
      .in('status', ['created', 'active'])
      .returns<Pick<DemoRequest, 'id' | 'tenant_id' | 'status'>[]>(),
    admin
      .from('demo_requests')
      .select('id, tenant_id, status')
      .eq('whatsapp', whatsapp)
      .in('status', ['created', 'active'])
      .returns<Pick<DemoRequest, 'id' | 'tenant_id' | 'status'>[]>(),
  ]);

  const candidateRequests = [
    ...(byEmailRes.data ?? []),
    ...(byWhatsappRes.data ?? []),
  ];
  const tenantIds = Array.from(
    new Set(
      candidateRequests
        .map((r) => r.tenant_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  if (tenantIds.length > 0) {
    const { data: activeTenants } = await admin
      .from('tenants')
      .select('id, status, is_demo, demo_expires_at')
      .in('id', tenantIds)
      .returns<
        Pick<Tenant, 'id' | 'status' | 'is_demo' | 'demo_expires_at'>[]
      >();

    const hasActiveDemo = (activeTenants ?? []).some(
      (t) => getTenantBlockReason(t) === null
    );
    if (hasActiveDemo) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'An active demo already exists for this email or WhatsApp number. Please check your email or sign in at /login.',
        },
        { status: 409 }
      );
    }
  }

  const expiresAtIso = new Date(Date.now() + SEVEN_DAYS_MS).toISOString();
  const tenantName = getDemoTenantName(name, business_type);
  const password = generateStrongPassword();

  let createdTenantId: string | null = null;
  let createdUserId: string | null = null;

  try {
    const { data: tenant, error: tenantError } = await admin
      .from('tenants')
      .insert({
        name: tenantName,
        slug: buildDemoSlug(name),
        business_type,
        plan: 'demo',
        status: 'active',
        is_demo: true,
        demo_expires_at: expiresAtIso,
        features: {
          lead_alerts: true,
          auto_reply: true,
          reminders: true,
          reports: true,
          fee_reminders: true,
        },
        owner_whatsapp: whatsapp,
      })
      .select('*')
      .single<Tenant>();

    if (tenantError || !tenant) {
      throw new Error(tenantError?.message || 'Could not create demo workspace.');
    }
    createdTenantId = tenant.id;

    const { data: authData, error: authError } =
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      });

    if (authError || !authData.user) {
      const alreadyExists = authError?.message
        .toLowerCase()
        .includes('already');
      if (alreadyExists) {
        await admin.from('tenants').delete().eq('id', tenant.id);
        return NextResponse.json(
          {
            ok: false,
            error:
              'An account with this email already exists. Please sign in at /login or use a different email.',
          },
          { status: 409 }
        );
      }
      throw new Error(authError?.message || 'Could not create demo login.');
    }
    createdUserId = authData.user.id;

    const { error: profileError } = await admin.from('profiles').insert({
      id: createdUserId,
      tenant_id: tenant.id,
      role: 'owner',
      full_name: name,
      phone: whatsapp,
    });

    if (profileError) {
      throw new Error(profileError.message);
    }

    const { data: demoRequest, error: demoReqError } = await admin
      .from('demo_requests')
      .insert({
        name,
        email,
        whatsapp,
        tenant_id: tenant.id,
        user_id: createdUserId,
        status: 'created',
        login_count: 0,
      })
      .select('*')
      .single<DemoRequest>();

    if (demoReqError || !demoRequest) {
      throw new Error(
        demoReqError?.message || 'Could not record demo request.'
      );
    }

    await seedDemoData(tenant.id, {
      tenantName: tenant.name,
      ownerWhatsapp: whatsapp,
    });

    const magicToken = await createDemoMagicToken({
      demoRequestId: demoRequest.id,
      userId: createdUserId,
    });

    const appUrl = await resolveAppUrl(request.nextUrl.origin);
    const loginUrl = `${appUrl}/login`;
    const magicLinkUrl = `${appUrl}/demo/enter?token=${encodeURIComponent(
      magicToken
    )}`;
    const expiresAtLabel = formatIstDateTime(expiresAtIso);

    const emailTemplate = demoCredentialsTemplate({
      name,
      businessName: tenant.name,
      loginUrl,
      magicLinkUrl,
      email,
      password,
      expiresAtLabel,
    });

    const [emailResult] = await Promise.all([
      sendEmail({
        to: email,
        ...emailTemplate,
        tenantId: tenant.id,
      }),
      getWhatsAppProvider()
        .sendTemplate(
          whatsapp,
          'demo_welcome',
          [loginUrl, email, password, magicLinkUrl, expiresAtLabel],
          { tenantId: tenant.id, leadId: null }
        )
        .catch(() => null),
    ]);

    return NextResponse.json(
      { ok: true, emailSent: emailResult.ok },
      { status: 200 }
    );
  } catch (err) {
    console.error('[POST /api/demo] provisioning failed:', err);
    if (createdUserId) {
      await admin.auth.admin.deleteUser(createdUserId);
    }
    if (createdTenantId) {
      await admin.from('tenants').delete().eq('id', createdTenantId);
    }
    return NextResponse.json(
      { ok: false, error: 'Could not create your demo right now. Please try again.' },
      { status: 500 }
    );
  }
}
