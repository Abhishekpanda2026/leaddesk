-- LeadDesk Phase 6 Self-Serve Demo Support (magic tokens & engagement tracking)

create table public.demo_magic_tokens (
  jti text primary key,
  demo_request_id uuid not null references public.demo_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.demo_page_events (
  id uuid primary key default gen_random_uuid(),
  demo_request_id uuid references public.demo_requests(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  path text not null,
  created_at timestamptz not null default now()
);

create index idx_demo_magic_tokens_expires_at on public.demo_magic_tokens (expires_at);
create index idx_demo_page_events_tenant_created_at on public.demo_page_events (tenant_id, created_at desc);
create index idx_demo_page_events_request_created_at on public.demo_page_events (demo_request_id, created_at desc);
create index idx_demo_requests_email on public.demo_requests (lower(email));
create index idx_demo_requests_whatsapp on public.demo_requests (whatsapp);

alter table public.demo_magic_tokens enable row level security;
alter table public.demo_page_events enable row level security;

create policy "super_admin_all_demo_magic_tokens"
  on public.demo_magic_tokens
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "super_admin_all_demo_page_events"
  on public.demo_page_events
  for all
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

grant all privileges on table
  public.demo_magic_tokens,
  public.demo_page_events
to service_role;

grant select, insert, update, delete on table
  public.demo_magic_tokens,
  public.demo_page_events
to authenticated;
