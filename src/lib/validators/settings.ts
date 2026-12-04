import { z } from 'zod';
import { indianPhoneSchema, normalizeIndianPhone } from '@/lib/phone';

export const updateBusinessSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Business name must be at least 2 characters.')
    .max(100, 'Business name must be 100 characters or fewer.'),
  owner_whatsapp: indianPhoneSchema,
});

export const createStaffSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(80, 'Full name must be 80 characters or fewer.'),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (!value) {
        return null;
      }
      const normalized = normalizeIndianPhone(value);
      if (!normalized) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Enter a valid 10-digit Indian mobile number or leave it blank.',
        });
        return z.NEVER;
      }
      return normalized;
    }),
});

export const removeStaffSchema = z.object({
  staff_id: z.string().uuid('Invalid staff member ID.'),
});
