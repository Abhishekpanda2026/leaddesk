import { z } from 'zod';
import { indianPhoneSchema } from '@/lib/phone';

export const leadStatusSchema = z.enum([
  'new',
  'called',
  'demo_booked',
  'admitted',
  'lost',
]);

export const leadSourceSchema = z.enum([
  'facebook_ad',
  'instagram_ad',
  'google_ad',
  'landing_page',
  'whatsapp',
  'manual',
  'demo',
]);

const optionalEmailSchema = z
  .string()
  .trim()
  .transform((val) => (val === '' ? null : val))
  .pipe(z.string().email('Enter a valid email address.').nullable());

function optionalTrimmedString(maxLen: number) {
  return z
    .string()
    .trim()
    .max(maxLen)
    .transform((val) => (val === '' ? null : val));
}

const optionalUuidSchema = z
  .string()
  .trim()
  .transform((val) => (val === '' ? null : val))
  .pipe(z.string().uuid('Invalid selection.').nullable());

export const createLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters.')
    .max(100, 'Name must be 100 characters or fewer.'),
  phone: indianPhoneSchema,
  email: optionalEmailSchema.optional().default(null),
  course_interest: optionalTrimmedString(120).optional().default(null),
  source: leadSourceSchema.default('manual'),
  campaign: optionalTrimmedString(120).optional().default(null),
  assigned_to: optionalUuidSchema.optional().default(null),
  notes: optionalTrimmedString(2000).optional().default(null),
});

export const updateLeadStatusSchema = z.object({
  lead_id: z.string().uuid('Invalid lead ID.'),
  status: leadStatusSchema,
});

export const updateLeadNotesSchema = z.object({
  lead_id: z.string().uuid('Invalid lead ID.'),
  notes: optionalTrimmedString(2000),
});

export const assignLeadSchema = z.object({
  lead_id: z.string().uuid('Invalid lead ID.'),
  assigned_to: z.string().uuid('Invalid staff member ID.').nullable(),
});

export const leadIdSchema = z.object({
  lead_id: z.string().uuid('Invalid lead ID.'),
});

const datePresetSchema = z.enum([
  'all',
  'today',
  '7d',
  '30d',
  'month',
  'custom',
]);

const yyyyMmDdRegex = /^\d{4}-\d{2}-\d{2}$/;

export interface LeadFilters {
  status: string;
  source: string;
  date: 'all' | 'today' | '7d' | '30d' | 'month' | 'custom';
  from: string;
  to: string;
  assigned: string;
  q: string;
  page: number;
}

export function parseLeadFilterParams(
  raw: Record<string, string | string[] | undefined>
): LeadFilters {
  const first = (key: string): string => {
    const val = raw[key];
    return typeof val === 'string' ? val.trim() : '';
  };

  const statusParsed = leadStatusSchema.safeParse(first('status'));
  const sourceParsed = leadSourceSchema.safeParse(first('source'));
  const dateParsed = datePresetSchema.safeParse(first('date'));

  const rawFrom = first('from');
  const rawTo = first('to');
  const from = yyyyMmDdRegex.test(rawFrom) ? rawFrom : '';
  const to = yyyyMmDdRegex.test(rawTo) ? rawTo : '';

  const rawAssigned = first('assigned');
  const assigned =
    rawAssigned === 'unassigned' ||
    z.string().uuid().safeParse(rawAssigned).success
      ? rawAssigned
      : '';

  const rawPage = Number.parseInt(first('page'), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  return {
    status: statusParsed.success ? statusParsed.data : '',
    source: sourceParsed.success ? sourceParsed.data : '',
    date: dateParsed.success ? dateParsed.data : 'all',
    from,
    to,
    assigned,
    q: first('q').slice(0, 80),
    page,
  };
}

export function buildLeadsQueryString(
  next: Partial<LeadFilters>,
  current: LeadFilters
): string {
  const merged: LeadFilters = { ...current, ...next };
  const params = new URLSearchParams();

  if (merged.q) params.set('q', merged.q);
  if (merged.status) params.set('status', merged.status);
  if (merged.source) params.set('source', merged.source);
  if (merged.date && merged.date !== 'all') params.set('date', merged.date);
  if (merged.date === 'custom') {
    if (merged.from) params.set('from', merged.from);
    if (merged.to) params.set('to', merged.to);
  }
  if (merged.assigned) params.set('assigned', merged.assigned);
  if (merged.page > 1) params.set('page', String(merged.page));

  return params.toString();
}
