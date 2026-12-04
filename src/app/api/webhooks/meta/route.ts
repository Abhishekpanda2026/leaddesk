import { timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const MAX_WEBHOOK_BYTES = 100 * 1024;

const metaWebhookPayloadSchema = z.object({
  object: z.string().min(1),
  entry: z.array(z.unknown()).optional(),
});

function tokensMatch(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`meta-verify:ip:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  const verifyToken =
    process.env.VERIFY_TOKEN || process.env.META_VERIFY_TOKEN;

  if (!verifyToken) {
    return NextResponse.json(
      { error: 'Webhook verification token not configured.' },
      { status: 503 }
    );
  }

  const params = request.nextUrl.searchParams;
  const mode = params.get('hub.mode');
  const token = params.get('hub.verify_token');
  const challenge = params.get('hub.challenge') ?? '';

  if (mode === 'subscribe' && token && tokensMatch(verifyToken, token)) {
    return new NextResponse(challenge, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  }

  return NextResponse.json({ error: 'Verification failed.' }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`meta-webhook:ip:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredSize = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredSize) && declaredSize > MAX_WEBHOOK_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Payload too large.' },
        { status: 413 }
      );
    }
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid payload.' },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Payload too large.' },
      { status: 413 }
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed JSON.' },
      { status: 400 }
    );
  }

  const parsed = metaWebhookPayloadSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Unexpected Meta webhook payload shape.' },
      { status: 400 }
    );
  }

  console.info('[Meta Webhook] received event', {
    object: parsed.data.object,
    entryCount: parsed.data.entry?.length ?? 0,
    payload: parsed.data,
  });

  // TODO: Verify X-Hub-Signature-256, fetch full lead field_data from the Meta Graph API
  // using leadgen_id + page access token, and forward into LeadDesk tenant intake.

  return NextResponse.json({ ok: true, received: true }, { status: 200 });
}
