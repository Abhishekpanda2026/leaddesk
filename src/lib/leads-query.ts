import 'server-only';

import {
  getIstDateInputEndIso,
  getIstDateInputStartIso,
  getIstDaysAgoStartIso,
  getIstMonthStartIso,
  getIstTodayStartIso,
} from '@/lib/date';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { LeadFilters } from '@/lib/validators/lead';
import type { Lead, LeadEvent, UserRole } from '@/types/database';

export const LEADS_PAGE_SIZE = 20;

export interface TeamMember {
  id: string;
  full_name: string;
  role: UserRole;
}

export interface LeadsSummary {
  newToday: number;
  notCalled: number;
  demoBooked: number;
  admittedThisMonth: number;
  totalTenantLeads: number;
}

export function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[,()*\\]/g, ' ').trim();
}

/**
 * Uses the admin client strictly filtered by tenant_id because RLS restricts
 * staff users to reading only their own profile row. Returns only id, full_name, role.
 */
export async function getTenantTeamMembers(
  tenantId: string
): Promise<TeamMember[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('profiles')
    .select('id, full_name, role')
    .eq('tenant_id', tenantId)
    .in('role', ['owner', 'staff'])
    .order('role', { ascending: true })
    .order('full_name', { ascending: true })
    .returns<TeamMember[]>();

  return (data ?? []).map((member) => ({
    ...member,
    full_name: member.full_name || (member.role === 'owner' ? 'Owner' : 'Staff'),
  }));
}

export async function getLeadsSummary(
  tenantId: string,
  nowMs: number
): Promise<LeadsSummary> {
  const supabase = await createClient();
  const todayStart = getIstTodayStartIso(nowMs);
  const monthStart = getIstMonthStartIso(nowMs);

  const [newTodayRes, notCalledRes, demoBookedRes, admittedRes, totalRes] =
    await Promise.all([
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .gte('created_at', todayStart),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .eq('status', 'new'),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .eq('status', 'demo_booked'),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .eq('status', 'admitted')
        .gte('updated_at', monthStart),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId),
    ]);

  return {
    newToday: newTodayRes.count ?? 0,
    notCalled: notCalledRes.count ?? 0,
    demoBooked: demoBookedRes.count ?? 0,
    admittedThisMonth: admittedRes.count ?? 0,
    totalTenantLeads: totalRes.count ?? 0,
  };
}

interface LeadFilterBuilder {
  eq(column: string, value: string): LeadFilterBuilder;
  is(column: string, value: null): LeadFilterBuilder;
  gte(column: string, value: string): LeadFilterBuilder;
  lte(column: string, value: string): LeadFilterBuilder;
  or(filters: string): LeadFilterBuilder;
  order(
    column: string,
    options: { ascending: boolean }
  ): LeadFilterBuilder;
  range(
    from: number,
    to: number
  ): PromiseLike<{ data: Lead[] | null; count: number | null }>;
  limit(count: number): PromiseLike<{ data: Lead[] | null }>;
}

function applyLeadFilters(
  query: LeadFilterBuilder,
  filters: LeadFilters,
  nowMs: number
): LeadFilterBuilder {
  let q = query;

  if (filters.status) {
    q = q.eq('status', filters.status);
  }

  if (filters.source) {
    q = q.eq('source', filters.source);
  }

  if (filters.assigned === 'unassigned') {
    q = q.is('assigned_to', null);
  } else if (filters.assigned) {
    q = q.eq('assigned_to', filters.assigned);
  }

  if (filters.date === 'today') {
    q = q.gte('created_at', getIstTodayStartIso(nowMs));
  } else if (filters.date === '7d') {
    q = q.gte('created_at', getIstDaysAgoStartIso(6, nowMs));
  } else if (filters.date === '30d') {
    q = q.gte('created_at', getIstDaysAgoStartIso(29, nowMs));
  } else if (filters.date === 'month') {
    q = q.gte('created_at', getIstMonthStartIso(nowMs));
  } else if (filters.date === 'custom') {
    if (filters.from) {
      const fromIso = getIstDateInputStartIso(filters.from);
      if (fromIso) {
        q = q.gte('created_at', fromIso);
      }
    }
    if (filters.to) {
      const toIso = getIstDateInputEndIso(filters.to);
      if (toIso) {
        q = q.lte('created_at', toIso);
      }
    }
  }

  if (filters.q) {
    const safeQ = sanitizeSearchTerm(filters.q);
    if (safeQ) {
      q = q.or(`name.ilike.%${safeQ}%,phone.ilike.%${safeQ}%`);
    }
  }

  return q;
}

export async function queryFilteredLeads(
  tenantId: string,
  filters: LeadFilters,
  options: { page: number; pageSize: number; nowMs: number }
): Promise<{ leads: Lead[]; totalCount: number }> {
  const supabase = await createClient();
  const from = (options.page - 1) * options.pageSize;
  const to = from + options.pageSize - 1;

  const baseQuery = supabase
    .from('leads')
    .select('*', { count: 'exact' })
    .eq('tenant_id', tenantId);

  const filtered = applyLeadFilters(
    baseQuery as unknown as LeadFilterBuilder,
    filters,
    options.nowMs
  );

  const { data, count } = await filtered
    .order('created_at', { ascending: false })
    .range(from, to);

  return {
    leads: data ?? [],
    totalCount: count ?? 0,
  };
}

export async function queryLeadsForExport(
  tenantId: string,
  filters: LeadFilters,
  nowMs: number
): Promise<Lead[]> {
  const supabase = await createClient();

  const baseQuery = supabase
    .from('leads')
    .select('*')
    .eq('tenant_id', tenantId);

  const filtered = applyLeadFilters(
    baseQuery as unknown as LeadFilterBuilder,
    filters,
    nowMs
  );

  const { data } = await filtered
    .order('created_at', { ascending: false })
    .limit(5000);

  return data ?? [];
}

export async function getLeadWithEvents(
  tenantId: string,
  leadId: string
): Promise<{ lead: Lead; events: LeadEvent[] } | null> {
  const supabase = await createClient();

  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('id', leadId)
    .maybeSingle<Lead>();

  if (!lead) {
    return null;
  }

  const { data: events } = await supabase
    .from('lead_events')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .returns<LeadEvent[]>();

  return {
    lead,
    events: events ?? [],
  };
}
