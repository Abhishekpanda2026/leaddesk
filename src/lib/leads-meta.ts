import { dict } from '@/lib/i18n';
import type { LeadEvent, LeadStatus } from '@/types/database';

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: dict.leads.statuses.new },
  { value: 'called', label: dict.leads.statuses.called },
  { value: 'demo_booked', label: dict.leads.statuses.demo_booked },
  { value: 'admitted', label: dict.leads.statuses.admitted },
  { value: 'lost', label: dict.leads.statuses.lost },
];

export const LEAD_SOURCES = [
  { value: 'facebook_ad', label: dict.leads.sources.facebook_ad },
  { value: 'instagram_ad', label: dict.leads.sources.instagram_ad },
  { value: 'google_ad', label: dict.leads.sources.google_ad },
  { value: 'landing_page', label: dict.leads.sources.landing_page },
  { value: 'whatsapp', label: dict.leads.sources.whatsapp },
  { value: 'manual', label: dict.leads.sources.manual },
  { value: 'demo', label: dict.leads.sources.demo },
] as const;

export const DATE_PRESETS = [
  { value: 'all', label: dict.leads.allDates },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom dates' },
] as const;

export function getStatusLabel(status: LeadStatus): string {
  return dict.leads.statuses[status] ?? status;
}

export function getStatusBadgeClass(status: LeadStatus): string {
  switch (status) {
    case 'new':
      return 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20';
    case 'called':
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
    case 'demo_booked':
      return 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20';
    case 'admitted':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'lost':
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function getSourceLabel(source: string): string {
  const map = dict.leads.sources as Record<string, string>;
  return map[source] ?? source.replace(/_/g, ' ');
}

export function getEventDescription(event: LeadEvent): string {
  const meta = event.meta ?? {};

  switch (event.type) {
    case 'created': {
      const source =
        typeof meta.source === 'string' ? getSourceLabel(meta.source) : null;
      return source ? `Lead arrived (${source})` : 'Lead created';
    }
    case 'status_changed': {
      const from =
        typeof meta.from === 'string'
          ? getStatusLabel(meta.from as LeadStatus)
          : '';
      const to =
        typeof meta.to === 'string'
          ? getStatusLabel(meta.to as LeadStatus)
          : '';
      if (from && to) {
        return `Status changed from ${from} to ${to}`;
      }
      return 'Status updated';
    }
    case 'called':
      return 'Call button tapped';
    case 'whatsapp_opened':
      return 'WhatsApp opened';
    case 'note': {
      const text = typeof meta.text === 'string' ? meta.text : '';
      return text ? text : 'Note added';
    }
    case 'alert_sent':
      return 'Owner WhatsApp alert sent';
    case 'reply_sent':
      return 'Auto-reply sent to lead';
    case 'reminder_sent':
      return 'Follow-up reminder sent';
    default:
      return event.type;
  }
}
