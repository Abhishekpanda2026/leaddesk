import { NextResponse, type NextRequest } from 'next/server';
import { notifyNewLead } from '@/lib/notifications';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { intakeKeySchema, intakePayloadSchema } from '@/lib/validators/intake';
import type { Lead, Tenant } from '@/types/database';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;

function jsonWithCors(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>
) {
  return NextResponse.json(body, {
    status,
    headers: {
      ...CORS_HEADERS,
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

async function parseIntakeBody(
  request: NextRequest
): Promise<Record<string, unknown> | null> {
  const contentType = (request.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/json')) {
    try {
      const parsed = await request.json();
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }

  if (
    contentType.includes('application/x-www-form-urlencoded') ||
    contentType.includes('multipart/form-data')
  ) {
    try {
      const fd = await request.formData();
      const obj: Record<string, unknown> = {};
      fd.forEach((val, key) => {
        if (typeof val === 'string') {
          obj[key] = val;
        }
      });
      return obj;
    } catch {
      return null;
    }
  }

  // Fallback for requests without a standard Content-Type header
  try {
    const rawText = (await request.text()).trim();
    if (!rawText) {
      return null;
    }
    if (rawText.startsWith('{')) {
      const parsed = JSON.parse(rawText);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    }
    const params = new URLSearchParams(rawText);
    const obj: Record<string, unknown> = {};
    params.forEach((val, key) => {
      obj[key] = val;
    });
    return Object.keys(obj).length > 0 ? obj : null;
  } catch {
    return null;
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ intakeKey: string }> }
) {
  const { intakeKey: rawKey } = await context.params;
  const keyParsed = intakeKeySchema.safeParse(rawKey);
  if (!keyParsed.success) {
    return jsonWithCors({ ok: false, error: 'Invalid intake link.' }, 404);
  }

  const intakeKey = keyParsed.data;
  const ip = getClientIp(request);

  const ipLimit = checkRateLimit(`intake:ip:${ip}`, 15, 60_000);
  if (!ipLimit.allowed) {
    return jsonWithCors(
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSeconds) }
    );
  }

  const keyLimit = checkRateLimit(`intake:key:${intakeKey}`, 60, 60_000);
  if (!keyLimit.allowed) {
    return jsonWithCors(
      { ok: false, error: 'Too many requests. Please try again shortly.' },
      429,
      { 'Retry-After': String(keyLimit.retryAfterSeconds) }
    );
  }

  const rawBody = await parseIntakeBody(request);
  if (!rawBody) {
    return jsonWithCors(
      { ok: false, error: 'Invalid request body.' },
      400
    );
  }

  const honeypot = asString(rawBody._hp ?? rawBody.website).trim();
  if (honeypot.length > 0) {
    return jsonWithCors({ ok: false, error: 'Invalid submission.' }, 400);
  }

  const normalizedInput = {
    name: asString(rawBody.name),
    phone: asString(rawBody.phone),
    email: asString(rawBody.email),
    course_interest: asString(rawBody.course_interest ?? rawBody.course),
    source: asString(rawBody.source ?? rawBody.utm_source),
    campaign: asString(rawBody.campaign ?? rawBody.utm_campaign),
  };

  const parsed = intakePayloadSchema.safeParse(normalizedInput);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return jsonWithCors(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid form data.',
        fieldErrors,
      },
      400
    );
  }

  const admin = createAdminClient();
  const { data: tenant, error: tenantError } = await admin
    .from('tenants')
    .select('*')
    .eq('intake_key', intakeKey)
    .maybeSingle<Tenant>();

  if (tenantError || !tenant) {
    return jsonWithCors({ ok: false, error: 'Invalid intake link.' }, 404);
  }

  if (getTenantBlockReason(tenant) !== null) {
    return jsonWithCors(
      { ok: false, error: 'This account is currently paused.' },
      403
    );
  }

  const payload = parsed.data;
  const dedupSinceIso = new Date(Date.now() - DEDUP_WINDOW_MS).toISOString();

  const { data: existingLead } = await admin
    .from('leads')
    .select('id')
    .eq('tenant_id', tenant.id)
    .eq('phone', payload.phone)
    .gte('created_at', dedupSinceIso)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();

  if (existingLead) {
    await admin.from('lead_events').insert({
      tenant_id: tenant.id,
      lead_id: existingLead.id,
      user_id: null,
      type: 'note',
      meta: {
        duplicate: true,
        text: 'Duplicate enquiry received within 24 hours',
        source: payload.source,
        campaign: payload.campaign,
        course_interest: payload.course_interest,
      },
    });

    return jsonWithCors({ ok: true, deduplicated: true }, 200);
  }

  const { data: createdLead, error: insertError } = await admin
    .from('leads')
    .insert({
      tenant_id: tenant.id,
      name: payload.name,
      phone: payload.phone,
      email: payload.email,
      course_interest: payload.course_interest,
      source: payload.source,
      campaign: payload.campaign,
      status: 'new',
    })
    .select('*')
    .single<Lead>();

  if (insertError || !createdLead) {
    return jsonWithCors(
      { ok: false, error: 'Could not save enquiry. Please try again.' },
      500
    );
  }

  await admin.from('lead_events').insert({
    tenant_id: tenant.id,
    lead_id: createdLead.id,
    user_id: null,
    type: 'created',
    meta: {
      source: createdLead.source,
      campaign: createdLead.campaign,
      intake: true,
    },
  });

  try {
    await notifyNewLead(createdLead, tenant);
  } catch (err) {
    console.error('[LeadDesk] notifyNewLead failed:', err);
  }

  return jsonWithCors({ ok: true }, 200);
}
