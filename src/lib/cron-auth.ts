import 'server-only';

import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

export function verifyCronRequest(request: NextRequest): {
  configured: boolean;
  authorized: boolean;
} {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return { configured: false, authorized: false };
  }

  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const headerSecret = request.headers.get('x-cron-secret')?.trim() ?? '';
  const provided = bearerToken || headerSecret;

  if (!provided) {
    return { configured: true, authorized: false };
  }

  const expectedBuf = Buffer.from(secret, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return { configured: true, authorized: false };
  }

  return {
    configured: true,
    authorized: timingSafeEqual(expectedBuf, providedBuf),
  };
}
