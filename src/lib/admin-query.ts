import 'server-only';

import { getIstDaysAgoStartIso, getIstMonthStartIso } from '@/lib/date';
import { getTodayEmailsSentCount } from '@/lib/email';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AdminClientFilters } from '@/lib/validators/admin';
import type {
  AuditLog,
  DemoRequest,
  EmailLog,
  MessageLog,
  Profile,
  Tenant,
} from '@/types/database';

async function listAllAuthEmailMap(): Promise<Map<string, string>> {
  const admin = createAdminClient();
  const map = new Map<string, string>();
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error || !data?.users) {
      break;
    }
    for (const u of data.users) {
      if (u.email) {
        map.set(u.id, u.email);
      }
    }
    if (data.users.length < perPage) {
      break;
    }
    page += 1;
  }

  return map;
}

export interface AdminOverviewStats {
  totalClients: number;
  activeClients: number;
  activeDemos: number;
  demosThisWeek: number;
  leadsThisMonth: number;
  emailsSentToday: number;
  recentAuditLogs: (AuditLog & { tenantName: string | null })[];
}

export async function getAdminOverviewStats(
  nowMs: number
): Promise<AdminOverviewStats> {
  const admin = createAdminClient();
  const nowIso = new Date(nowMs).toISOString();
  const weekStart = getIstDaysAgoStartIso(6, nowMs);
  const monthStart = getIstMonthStartIso(nowMs);

  const [
    totalClientsRes,
    activeClientsRes,
    activeDemosRes,
    demosWeekRes,
    leadsMonthRes,
    emailsSentToday,
    auditRes,
  ] = await Promise.all([
    admin
      .from('tenants')
      .select('id', { count: 'exact', head: true })
      .eq('is_demo', false),
    admin
      .from('tenants')
      .select('id', { count: 'exact', head: true })
      .eq('is_demo', false)
      .eq('status', 'active'),
    admin
      .from('tenants')
      .select('id', { count: 'exact', head: true })
      .eq('is_demo', true)
      .eq('status', 'active')
      .gt('demo_expires_at', nowIso),
    admin
      .from('demo_requests')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', weekStart),
    admin
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('is_demo_data', false)
      .gte('created_at', monthStart),
    getTodayEmailsSentCount(),
    admin
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(15)
      .returns<AuditLog[]>(),
  ]);

  const logs = auditRes.data ?? [];
  const tenantIds = Array.from(
    new Set(logs.map((l) => l.tenant_id).filter((id): id is string => Boolean(id)))
  );
  const tenantNameMap = new Map<string, string>();
  if (tenantIds.length > 0) {
    const { data: tenants } = await admin
      .from('tenants')
      .select('id, name')
      .in('id', tenantIds)
      .returns<Pick<Tenant, 'id' | 'name'>[]>();
    for (const t of tenants ?? []) {
      tenantNameMap.set(t.id, t.name);
    }
  }

  return {
    totalClients: totalClientsRes.count ?? 0,
    activeClients: activeClientsRes.count ?? 0,
    activeDemos: activeDemosRes.count ?? 0,
    demosThisWeek: demosWeekRes.count ?? 0,
    leadsThisMonth: leadsMonthRes.count ?? 0,
    emailsSentToday,
    recentAuditLogs: logs.map((l) => ({
      ...l,
      tenantName: l.tenant_id ? (tenantNameMap.get(l.tenant_id) ?? null) : null,
    })),
  };
}

export interface AdminClientRow {
  tenant: Tenant;
  ownerName: string;
  ownerEmail: string | null;
  leadsThisMonth: number;
  lastActivityAt: string | null;
  expiryIso: string | null;
}

