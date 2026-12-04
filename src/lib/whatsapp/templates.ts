export type TemplateName =
  | 'new_lead_alert'
  | 'lead_auto_reply'
  | 'stale_lead_reminder'
  | 'weekly_report'
  | 'demo_welcome';

export interface WhatsAppTemplateConfig {
  name: TemplateName;
  label: string;
  language: 'en';
  category: 'UTILITY';
  recipient: 'owner' | 'student';
  paramNames: readonly string[];
  body: string;
}

export const WHATSAPP_TEMPLATES: Record<TemplateName, WhatsAppTemplateConfig> = {
  new_lead_alert: {
    name: 'new_lead_alert',
    label: 'New lead alert',
    language: 'en',
    category: 'UTILITY',
    recipient: 'owner',
    paramNames: ['lead_name', 'phone', 'course', 'source'],
    body: 'New enquiry received: {{1}} ({{2}}). Course: {{3}}. Source: {{4}}. Please call quickly from LeadDesk.',
  },
  lead_auto_reply: {
    name: 'lead_auto_reply',
    label: 'Student auto-reply',
    language: 'en',
    category: 'UTILITY',
    recipient: 'student',
    paramNames: ['student_name', 'business_name'],
    body: 'Hi {{1}}, thanks for your interest in {{2}}. Our team has received your enquiry and will call you shortly.',
  },
  stale_lead_reminder: {
    name: 'stale_lead_reminder',
    label: 'Uncalled leads reminder',
    language: 'en',
    category: 'UTILITY',
    recipient: 'owner',
    paramNames: ['uncalled_count'],
    body: 'Reminder from LeadDesk: You have {{1}} new enquiries waiting for a call. Open your dashboard to follow up now.',
  },
  weekly_report: {
    name: 'weekly_report',
    label: 'Weekly report',
    language: 'en',
    category: 'UTILITY',
    recipient: 'owner',
    paramNames: ['leads_count', 'calls_count', 'admissions_count'],
    body: 'Weekly LeadDesk summary: {{1}} new leads received, {{2}} leads called, and {{3}} admissions confirmed this week.',
  },
  demo_welcome: {
    name: 'demo_welcome',
    label: 'Demo login details',
    language: 'en',
    category: 'UTILITY',
    recipient: 'owner',
    paramNames: [
      'login_url',
      'email',
      'password',
      'magic_link_url',
      'expires_on',
    ],
    body: 'Your LeadDesk demo is ready! Login URL: {{1}} | Email: {{2}} | Password: {{3}} | One-click link: {{4}} | Valid until {{5}}.',
  },
};

export function getTemplateConfig(name: TemplateName): WhatsAppTemplateConfig {
  return WHATSAPP_TEMPLATES[name];
}

export function getTemplateLabel(name: string): string {
  const config = WHATSAPP_TEMPLATES[name as TemplateName];
  return config ? config.label : name.replace(/_/g, ' ');
}

export function renderTemplateBody(name: TemplateName, params: string[]): string {
  const config = getTemplateConfig(name);
  return config.body.replace(/\{\{(\d+)\}\}/g, (_match, rawIndex) => {
    const index = Number.parseInt(rawIndex, 10) - 1;
    const value = params[index];
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : '-';
  });
}
