import { NextResponse, type NextRequest } from 'next/server';
import { verifyCronRequest } from '@/lib/cron-auth';
import {
  computeLeadReportMetrics,
  getPreviousIstWeekWindow,
} from '@/lib/reports-calc';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { getWhatsAppProvider } from '@/lib/whatsapp';
import type { Lead, Tenant } from '@/types/database';

async function runWeeklyReports(force: boolean) {
  const admin = createAdminClient();
  const provider = getWhatsAppProvider();
  const { startIso, endIso } = getPreviousIstWeekWindow();

  const { data: tenants } = await admin
    .from('tenants')
    .select('id, status, is_demo, demo_expires_at, features, owner_whatsapp')
    .eq('is_demo', false)
    .eq('status', 'active')
    .returns<
      Pick<
        Tenant,
        | 'id'
        | 'status'
        | 'is_demo'
        | 'demo_expires_at'
        | 'features'
        | 'owner_whatsapp'
      >[]
    >();

  const eligibleTenants = (tenants ?? []).filter(
    (t) => getTenantBlockReason(t) === null && t.features?.reports !== false
  );

  let reportsSent = 0;
  let skippedAlreadySent = 0;

  for (const tenant of eligibleTenants) {
    if (!force) {
      const { data: existing } = await admin
        .from('reports')
        .select('id')
        .eq('tenant_id', tenant.id)
        .eq('period_start', startIso)
        .eq('period_end', endIso)
        .maybeSingle<{ id: string }>();

      if (existing) {
        skippedAlreadySent += 1;
        continue;
      }
    }

    const { data: leads } = await admin
      .from('leads')
      .select('source, status, first_called_at, created_at')
      .eq('tenant_id', tenant.id)
      .eq('is_demo_data', false)
      .gte('created_at', startIso)
      .lte('created_at', endIso)
      .returns<
        Pick<Lead, 'source' | 'status' | 'first_called_at' | 'created_at'>[]
      >();

    const metrics = computeLeadReportMetrics(leads ?? [], startIso, endIso);

    await admin.from('reports').upsert(
      {
        tenant_id: tenant.id,
        period_start: startIso,
        period_end: endIso,
        total_leads: metrics.totalLeads,
        calls_made: metrics.callsMade,
        demos_booked: metrics.demosBooked,
        admissions: metrics.admissions,
        avg_first_call_minutes: metrics.avgFirstCallMinutes,
        top_source: metrics.topSource,
        breakdown: {
          bySource: metrics.bySource,
          byDay: metrics.byDay,
        },
      },
      { onConflict: 'tenant_id,period_start,period_end' }
    );

    if (tenant.owner_whatsapp) {
      await provider.sendTemplate(
        tenant.owner_whatsapp,
        'weekly_report',
        [
          String(metrics.totalLeads),
          String(metrics.callsMade),
          String(metrics.admissions),
        ],
        { tenantId: tenant.id, leadId: null }
      );
    }

    reportsSent += 1;
  }

  return {
    ok: true,
    periodStart: startIso,
    periodEnd: endIso,
    tenantsChecked: eligibleTenants.length,
    reportsSent,
    skippedAlreadySent,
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

  const force = request.nextUrl.searchParams.get('force') === '1';
  const result = await runWeeklyReports(force);
  return NextResponse.json(result, { status: 200 });
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
