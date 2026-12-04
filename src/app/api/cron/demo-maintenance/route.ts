import { NextResponse, type NextRequest } from 'next/server';
import { verifyCronRequest } from '@/lib/cron-auth';
import { seedDemoData } from '@/lib/demo/seed';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Tenant } from '@/types/database';

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

async function runDemoMaintenance() {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const staleCutoffMs = Date.now() - TWENTY_FOUR_HOURS_MS;

  // 1. Mark expired demos
  const { data: expiredTenants } = await admin
    .from('tenants')
    .update({ status: 'expired' })
    .eq('is_demo', true)
    .eq('status', 'active')
    .lte('demo_expires_at', nowIso)
    .select('id')
    .returns<{ id: string }[]>();

  const expiredTenantIds = (expiredTenants ?? []).map((t) => t.id);

  if (expiredTenantIds.length > 0) {
    await admin
      .from('demo_requests')
      .update({ status: 'expired' })
      .in('tenant_id', expiredTenantIds)
      .in('status', ['created', 'active']);
  }

  // 2. Reset demo data older than 24h for active demos
  const { data: activeDemos } = await admin
    .from('tenants')
    .select('id, name, owner_whatsapp')
    .eq('is_demo', true)
    .eq('status', 'active')
    .gt('demo_expires_at', nowIso)
    .returns<Pick<Tenant, 'id' | 'name' | 'owner_whatsapp'>[]>();

  let resetCount = 0;

  for (const demo of activeDemos ?? []) {
    const { data: latestSeededLead } = await admin
      .from('leads')
      .select('created_at')
      .eq('tenant_id', demo.id)
      .eq('is_demo_data', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle<{ created_at: string }>();

    const isStale =
      !latestSeededLead ||
      new Date(latestSeededLead.created_at).getTime() <= staleCutoffMs;

    if (isStale) {
      await seedDemoData(demo.id, {
        tenantName: demo.name,
        ownerWhatsapp: demo.owner_whatsapp,
      });
      resetCount += 1;
    }
  }

  return {
    ok: true,
    expiredCount: expiredTenantIds.length,
    resetCount,
  };
}

async function handle(request: NextRequest) {
  const { configured, authorized } = verifyCronRequest(request);
  if (!configured) {
    return NextResponse.json(
      { ok: false, error: 'CRON_SECRET is not configured.' },
      { status: 503 }
    );
  }
  if (!authorized) {
    return NextResponse.json(
      { ok: false, error: 'Unauthorized.' },
      { status: 401 }
    );
  }

  const result = await runDemoMaintenance();
  return NextResponse.json(result, { status: 200 });
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
