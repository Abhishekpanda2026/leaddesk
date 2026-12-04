import 'server-only';

import { DEMO_LEADS_CATALOG } from '@/lib/demo/seed-catalog';
import { getSourceLabel } from '@/lib/leads-meta';
import { createAdminClient } from '@/lib/supabase/admin';
import { renderTemplateBody } from '@/lib/whatsapp/templates';
import type { Lead, LeadEventType } from '@/types/database';

export async function seedDemoData(
  tenantId: string,
  options?: {
    tenantName?: string;
    ownerWhatsapp?: string | null;
  }
): Promise<void> {
  const admin = createAdminClient();
  const nowMs = Date.now();

  // Clear previous demo leads (cascades lead_events) and previous demo message logs
  await admin
    .from('leads')
    .delete()
    .eq('tenant_id', tenantId)
    .eq('is_demo_data', true);

  await admin
    .from('message_logs')
    .delete()
    .eq('tenant_id', tenantId)
    .neq('template', 'demo_welcome');

  const leadRows = DEMO_LEADS_CATALOG.map((item) => {
    const createdMs = nowMs - item.minutesAgo * 60_000;
    const createdIso = new Date(createdMs).toISOString();
    const wasCalled = item.status !== 'new';
    const firstCalledIso = wasCalled
      ? new Date(Math.min(nowMs, createdMs + 12 * 60_000)).toISOString()
      : null;
    const updatedIso = wasCalled
      ? new Date(Math.min(nowMs, createdMs + 45 * 60_000)).toISOString()
      : createdIso;

    return {
      tenant_id: tenantId,
      name: item.name,
      phone: item.phone,
      email: null,
      course_interest: item.course_interest,
      source: item.source,
      campaign: item.campaign,
      status: item.status,
      assigned_to: null,
      notes: item.notes,
      first_called_at: firstCalledIso,
      is_demo_data: true,
      created_at: createdIso,
      updated_at: updatedIso,
    };
  });

  const { data: insertedLeads, error: insertError } = await admin
    .from('leads')
    .insert(leadRows)
    .select('*')
    .returns<Lead[]>();

  if (insertError || !insertedLeads) {
    throw new Error(
      `Failed to seed demo leads: ${insertError?.message ?? 'unknown error'}`
    );
  }

  const eventRows: {
    tenant_id: string;
    lead_id: string;
    user_id: null;
    type: LeadEventType;
    meta: Record<string, unknown>;
    created_at: string;
  }[] = [];

  for (const lead of insertedLeads) {
    const createdMs = new Date(lead.created_at).getTime();

    eventRows.push({
      tenant_id: tenantId,
      lead_id: lead.id,
      user_id: null,
      type: 'created',
      meta: { source: lead.source, campaign: lead.campaign },
      created_at: lead.created_at,
    });

    eventRows.push({
      tenant_id: tenantId,
      lead_id: lead.id,
      user_id: null,
      type: 'alert_sent',
      meta: { provider: 'mock', status: 'mocked', template: 'new_lead_alert' },
      created_at: new Date(createdMs + 5_000).toISOString(),
    });

    eventRows.push({
      tenant_id: tenantId,
      lead_id: lead.id,
      user_id: null,
      type: 'reply_sent',
      meta: { provider: 'mock', status: 'mocked', template: 'lead_auto_reply' },
      created_at: new Date(createdMs + 8_000).toISOString(),
    });

    if (lead.first_called_at) {
      eventRows.push({
        tenant_id: tenantId,
        lead_id: lead.id,
        user_id: null,
        type: 'called',
        meta: { phone: lead.phone },
        created_at: lead.first_called_at,
      });
    }

    if (lead.status !== 'new') {
      eventRows.push({
        tenant_id: tenantId,
        lead_id: lead.id,
        user_id: null,
        type: 'status_changed',
        meta: { from: 'new', to: lead.status },
        created_at: lead.updated_at,
      });
    }

    if (lead.notes) {
      eventRows.push({
        tenant_id: tenantId,
        lead_id: lead.id,
        user_id: null,
        type: 'note',
        meta: { text: lead.notes },
        created_at: lead.updated_at,
      });
    }
  }

  if (eventRows.length > 0) {
    await admin.from('lead_events').insert(eventRows);
  }

  // Seed sample message_logs for the top 4 leads
  const businessName = options?.tenantName || 'Demo Institute';
  const ownerNumber = options?.ownerWhatsapp || '+919999999999';
  const sampleLeads = insertedLeads.slice(0, 4);

  const messageRows = sampleLeads.flatMap((lead) => [
    {
      tenant_id: tenantId,
      lead_id: lead.id,
      to_number: ownerNumber,
      template: 'new_lead_alert',
      body: renderTemplateBody('new_lead_alert', [
        lead.name,
        lead.phone,
        lead.course_interest || 'General enquiry',
        getSourceLabel(lead.source),
      ]),
      provider: 'mock',
      status: 'mocked',
      error: null,
      created_at: lead.created_at,
    },
    {
      tenant_id: tenantId,
      lead_id: lead.id,
      to_number: lead.phone,
      template: 'lead_auto_reply',
      body: renderTemplateBody('lead_auto_reply', [lead.name, businessName]),
      provider: 'mock',
      status: 'mocked',
      error: null,
      created_at: lead.created_at,
    },
  ]);

  if (messageRows.length > 0) {
    await admin.from('message_logs').insert(messageRows);
  }
}
