-- Grant schema & table privileges to authenticated and service_role
-- (RLS policies on every table still enforce strict tenant/role isolation for authenticated users.)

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
