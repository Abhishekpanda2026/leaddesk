-- LeadDesk Phase 1 Initial Schema, Indexes, Triggers, Helper Functions & RLS

-- ============================================================================
-- 1. TABLES
-- ============================================================================

create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  business_type text not null default 'coaching',
  plan text not null default 'trial',
  status text not null default 'active' check (status in ('active', 'suspended', 'expired')),
  is_demo boolean not null default false,
  demo_expires_at timestamptz,
  features jsonb not null default '{"lead_alerts":true,"auto_reply":true,"reminders":true,"reports":true,"fee_reminders":false}'::jsonb,
  intake_key text not null unique default replace(gen_random_uuid()::text, '-', ''),
  owner_whatsapp text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid references public.tenants(id) on delete cascade,
  role text not null check (role in ('super_admin', 'owner', 'staff')),
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  constraint profiles_role_tenant_check check (
    (role = 'super_admin' and tenant_id is null)
    or (role in ('owner', 'staff') and tenant_id is not null)
  )
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  phone text not null,
  email text,
  course_interest text,
  source text not null default 'manual',
  campaign text,
  status text not null default 'new' check (status in ('new', 'called', 'demo_booked', 'admitted', 'lost')),
  assigned_to uuid references public.profiles(id) on delete set null,
  notes text,
  first_called_at timestamptz,
  is_demo_data boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lead_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  type text not null check (
    type in (
      'created',
      'status_changed',
      'called',
      'whatsapp_opened',
      'note',
      'alert_sent',
      'reply_sent',
      'reminder_sent'
    )
  ),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.message_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  to_number text not null,
  template text not null,
  body text not null,
  provider text not null,
  status text not null,
  error text,
  created_at timestamptz not null default now()
);

create table public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  whatsapp text not null,
  tenant_id uuid references public.tenants(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'created' check (status in ('created', 'active', 'expired', 'converted')),
  login_count integer not null default 0,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

create index idx_leads_tenant_created_at on public.leads (tenant_id, created_at desc);
create index idx_leads_tenant_status on public.leads (tenant_id, status);
create index idx_leads_phone on public.leads (phone);

create index idx_lead_events_tenant_created_at on public.lead_events (tenant_id, created_at desc);
create index idx_lead_events_lead_id on public.lead_events (lead_id, created_at desc);

create index idx_message_logs_tenant_created_at on public.message_logs (tenant_id, created_at desc);
create index idx_message_logs_tenant_status on public.message_logs (tenant_id, status);

create index idx_profiles_tenant_id on public.profiles (tenant_id);
create index idx_demo_requests_created_at on public.demo_requests (created_at desc);

-- ============================================================================
-- 3. UPDATED_AT TRIGGER ON LEADS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_leads_updated_at
  before update on public.leads
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- 4. SECURITY-DEFINER HELPER FUNCTIONS
-- ============================================================================

create or replace function public.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select tenant_id
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
  );
$$;

create or replace function public.is_tenant_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'owner'
  );
$$;

revoke all on function public.current_tenant_id() from public;
grant execute on function public.current_tenant_id() to authenticated, service_role;

revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated, service_role;

revoke all on function public.is_tenant_owner() from public;
grant execute on function public.is_tenant_owner() to authenticated, service_role;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.leads enable row level security;
alter table public.lead_events enable row level security;
alter table public.message_logs enable row level security;
alter table public.demo_requests enable row level security;

-- tenants
create policy "super_admin_all_tenants"
  on public.tenants
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "tenant_users_read_own_tenant"
  on public.tenants
  for select
  to authenticated
  using (id = public.current_tenant_id());

-- profiles
create policy "super_admin_all_profiles"
  on public.profiles
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "users_read_own_profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "owner_read_tenant_profiles"
  on public.profiles
  for select
  to authenticated
  using (
    public.is_tenant_owner()
    and tenant_id = public.current_tenant_id()
  );

-- leads
create policy "super_admin_all_leads"
  on public.leads
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "tenant_users_all_own_leads"
  on public.leads
  for all
  to authenticated
  using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- lead_events
create policy "super_admin_all_lead_events"
  on public.lead_events
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "tenant_users_select_own_lead_events"
  on public.lead_events
  for select
  to authenticated
  using (tenant_id = public.current_tenant_id());

create policy "tenant_users_insert_own_lead_events"
  on public.lead_events
  for insert
  to authenticated
  with check (tenant_id = public.current_tenant_id());

-- message_logs
create policy "super_admin_all_message_logs"
  on public.message_logs
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "tenant_users_select_own_message_logs"
  on public.message_logs
  for select
  to authenticated
  using (tenant_id = public.current_tenant_id());

create policy "tenant_users_insert_own_message_logs"
  on public.message_logs
  for insert
  to authenticated
  with check (tenant_id = public.current_tenant_id());

-- demo_requests (super_admin only; public inserts go through server route with admin client)
create policy "super_admin_all_demo_requests"
  on public.demo_requests
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- ============================================================================
-- 6. ROLE GRANTS (RLS still enforces strict tenant & role isolation)
-- ============================================================================

grant usage on schema public to authenticated, service_role;

grant all privileges on table
  public.tenants,
  public.profiles,
  public.leads,
  public.lead_events,
  public.message_logs,
  public.demo_requests
to service_role;

grant select, insert, update, delete on table
  public.tenants,
  public.profiles,
  public.leads,
  public.lead_events,
  public.message_logs,
  public.demo_requests
to authenticated;
