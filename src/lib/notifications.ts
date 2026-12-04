import 'server-only';

import { getSourceLabel } from '@/lib/leads-meta';
import { createAdminClient } from '@/lib/supabase/admin';
import { getWhatsAppProvider } from '@/lib/whatsapp';
import type { Lead, Tenant } from '@/types/database';

/**
 * Sends instant owner alert and student auto-reply for a new lead,
 * respecting tenant feature flags. Never throws so lead intake always succeeds.
 */
export async function notifyNewLead(lead: Lead, tenant: Tenant): Promise<void> {
  const leadAlertsEnabled = tenant.features?.lead_alerts !== false;
  const autoReplyEnabled = tenant.features?.auto_reply !== false;

  const provider = getWhatsAppProvider();
  const admin = createAdminClient();

  if (leadAlertsEnabled && tenant.owner_whatsapp) {
    try {
      const result = await provider.sendTemplate(
        tenant.owner_whatsapp,
        'new_lead_alert',
        [
          lead.name,
          lead.phone,
          lead.course_interest || 'General enquiry',
          getSourceLabel(lead.source),
        ],
        { tenantId: tenant.id, leadId: lead.id }
      );

      if (result.ok) {
        const { error: eventError } = await admin.from('lead_events').insert({
          tenant_id: tenant.id,
          lead_id: lead.id,
          user_id: null,
          type: 'alert_sent',
          meta: {
            provider: result.provider,
            status: result.status,
            to: tenant.owner_whatsapp,
            template: 'new_lead_alert',
          },
        });
        if (eventError) {
          console.error('[notifyNewLead] failed to log alert_sent:', eventError);
        }
      } else {
        console.error('[notifyNewLead] owner alert failed:', result.error);
      }
    } catch (err) {
      console.error('[notifyNewLead] owner alert unexpected error:', err);
    }
  }

  if (autoReplyEnabled && lead.phone) {
    try {
      const result = await provider.sendTemplate(
        lead.phone,
        'lead_auto_reply',
        [lead.name, tenant.name],
        { tenantId: tenant.id, leadId: lead.id }
      );

      if (result.ok) {
        const { error: eventError } = await admin.from('lead_events').insert({
          tenant_id: tenant.id,
          lead_id: lead.id,
          user_id: null,
          type: 'reply_sent',
          meta: {
            provider: result.provider,
            status: result.status,
            to: lead.phone,
            template: 'lead_auto_reply',
          },
        });
        if (eventError) {
          console.error('[notifyNewLead] failed to log reply_sent:', eventError);
        }
      } else {
        console.error('[notifyNewLead] student auto-reply failed:', result.error);
      }
    } catch (err) {
      console.error('[notifyNewLead] student auto-reply unexpected error:', err);
    }
  }
}
