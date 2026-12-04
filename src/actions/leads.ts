'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import { getTenantTeamMembers } from '@/lib/leads-query';
import { createClient } from '@/lib/supabase/server';
import { getTenantBlockReason } from '@/lib/tenant-status';
import {
  assignLeadSchema,
  createLeadSchema,
  leadIdSchema,
  updateLeadNotesSchema,
  updateLeadStatusSchema,
} from '@/lib/validators/lead';
import type { LeadStatus } from '@/types/database';

async function requireActiveTenantContext() {
  const current = await getCurrentUserWithTenant();
  if (
    !current ||
    current.profile.role === 'super_admin' ||
    !current.tenant ||
    getTenantBlockReason(current.tenant) !== null
  ) {
    return null;
  }

  return {
    profile: current.profile,
    tenant: current.tenant,
  };
}

export interface CreateLeadActionState {
  success?: boolean;
  error?: string;
  fieldErrors?: {
    name?: string;
    phone?: string;
    email?: string;
    course_interest?: string;
    source?: string;
    campaign?: string;
    assigned_to?: string;
    notes?: string;
  };
}

export async function createManualLeadAction(
  _prevState: CreateLeadActionState,
  formData: FormData
): Promise<CreateLeadActionState> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'You are not authorized to add leads.' };
  }

  const parsed = createLeadSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    email: formData.get('email') ?? '',
    course_interest: formData.get('course_interest') ?? '',
    source: formData.get('source') || 'manual',
    campaign: formData.get('campaign') ?? '',
    assigned_to: formData.get('assigned_to') ?? '',
    notes: formData.get('notes') ?? '',
  });

  if (!parsed.success) {
    const fieldErrors: CreateLeadActionState['fieldErrors'] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<
        CreateLeadActionState['fieldErrors']
      >;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  let assignedTo = parsed.data.assigned_to;
  if (assignedTo) {
    const members = await getTenantTeamMembers(ctx.tenant.id);
    if (!members.some((m) => m.id === assignedTo)) {
      assignedTo = null;
    }
  }

  const supabase = await createClient();
  const { data: inserted, error: insertError } = await supabase
    .from('leads')
    .insert({
      tenant_id: ctx.tenant.id,
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email,
      course_interest: parsed.data.course_interest,
      source: parsed.data.source,
      campaign: parsed.data.campaign,
      status: 'new',
      assigned_to: assignedTo,
      notes: parsed.data.notes,
    })
    .select('id, source')
    .single<{ id: string; source: string }>();

  if (insertError || !inserted) {
    return { error: 'Could not add lead. Please try again.' };
  }

  await supabase.from('lead_events').insert({
    tenant_id: ctx.tenant.id,
    lead_id: inserted.id,
    user_id: ctx.profile.id,
    type: 'created',
    meta: { source: inserted.source, manual: true },
  });

  revalidatePath('/app/leads');

  return { success: true };
}

export async function updateLeadStatusAction(input: {
  lead_id: string;
  status: LeadStatus;
}): Promise<{
  success?: boolean;
  error?: string;
  status?: LeadStatus;
  first_called_at?: string | null;
}> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const parsed = updateLeadStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { error: 'Invalid status selection.' };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from('leads')
    .select('id, status, first_called_at')
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', parsed.data.lead_id)
    .maybeSingle<{
      id: string;
      status: LeadStatus;
      first_called_at: string | null;
    }>();

  if (!existing) {
    return { error: 'Lead not found.' };
  }

  if (existing.status === parsed.data.status) {
    return {
      success: true,
      status: existing.status,
      first_called_at: existing.first_called_at,
    };
  }

  const nextFirstCalledAt =
    parsed.data.status === 'called' && !existing.first_called_at
      ? new Date().toISOString()
      : existing.first_called_at;

  const { error: updateError } = await supabase
    .from('leads')
    .update({
      status: parsed.data.status,
      first_called_at: nextFirstCalledAt,
    })
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', existing.id);

  if (updateError) {
    return { error: 'Could not update status.' };
  }

  await supabase.from('lead_events').insert({
    tenant_id: ctx.tenant.id,
    lead_id: existing.id,
    user_id: ctx.profile.id,
    type: 'status_changed',
    meta: {
      from: existing.status,
      to: parsed.data.status,
    },
  });

  revalidatePath('/app/leads');
  revalidatePath(`/app/leads/${existing.id}`);

  return {
    success: true,
    status: parsed.data.status,
    first_called_at: nextFirstCalledAt,
  };
}

