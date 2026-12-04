-- LeadDesk Phase 8 Automation: Weekly Reports Snapshot Table

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  period_start timestamptz not null,
  period_end timestamptz not null,
  total_leads integer not null default 0,
  calls_made integer not null default 0,
  demos_booked integer not null default 0,
  admissions integer not null default 0,
  avg_first_call_minutes integer,
  top_source text,
  breakdown jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index uq_reports_tenant_period
  on public.reports (tenant_id, period_start, period_end);

create index idx_reports_tenant_created_at
  on public.reports (tenant_id, created_at desc);

alter table public.reports enable row level security;

create policy "super_admin_all_reports"
  on public.reports
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "tenant_users_select_own_reports"
  on public.reports
  for select
  to authenticated
  using (tenant_id = public.current_tenant_id());

grant all privileges on table public.reports to service_role;
grant select, insert, update, delete on table public.reports to authenticated;
