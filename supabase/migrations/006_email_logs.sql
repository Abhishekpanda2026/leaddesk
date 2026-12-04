-- LeadDesk Email Logs Table (Gmail SMTP & Provider Tracking)
-- Note: Named 006_email_logs.sql because 001..005 already exist in this repo.

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete set null,
  to_email text not null,
  subject text not null,
  status text not null check (status in ('sent', 'failed', 'logged')),
  error text,
  created_at timestamptz not null default now()
);

create index idx_email_logs_created_at on public.email_logs (created_at desc);
create index idx_email_logs_tenant_created_at on public.email_logs (tenant_id, created_at desc);

alter table public.email_logs enable row level security;

create policy "super_admin_all_email_logs"
  on public.email_logs
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

grant all privileges on table public.email_logs to service_role;
grant select, insert, update, delete on table public.email_logs to authenticated;