export async function logLeadCallAction(leadId: string): Promise<{
  success?: boolean;
  error?: string;
  status?: LeadStatus;
  first_called_at?: string | null;
}> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const parsed = leadIdSchema.safeParse({ lead_id: leadId });
  if (!parsed.success) {
    return { error: 'Invalid lead ID.' };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase
    .from('leads')
    .select('id, phone, status, first_called_at')
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', parsed.data.lead_id)
    .maybeSingle<{
      id: string;
      phone: string;
      status: LeadStatus;
      first_called_at: string | null;
    }>();

  if (!lead) {
    return { error: 'Lead not found.' };
  }

  const eventsToInsert: {
    tenant_id: string;
    lead_id: string;
    user_id: string;
    type: 'called' | 'status_changed';
    meta: Record<string, unknown>;
  }[] = [
    {
      tenant_id: ctx.tenant.id,
      lead_id: lead.id,
      user_id: ctx.profile.id,
      type: 'called',
      meta: { phone: lead.phone },
    },
  ];

  const isFirstCall = !lead.first_called_at;
  const shouldMoveToCalled = lead.status === 'new';
  const nextFirstCalledAt = lead.first_called_at ?? new Date().toISOString();
  const nextStatus: LeadStatus = shouldMoveToCalled ? 'called' : lead.status;

  if (isFirstCall || shouldMoveToCalled) {
    await supabase
      .from('leads')
      .update({
        first_called_at: nextFirstCalledAt,
        status: nextStatus,
      })
      .eq('tenant_id', ctx.tenant.id)
      .eq('id', lead.id);

    if (shouldMoveToCalled) {
      eventsToInsert.push({
        tenant_id: ctx.tenant.id,
        lead_id: lead.id,
        user_id: ctx.profile.id,
        type: 'status_changed',
        meta: { from: 'new', to: 'called', trigger: 'first_call' },
      });
    }
  }

  await supabase.from('lead_events').insert(eventsToInsert);

  revalidatePath('/app/leads');
  revalidatePath(`/app/leads/${lead.id}`);

  return {
    success: true,
    status: nextStatus,
    first_called_at: nextFirstCalledAt,
  };
}

export async function logLeadWhatsAppAction(leadId: string): Promise<{
  success?: boolean;
  error?: string;
}> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const parsed = leadIdSchema.safeParse({ lead_id: leadId });
  if (!parsed.success) {
    return { error: 'Invalid lead ID.' };
  }

  const supabase = await createClient();
  const { data: lead } = await supabase
    .from('leads')
    .select('id, phone')
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', parsed.data.lead_id)
    .maybeSingle<{ id: string; phone: string }>();

  if (!lead) {
    return { error: 'Lead not found.' };
  }

  await supabase.from('lead_events').insert({
    tenant_id: ctx.tenant.id,
    lead_id: lead.id,
    user_id: ctx.profile.id,
    type: 'whatsapp_opened',
    meta: { phone: lead.phone },
  });

  revalidatePath(`/app/leads/${lead.id}`);

  return { success: true };
}

export interface UpdateNotesActionState {
  success?: boolean;
  message?: string;
  error?: string;
}

export async function updateLeadNotesAction(
  _prevState: UpdateNotesActionState,
  formData: FormData
): Promise<UpdateNotesActionState> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const parsed = updateLeadNotesSchema.safeParse({
    lead_id: formData.get('lead_id'),
    notes: formData.get('notes') ?? '',
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid notes.' };
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from('leads')
    .update({ notes: parsed.data.notes })
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', parsed.data.lead_id)
    .select('id')
    .maybeSingle();

  if (error || !updated) {
    return { error: 'Could not save notes.' };
  }

  if (parsed.data.notes) {
    await supabase.from('lead_events').insert({
      tenant_id: ctx.tenant.id,
      lead_id: parsed.data.lead_id,
      user_id: ctx.profile.id,
      type: 'note',
      meta: { text: parsed.data.notes },
    });
  }

  revalidatePath('/app/leads');
  revalidatePath(`/app/leads/${parsed.data.lead_id}`);

  return {
    success: true,
    message: dict.leads.notesSaved,
  };
}

export async function assignLeadAction(input: {
  lead_id: string;
  assigned_to: string | null;
}): Promise<{
  success?: boolean;
  error?: string;
  assigned_to?: string | null;
}> {
  const ctx = await requireActiveTenantContext();
  if (!ctx) {
    return { error: 'Session expired. Please sign in again.' };
  }

  const parsed = assignLeadSchema.safeParse(input);
  if (!parsed.success) {
    return { error: 'Invalid staff selection.' };
  }

  let assignedName: string | null = null;
  if (parsed.data.assigned_to) {
    const members = await getTenantTeamMembers(ctx.tenant.id);
    const match = members.find((m) => m.id === parsed.data.assigned_to);
    if (!match) {
      return { error: 'Staff member not found in your account.' };
    }
    assignedName = match.full_name;
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from('leads')
    .update({ assigned_to: parsed.data.assigned_to })
    .eq('tenant_id', ctx.tenant.id)
    .eq('id', parsed.data.lead_id)
    .select('id')
    .maybeSingle();

  if (error || !updated) {
    return { error: 'Could not update lead assignment.' };
  }

  await supabase.from('lead_events').insert({
    tenant_id: ctx.tenant.id,
    lead_id: parsed.data.lead_id,
    user_id: ctx.profile.id,
    type: 'note',
    meta: {
      text: assignedName ? `Assigned to ${assignedName}` : 'Lead unassigned',
      system: true,
    },
  });

  revalidatePath('/app/leads');
  revalidatePath(`/app/leads/${parsed.data.lead_id}`);

  return {
    success: true,
    assigned_to: parsed.data.assigned_to,
  };
}
