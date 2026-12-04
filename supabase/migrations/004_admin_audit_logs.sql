-- LeadDesk Phase 7 Super Admin Panel: tenant plan expiry & admin audit logs

alter table public.tenants
  add column if not exists plan_expires_at timestamptz;

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  action text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_logs_created_at on public.audit_logs (created_at desc);
create index idx_audit_logs_tenant_created_at on public.audit_logs (tenant_id, created_at desc);

alter table public.audit_logs enable row level security;

create policy "super_admin_all_audit_logs"
  on public.audit_logs
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

grant all privileges on table public.audit_logs to service_role;
grant select, insert, update, delete on table public.audit_logs to authenticated;
