import { NextResponse, type NextRequest } from 'next/server';
import { verifyCronRequest } from '@/lib/cron-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { getWhatsAppProvider } from '@/lib/whatsapp';
import type { Tenant } from '@/types/database';

const TWENTY_MINUTES_MS = 20 * 60 * 1000;

async function runStaleLeadsReminder() {
  const admin = createAdminClient();
  const provider = getWhatsAppProvider();
  const cutoffIso = new Date(Date.now() - TWENTY_MINUTES_MS).toISOString();

  const { data: tenants } = await admin
    .from('tenants')
    .select('id, status, is_demo, demo_expires_at, features, owner_whatsapp')
    .eq('status', 'active')
    .not('owner_whatsapp', 'is', null)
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
    (t) =>
      getTenantBlockReason(t) === null &&
      t.features?.reminders !== false &&
      Boolean(t.owner_whatsapp)
  );

  let remindersSent = 0;
  let leadsReminded = 0;

  for (const tenant of eligibleTenants) {
    const { data: staleLeads } = await admin
      .from('leads')
      .select('id')
      .eq('tenant_id', tenant.id)
      .eq('status', 'new')
      .eq('is_demo_data', false)
      .lte('created_at', cutoffIso)
      .returns<{ id: string }[]>();

    const staleIds = (staleLeads ?? []).map((l) => l.id);
    if (staleIds.length === 0) {
      continue;
    }

    const { data: existingReminders } = await admin
      .from('lead_events')
      .select('lead_id')
      .eq('tenant_id', tenant.id)
      .eq('type', 'reminder_sent')
      .in('lead_id', staleIds)
      .returns<{ lead_id: string }[]>();

    const alreadyReminded = new Set(
      (existingReminders ?? []).map((e) => e.lead_id)
    );
    const unremindedIds = staleIds.filter((id) => !alreadyReminded.has(id));

    if (unremindedIds.length === 0 || !tenant.owner_whatsapp) {
      continue;
    }

    const sendRes = await provider.sendTemplate(
      tenant.owner_whatsapp,
      'stale_lead_reminder',
      [String(unremindedIds.length)],
      { tenantId: tenant.id, leadId: null }
    );

    if (sendRes.ok) {
      const eventRows = unremindedIds.map((leadId) => ({
        tenant_id: tenant.id,
        lead_id: leadId,
        user_id: null,
        type: 'reminder_sent' as const,
        meta: {
          grouped_count: unremindedIds.length,
          provider: sendRes.provider,
          status: sendRes.status,
        },
      }));

      await admin.from('lead_events').insert(eventRows);
      remindersSent += 1;
      leadsReminded += unremindedIds.length;
    }
  }

  return {
    ok: true,
    tenantsChecked: eligibleTenants.length,
    remindersSent,
    leadsReminded,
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

  const result = await runStaleLeadsReminder();
  return NextResponse.json(result, { status: 200 });
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
