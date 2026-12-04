import { z } from 'zod';
import { indianPhoneSchema } from '@/lib/phone';
import { stripHtml } from '@/lib/sanitize';

export const intakeKeySchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{8,128}$/, 'Invalid intake key.');

const cleanText = (maxLen: number) =>
  z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(z.string().max(maxLen));

const optionalCleanText = (maxLen: number) =>
  z
    .string()
    .optional()
    .default('')
    .transform((val) => {
      const cleaned = stripHtml(val);
      return cleaned === '' ? null : cleaned;
    })
    .pipe(z.string().max(maxLen).nullable());

const optionalCleanEmail = z
  .string()
  .optional()
  .default('')
  .transform((val) => {
    const cleaned = stripHtml(val);
    return cleaned === '' ? null : cleaned;
  })
  .pipe(z.string().email('Enter a valid email address.').nullable());

const cleanSource = z
  .string()
  .optional()
  .default('')
  .transform((val) => {
    const cleaned = stripHtml(val).toLowerCase().replace(/\s+/g, '_');
    return cleaned === '' ? 'landing_page' : cleaned.slice(0, 50);
  });

export const intakePayloadSchema = z.object({
  name: cleanText(100).pipe(
    z.string().min(2, 'Please enter your name (at least 2 characters).')
  ),
  phone: z
    .string()
    .transform((val) => stripHtml(val))
    .pipe(indianPhoneSchema),
  email: optionalCleanEmail,
  course_interest: optionalCleanText(120),
  source: cleanSource,
  campaign: optionalCleanText(120),
});
