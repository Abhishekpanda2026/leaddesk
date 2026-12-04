import { z } from 'zod';
import { indianPhoneSchema } from '@/lib/phone';
import { stripHtml } from '@/lib/sanitize';

export const DEMO_BUSINESS_TYPES = [
  'coaching',
  'clinic',
  'gym',
  'shop',
  'other',
] as const;

export type DemoBusinessType = (typeof DEMO_BUSINESS_TYPES)[number];

export const DEMO_BUSINESS_TYPE_LABELS: Record<DemoBusinessType, string> = {
  coaching: 'Coaching Institute',
  clinic: 'Clinic / Healthcare',
  gym: 'Gym / Fitness Studio',
  shop: 'Local Shop / Showroom',
  other: 'Other Local Business',
};

export const demoRequestSchema = z.object({
  name: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(
      z
        .string()
        .min(2, 'Please enter your name (at least 2 characters).')
        .max(80, 'Name must be 80 characters or fewer.')
    ),
  email: z
    .string()
    .transform((val) => stripHtml(val).toLowerCase())
    .pipe(z.string().email('Enter a valid email address.')),
  whatsapp: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(indianPhoneSchema),
  business_type: z.enum(DEMO_BUSINESS_TYPES).default('coaching'),
  turnstile_token: z.string().optional().default(''),
});