export async function getAdminClientsList(
  filters: AdminClientFilters,
  nowMs: number
): Promise<AdminClientRow[]> {
  const admin = createAdminClient();
  const monthStart = getIstMonthStartIso(nowMs);

  let tenantsQuery = admin
    .from('tenants')
    .select('*')
    .order('created_at', { ascending: false });

  if (!filters.includeDemos) {
    tenantsQuery = tenantsQuery.eq('is_demo', false);
  }
  if (filters.status) {
    tenantsQuery = tenantsQuery.eq('status', filters.status);
  }
  if (filters.plan) {
    tenantsQuery = tenantsQuery.eq('plan', filters.plan);
  }

  const [{ data: tenants }, { data: ownerProfiles }, emailMap, { data: monthLeads }, { data: latestEvents }] =
    await Promise.all([
      tenantsQuery.returns<Tenant[]>(),
      admin
        .from('profiles')
        .select('id, tenant_id, full_name')
        .eq('role', 'owner')
        .returns<Pick<Profile, 'id' | 'tenant_id' | 'full_name'>[]>(),
      listAllAuthEmailMap(),
      admin
        .from('leads')
        .select('tenant_id')
        .gte('created_at', monthStart)
        .returns<{ tenant_id: string }[]>(),
      admin
        .from('lead_events')
        .select('tenant_id, created_at')
        .order('created_at', { ascending: false })
        .limit(1500)
        .returns<{ tenant_id: string; created_at: string }[]>(),
    ]);

  const ownerByTenant = new Map<
    string,
    { id: string; full_name: string; email: string | null }
  >();
  for (const p of ownerProfiles ?? []) {
    if (p.tenant_id && !ownerByTenant.has(p.tenant_id)) {
      ownerByTenant.set(p.tenant_id, {
        id: p.id,
        full_name: p.full_name,
        email: emailMap.get(p.id) ?? null,
      });
    }
  }

  const leadsCountMap = new Map<string, number>();
  for (const row of monthLeads ?? []) {
    leadsCountMap.set(
      row.tenant_id,
      (leadsCountMap.get(row.tenant_id) ?? 0) + 1
    );
  }

  const lastActivityMap = new Map<string, string>();
  for (const ev of latestEvents ?? []) {
    if (!lastActivityMap.has(ev.tenant_id)) {
      lastActivityMap.set(ev.tenant_id, ev.created_at);
    }
  }

  const rows: AdminClientRow[] = (tenants ?? []).map((tenant) => {
    const owner = ownerByTenant.get(tenant.id);
    const expiryIso = tenant.is_demo
      ? tenant.demo_expires_at
      : tenant.plan_expires_at;

    return {
      tenant,
      ownerName: owner?.full_name || 'Owner',
      ownerEmail: owner?.email ?? null,
      leadsThisMonth: leadsCountMap.get(tenant.id) ?? 0,
      lastActivityAt: lastActivityMap.get(tenant.id) ?? tenant.created_at,
      expiryIso,
    };
  });

  if (!filters.q) {
    return rows;
  }

  const qLower = filters.q.toLowerCase();
  return rows.filter(
    (r) =>
      r.tenant.name.toLowerCase().includes(qLower) ||
      r.tenant.slug.toLowerCase().includes(qLower) ||
      r.ownerName.toLowerCase().includes(qLower) ||
      (r.ownerEmail?.toLowerCase().includes(qLower) ?? false) ||
      (r.tenant.owner_whatsapp?.toLowerCase().includes(qLower) ?? false)
  );
}

export interface AdminClientDetail {
  tenant: Tenant;
  owner: (Profile & { email: string | null }) | null;
  leadsTotal: number;
  leadsThisMonth: number;
  leadsUncalled: number;
  messageLogs: MessageLog[];
  auditLogs: AuditLog[];
}

export async function getAdminClientDetail(
  tenantId: string,
  nowMs: number
): Promise<AdminClientDetail | null> {
  const admin = createAdminClient();
  const monthStart = getIstMonthStartIso(nowMs);

  const { data: tenant } = await admin
    .from('tenants')
    .select('*')
    .eq('id', tenantId)
    .maybeSingle<Tenant>();

  if (!tenant) {
    return null;
  }

  const [
    ownerRes,
    totalRes,
    monthRes,
    uncalledRes,
    messagesRes,
    auditRes,
  ] = await Promise.all([
    admin
      .from('profiles')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('role', 'owner')
      .limit(1)
      .maybeSingle<Profile>(),
    admin
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId),
    admin
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .gte('created_at', monthStart),
    admin
      .from('leads')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .eq('status', 'new'),
    admin
      .from('message_logs')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(15)
      .returns<MessageLog[]>(),
    admin
      .from('audit_logs')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(15)
      .returns<AuditLog[]>(),
  ]);

  let owner: (Profile & { email: string | null }) | null = null;
  if (ownerRes.data) {
    const { data: authUser } = await admin.auth.admin.getUserById(
      ownerRes.data.id
    );
    owner = {
      ...ownerRes.data,
      email: authUser.user?.email ?? null,
    };
  }

  return {
    tenant,
    owner,
    leadsTotal: totalRes.count ?? 0,
    leadsThisMonth: monthRes.count ?? 0,
    leadsUncalled: uncalledRes.count ?? 0,
    messageLogs: messagesRes.data ?? [],
    auditLogs: auditRes.data ?? [],
  };
}

