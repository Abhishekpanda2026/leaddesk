-- LeadDesk Story: first-login flag on profiles + demo_events engagement tracking

alter table public.profiles
  add column if not exists demo_story_seen boolean not null default false;

create table if not exists public.demo_events (
  id uuid primary key default gen_random_uuid(),
  demo_request_id uuid references public.demo_requests(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  session_id text not null,
  event text not null check (
    event in (
      'story_started',
      'scene_viewed',
      'story_completed',
      'calculator_used',
      'cta_test_lead',
      'cta_whatsapp',
      'story_closed_early'
    )
  ),
  scene_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_demo_events_created_at
  on public.demo_events (created_at desc);

create index if not exists idx_demo_events_demo_request_created_at
  on public.demo_events (demo_request_id, created_at desc);

create index if not exists idx_demo_events_tenant_created_at
  on public.demo_events (tenant_id, created_at desc);

create index if not exists idx_demo_events_session_created_at
  on public.demo_events (session_id, created_at desc);

alter table public.demo_events enable row level security;

create policy "super_admin_read_demo_events"
  on public.demo_events
  for select
  to authenticated
  using (public.is_super_admin());

grant all privileges on table public.demo_events to service_role;
grant select on table public.demo_events to authenticated;
