import { z } from 'zod';

const INDIAN_MOBILE_REGEX = /^(?:\+91|91|0)?([6-9]\d{9})$/;

/**
 * Normalizes an Indian mobile number (10 digits starting with 6-9, with optional
 * 0, 91, or +91 prefix and common separators) to +91XXXXXXXXXX.
 * Returns null if invalid.
 */
export function normalizeIndianPhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, '');
  const match = INDIAN_MOBILE_REGEX.exec(cleaned);
  if (!match) {
    return null;
  }
  return `+91${match[1]}`;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const normalized = normalizeIndianPhone(value);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'Enter a valid 10-digit Indian mobile number (e.g. 9876543210 or +919876543210)',
      });
      return z.NEVER;
    }
    return normalized;
  });

export function getTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function getWhatsAppHref(
  phone: string,
  leadName: string,
  tenantName: string,
  courseInterest?: string | null
): string {
  const digits = phone.replace(/\D/g, '');
  const normalizedDigits = digits.length === 10 ? `91${digits}` : digits;
  const coursePart = courseInterest
    ? ` regarding ${courseInterest.trim()}`
    : '';
  const greeting = `Hi ${leadName.trim()}, thank you for contacting ${tenantName.trim()}${coursePart}. How can we help you today?`;
  return `https://wa.me/${normalizedDigits}?text=${encodeURIComponent(greeting)}`;
}
