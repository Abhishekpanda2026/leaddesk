'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { getWhatsAppProvider } from '@/lib/whatsapp';

export interface TestAlertResult {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function sendTestAlertAction(): Promise<TestAlertResult> {
  const current = await getCurrentUserWithTenant();

  if (
    !current ||
    !current.tenant ||
    current.profile.role !== 'owner' ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return { error: dict.settings.ownerOnlyNotice };
  }

  if (!current.tenant.owner_whatsapp) {
    return { error: dict.settings.testAlertMissingPhone };
  }

  const provider = getWhatsAppProvider();
  const result = await provider.sendTemplate(
    current.tenant.owner_whatsapp,
    'new_lead_alert',
    ['Test Student', '+919999999999', 'Demo Course', 'LeadDesk Test'],
    { tenantId: current.tenant.id, leadId: null }
  );

  revalidatePath('/app/messages');

  if (!result.ok) {
    return {
      error: result.error || 'Could not send test alert. Check message logs.',
    };
  }

  return {
    success: true,
    message:
      result.provider === 'mock'
        ? `Test alert logged in Mock mode for ${current.tenant.owner_whatsapp}.`
        : `Test WhatsApp alert sent to ${current.tenant.owner_whatsapp}.`,
  };
}
