import 'server-only';

import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import type { DemoMagicToken } from '@/types/database';

const MAGIC_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function getSigningSecret(): string {
  const secret =
    process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error('Missing signing secret for demo magic tokens.');
  }
  return secret;
}

function signPayload(encodedPayload: string): string {
  return createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

interface MagicTokenPayload {
  jti: string;
  uid: string;
  drid: string;
  exp: number;
}

export async function createDemoMagicToken(input: {
  demoRequestId: string;
  userId: string;
}): Promise<string> {
  const jti = randomBytes(16).toString('hex');
  const expMs = Date.now() + MAGIC_TOKEN_TTL_MS;

  const admin = createAdminClient();
  const { error } = await admin.from('demo_magic_tokens').insert({
    jti,
    demo_request_id: input.demoRequestId,
    user_id: input.userId,
    expires_at: new Date(expMs).toISOString(),
  });

  if (error) {
    throw new Error(`Failed to persist demo magic token: ${error.message}`);
  }

  const payload: MagicTokenPayload = {
    jti,
    uid: input.userId,
    drid: input.demoRequestId,
    exp: expMs,
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export async function consumeDemoMagicToken(token: string): Promise<{
  demoRequestId: string;
  userId: string;
} | null> {
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) {
    return null;
  }

  const expectedSig = signPayload(encoded);
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const providedBuf = Buffer.from(providedSig, 'utf8');
  if (
    expectedBuf.length !== providedBuf.length ||
    !timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return null;
  }

  let payload: MagicTokenPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as MagicTokenPayload;
  } catch {
    return null;
  }

  if (
    !payload?.jti ||
    !payload?.uid ||
    !payload?.drid ||
    typeof payload.exp !== 'number' ||
    payload.exp <= Date.now()
  ) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const admin = createAdminClient();
  const { data: updated, error } = await admin
    .from('demo_magic_tokens')
    .update({ used_at: nowIso })
    .eq('jti', payload.jti)
    .is('used_at', null)
    .gt('expires_at', nowIso)
    .select('*')
    .maybeSingle<DemoMagicToken>();

  if (error || !updated) {
    return null;
  }

  return {
    demoRequestId: updated.demo_request_id,
    userId: updated.user_id,
  };
}