export interface AdminDemoRequestRow {
  request: DemoRequest;
  tenantName: string | null;
  tenantIsDemo: boolean;
  tenantStatus: string | null;
  demoExpiresAt: string | null;
  pageVisits: number;
  storyWatchStatus: 'none' | 'partial' | 'complete';
  lastSceneReached: string | null;
  usedCalculator: boolean;
}

function parseSceneNumber(sceneId: string | null): number {
  if (!sceneId) return -1;
  const match = /^scene-(\d+)$/.exec(sceneId);
  return match ? Number(match[1]) : -1;
}

export async function getAdminDemoRequests(): Promise<AdminDemoRequestRow[]> {
  const admin = createAdminClient();

  const [{ data: requests }, { data: pageEvents }, storyEventsRes] =
    await Promise.all([
      admin
        .from('demo_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .returns<DemoRequest[]>(),
      admin
        .from('demo_page_events')
        .select('demo_request_id')
        .returns<{ demo_request_id: string | null }[]>(),
      admin
        .from('demo_events')
        .select('demo_request_id, event, scene_id')
        .not('demo_request_id', 'is', null)
        .returns<
          {
            demo_request_id: string | null;
            event: string;
            scene_id: string | null;
          }[]
        >(),
    ]);

  const list = requests ?? [];
  const tenantIds = Array.from(
    new Set(
      list.map((r) => r.tenant_id).filter((id): id is string => Boolean(id))
    )
  );

  const tenantMap = new Map<
    string,
    Pick<Tenant, 'id' | 'name' | 'is_demo' | 'status' | 'demo_expires_at'>
  >();
  if (tenantIds.length > 0) {
    const { data: tenants } = await admin
      .from('tenants')
      .select('id, name, is_demo, status, demo_expires_at')
      .in('id', tenantIds)
      .returns<
        Pick<Tenant, 'id' | 'name' | 'is_demo' | 'status' | 'demo_expires_at'>[]
      >();
    for (const t of tenants ?? []) {
      tenantMap.set(t.id, t);
    }
  }

  const visitCountMap = new Map<string, number>();
  for (const ev of pageEvents ?? []) {
    if (ev.demo_request_id) {
      visitCountMap.set(
        ev.demo_request_id,
        (visitCountMap.get(ev.demo_request_id) ?? 0) + 1
      );
    }
  }

  const storyStatsMap = new Map<
    string,
    {
      started: boolean;
      completed: boolean;
      usedCalculator: boolean;
      maxSceneIndex: number;
    }
  >();

  for (const ev of storyEventsRes.data ?? []) {
    if (!ev.demo_request_id) continue;
    const prev = storyStatsMap.get(ev.demo_request_id) ?? {
      started: false,
      completed: false,
      usedCalculator: false,
      maxSceneIndex: -1,
    };

    if (ev.event === 'story_started' || ev.event === 'scene_viewed') {
      prev.started = true;
    }
    if (ev.event === 'story_completed') {
      prev.completed = true;
      prev.started = true;
    }
    if (ev.event === 'calculator_used') {
      prev.usedCalculator = true;
    }
    const idx = parseSceneNumber(ev.scene_id);
    if (idx > prev.maxSceneIndex) {
      prev.maxSceneIndex = idx;
    }

    storyStatsMap.set(ev.demo_request_id, prev);
  }

  return list.map((req) => {
    const tenant = req.tenant_id ? tenantMap.get(req.tenant_id) : undefined;
    const story = storyStatsMap.get(req.id);
    const storyWatchStatus: AdminDemoRequestRow['storyWatchStatus'] =
      story?.completed ? 'complete' : story?.started ? 'partial' : 'none';
    const lastSceneReached =
      story && story.maxSceneIndex >= 0
        ? `Scene ${story.maxSceneIndex + 1} / 15`
        : null;

    return {
      request: req,
      tenantName: tenant?.name ?? null,
      tenantIsDemo: tenant?.is_demo ?? false,
      tenantStatus: tenant?.status ?? null,
      demoExpiresAt: tenant?.demo_expires_at ?? null,
      pageVisits: visitCountMap.get(req.id) ?? 0,
      storyWatchStatus,
      lastSceneReached,
      usedCalculator: Boolean(story?.usedCalculator),
    };
  });
}

export async function getRecentEmailLogs(limit = 15): Promise<EmailLog[]> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('email_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)
      .returns<EmailLog[]>();

    if (error) {
      return [];
    }
    return data ?? [];
  } catch {
    return [];
  }
}
