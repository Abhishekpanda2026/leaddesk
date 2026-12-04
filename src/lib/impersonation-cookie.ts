import { createHmac, timingSafeEqual } from 'node:crypto';

export const IMPERSONATION_COOKIE_NAME = 'leaddesk_impersonate';
export const IMPERSONATION_TTL_MS = 30 * 60 * 1000;

export interface ImpersonationClaims {
  superAdminId: string;
  tenantId: string;
  ownerId: string;
  exp: number;
}

function getImpersonationSecret(): string {
  const secret =
    process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error('Missing signing secret for impersonation.');
  }
  return secret;
}

function signEncoded(encoded: string): string {
  return createHmac('sha256', getImpersonationSecret())
    .update(encoded)
    .digest('base64url');
}

export function signImpersonationCookie(input: {
  superAdminId: string;
  tenantId: string;
  ownerId: string;
  nowMs?: number;
}): string {
  const claims: ImpersonationClaims = {
    superAdminId: input.superAdminId,
    tenantId: input.tenantId,
    ownerId: input.ownerId,
    exp: (input.nowMs ?? Date.now()) + IMPERSONATION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(claims), 'utf8').toString(
    'base64url'
  );
  return `${encoded}.${signEncoded(encoded)}`;
}

export function verifyImpersonationCookie(
  rawValue: string | undefined,
  expectedSuperAdminId: string,
  nowMs: number = Date.now()
): ImpersonationClaims | null {
  if (!rawValue) {
    return null;
  }

  const parts = rawValue.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return null;
  }

  let expectedSig: string;
  try {
    expectedSig = signEncoded(encoded);
  } catch {
    return null;
  }

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(providedSig, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return null;
  }

  let claims: ImpersonationClaims;
  try {
    claims = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as ImpersonationClaims;
  } catch {
    return null;
  }

  if (
    !claims?.superAdminId ||
    !claims?.tenantId ||
    !claims?.ownerId ||
    claims.superAdminId !== expectedSuperAdminId ||
    typeof claims.exp !== 'number' ||
    claims.exp <= nowMs
  ) {
    return null;
  }

  return claims;
}
