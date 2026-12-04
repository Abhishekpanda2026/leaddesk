import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const demoEventSchema = z.object({
  session_id: z.string().trim().min(4).max(120),
  event: z.enum([
    'story_started',
    'scene_viewed',
    'story_completed',
    'calculator_used',
    'cta_test_lead',
    'cta_whatsapp',
    'story_closed_early',
  ]),
  scene_id: z.string().trim().min(1).max(60).nullable().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`demo-events:ip:${ip}`, 120, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Rate limit exceeded.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON.' },
      { status: 400 }
    );
  }

  const parsed = demoEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Invalid event payload.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  let tenantId: string | null = null;
  let demoRequestId: string | null = null;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: profile }, { data: demoReq }] = await Promise.all([
        admin
          .from('profiles')
          .select('tenant_id')
          .eq('id', user.id)
          .maybeSingle<{ tenant_id: string | null }>(),
        admin
          .from('demo_requests')
          .select('id, tenant_id')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle<{ id: string; tenant_id: string | null }>(),
      ]);

      tenantId = profile?.tenant_id ?? demoReq?.tenant_id ?? null;
      demoRequestId = demoReq?.id ?? null;

      if (!demoRequestId && tenantId) {
        const { data: byTenant } = await admin
          .from('demo_requests')
          .select('id')
          .eq('tenant_id', tenantId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle<{ id: string }>();
        demoRequestId = byTenant?.id ?? null;
      }
    }
  } catch {
    // Public /demo/story visitors have no auth session; store anonymous event.
  }

  const { error } = await admin.from('demo_events').insert({
    demo_request_id: demoRequestId,
    tenant_id: tenantId,
    session_id: parsed.data.session_id,
    event: parsed.data.event,
    scene_id: parsed.data.scene_id ?? null,
    meta: parsed.data.meta ?? {},
  });

  if (error) {
    return NextResponse.json(
      { ok: false, error: 'Could not save event.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
