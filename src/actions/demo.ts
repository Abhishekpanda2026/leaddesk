'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { logDemoPageVisit } from '@/lib/demo/tracking';
import { notifyNewLead } from '@/lib/notifications';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTenantBlockReason } from '@/lib/tenant-status';
import { getActiveWhatsAppProviderMode } from '@/lib/whatsapp';
import type { Lead } from '@/types/database';

export interface SendDemoTestLeadResult {
  success?: boolean;
  leadName?: string;
  ownerWhatsapp?: string | null;
  providerMode?: 'mock' | 'cloud';
  error?: string;
}

const TEST_LEAD_PROFILES = [
  { name: 'Riya Sharma (Test Lead)', course: 'NEET 2027', source: 'facebook_ad' },
  { name: 'Vivaan Mehta (Test Lead)', course: 'JEE Mains', source: 'instagram_ad' },
  { name: 'Diya Nair (Test Lead)', course: 'Class 10 Maths', source: 'landing_page' },
];

export async function sendDemoTestLeadAction(): Promise<SendDemoTestLeadResult> {
  const current = await getCurrentUserWithTenant();
  if (
    !current ||
    !current.tenant ||
    !current.tenant.is_demo ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return { error: 'Demo account not active.' };
  }

  const sample =
    TEST_LEAD_PROFILES[Math.floor(Math.random() * TEST_LEAD_PROFILES.length)];
  const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
  const syntheticPhone = `+91900001${randomSuffix}`;

  const admin = createAdminClient();
  const { data: lead, error: insertError } = await admin
    .from('leads')
    .insert({
      tenant_id: current.tenant.id,
      name: sample.name,
      phone: syntheticPhone,
      course_interest: sample.course,
      source: sample.source,
      campaign: 'demo-test-lead',
      status: 'new',
      is_demo_data: true,
    })
    .select('*')
    .single<Lead>();

  if (insertError || !lead) {
    return { error: 'Could not create test lead. Please try again.' };
  }

  await admin.from('lead_events').insert({
    tenant_id: current.tenant.id,
    lead_id: lead.id,
    user_id: current.profile.id,
    type: 'created',
    meta: { source: lead.source, demo_test_lead: true },
  });

  await notifyNewLead(lead, current.tenant);

  revalidatePath('/app/leads');
  revalidatePath('/app/messages');

  return {
    success: true,
    leadName: lead.name,
    ownerWhatsapp: current.tenant.owner_whatsapp,
    providerMode: getActiveWhatsAppProviderMode(),
  };
}

const demoPathSchema = z
  .string()
  .trim()
  .min(4)
  .max(120)
  .startsWith('/app');

export async function trackDemoPageVisitAction(path: string): Promise<void> {
  const parsed = demoPathSchema.safeParse(path);
  if (!parsed.success) {
    return;
  }

  const current = await getCurrentUserWithTenant();
  if (
    !current ||
    !current.tenant ||
    !current.tenant.is_demo ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return;
  }

  await logDemoPageVisit(current.tenant.id, current.user.id, parsed.data);
}
