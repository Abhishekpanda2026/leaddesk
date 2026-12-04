import { z } from 'zod';
import { getIstDateInputEndIso } from '@/lib/date';
import { indianPhoneSchema } from '@/lib/phone';
import { stripHtml } from '@/lib/sanitize';
import { DEMO_BUSINESS_TYPES } from '@/lib/validators/demo';

export const CLIENT_PLANS = ['trial', 'starter', 'growth', 'pro'] as const;
export const ALL_PLANS = ['trial', 'starter', 'growth', 'pro', 'demo'] as const;
export const TENANT_STATUSES = ['active', 'suspended', 'expired'] as const;

export const createClientSchema = z.object({
  business_name: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(
      z
        .string()
        .min(2, 'Business name must be at least 2 characters.')
        .max(100, 'Business name must be 100 characters or fewer.')
    ),
  owner_name: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(
      z
        .string()
        .min(2, 'Owner name must be at least 2 characters.')
        .max(80, 'Owner name must be 80 characters or fewer.')
    ),
  owner_email: z
    .string()
    .transform((val) => stripHtml(val).toLowerCase())
    .pipe(z.string().email('Enter a valid owner email address.')),
  owner_whatsapp: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(indianPhoneSchema),
  business_type: z.enum(DEMO_BUSINESS_TYPES).default('coaching'),
  plan: z.enum(CLIENT_PLANS).default('trial'),
});

export const updateClientPlanSchema = z.object({
  tenant_id: z.string().uuid('Invalid client ID.'),
  plan: z.enum(ALL_PLANS),
  expires_date: z
    .string()
    .trim()
    .transform((val, ctx) => {
      if (!val) {
        return null;
      }
      const iso = getIstDateInputEndIso(val);
      if (!iso) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Enter a valid expiry date (YYYY-MM-DD).',
        });
        return z.NEVER;
      }
      return iso;
    }),
});

export const updateClientFeaturesSchema = z.object({
  tenant_id: z.string().uuid('Invalid client ID.'),
  lead_alerts: z.boolean(),
  auto_reply: z.boolean(),
  reminders: z.boolean(),
  reports: z.boolean(),
  fee_reminders: z.boolean(),
});

export const toggleTenantStatusSchema = z.object({
  tenant_id: z.string().uuid('Invalid client ID.'),
  status: z.enum(['active', 'suspended']),
});

export const adminTenantIdSchema = z.object({
  tenant_id: z.string().uuid('Invalid client ID.'),
});

export const demoRequestIdSchema = z.object({
  demo_request_id: z.string().uuid('Invalid demo request ID.'),
});

export interface AdminClientFilters {
  q: string;
  status: string;
  plan: string;
  includeDemos: boolean;
}

export function parseAdminClientFilters(
  raw: Record<string, string | string[] | undefined>
): AdminClientFilters {
  const first = (key: string): string => {
    const val = raw[key];
    return typeof val === 'string' ? val.trim() : '';
  };

  const statusParsed = z.enum(TENANT_STATUSES).safeParse(first('status'));
  const planParsed = z.enum(ALL_PLANS).safeParse(first('plan'));
  const includeDemos = first('demos') === '1';

  return {
    q: first('q').slice(0, 80),
    status: statusParsed.success ? statusParsed.data : '',
    plan: planParsed.success ? planParsed.data : '',
    includeDemos,
  };
}
