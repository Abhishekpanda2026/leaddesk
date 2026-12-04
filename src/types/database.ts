export type TenantStatus = 'active' | 'suspended' | 'expired';

export type UserRole = 'super_admin' | 'owner' | 'staff';

export type LeadStatus = 'new' | 'called' | 'demo_booked' | 'admitted' | 'lost';

export type LeadSource =
  | 'facebook_ad'
  | 'instagram_ad'
  | 'google_ad'
  | 'landing_page'
  | 'whatsapp'
  | 'manual'
  | 'demo'
  | (string & {});

export type LeadEventType =
  | 'created'
  | 'status_changed'
  | 'called'
  | 'whatsapp_opened'
  | 'note'
  | 'alert_sent'
  | 'reply_sent'
  | 'reminder_sent';

export type DemoRequestStatus = 'created' | 'active' | 'expired' | 'converted';

export interface TenantFeatures {
  lead_alerts: boolean;
  auto_reply: boolean;
  reminders: boolean;
  reports: boolean;
  fee_reminders: boolean;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  business_type: string;
  plan: string;
  status: TenantStatus;
  is_demo: boolean;
  demo_expires_at: string | null;
  plan_expires_at: string | null;
  features: TenantFeatures;
  intake_key: string;
  owner_whatsapp: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  tenant_id: string | null;
  role: UserRole;
  full_name: string;
  phone: string | null;
  demo_story_seen?: boolean;
  created_at: string;
}

export interface Lead {
  id: string;
  tenant_id: string;
  name: string;
  phone: string;
  email: string | null;
  course_interest: string | null;
  source: LeadSource;
  campaign: string | null;
  status: LeadStatus;
  assigned_to: string | null;
  notes: string | null;
  first_called_at: string | null;
  is_demo_data: boolean;
  created_at: string;
  updated_at: string;
}

export interface LeadEvent {
  id: string;
  tenant_id: string;
  lead_id: string;
  user_id: string | null;
  type: LeadEventType;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface MessageLog {
  id: string;
  tenant_id: string;
  lead_id: string | null;
  to_number: string;
  template: string;
  body: string;
  provider: string;
  status: string;
  error: string | null;
  created_at: string;
}

export interface DemoRequest {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  tenant_id: string | null;
  user_id: string | null;
  status: DemoRequestStatus;
  login_count: number;
  last_login_at: string | null;
  created_at: string;
}

export interface DemoMagicToken {
  jti: string;
  demo_request_id: string;
  user_id: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

export interface DemoPageEvent {
  id: string;
  demo_request_id: string | null;
  tenant_id: string;
  user_id: string | null;
  path: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  tenant_id: string | null;
  action: string;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface ReportSnapshot {
  id: string;
  tenant_id: string;
  period_start: string;
  period_end: string;
  total_leads: number;
  calls_made: number;
  demos_booked: number;
  admissions: number;
  avg_first_call_minutes: number | null;
  top_source: string | null;
  breakdown: Record<string, unknown>;
  created_at: string;
}

export interface EmailLog {
  id: string;
  tenant_id: string | null;
  to_email: string;
  subject: string;
  status: 'sent' | 'failed' | 'logged';
  error: string | null;
  created_at: string;
}
