import 'server-only';

import { headers } from 'next/headers';

function normalizeOrigin(raw?: string | null): string | null {
  const cleaned = raw?.trim().replace(/\/+$/, '');
  if (!cleaned) {
    return null;
  }

  const withScheme = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned}`;

  try {
    const parsed = new URL(withScheme);
    if (!parsed.origin || parsed.origin === 'null') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function isLocalhostUrl(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname.toLowerCase();
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname.endsWith('.local')
    );
  } catch {
    return false;
  }
}

async function getRequestOriginFromHeaders(): Promise<string | null> {
  try {
    const headerList = await headers();
    const rawHost =
      headerList.get('x-forwarded-host') || headerList.get('host') || '';
    const host = rawHost.split(',')[0]?.trim();
    if (!host) {
      return null;
    }

    const rawProto = headerList.get('x-forwarded-proto') || '';
    const protoCandidate = rawProto.split(',')[0]?.trim().toLowerCase();
    const proto =
      protoCandidate === 'http' || protoCandidate === 'https'
        ? protoCandidate
        : host.includes('localhost') || host.startsWith('127.0.0.1')
          ? 'http'
          : 'https';

    return normalizeOrigin(`${proto}://${host}`);
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical public origin for links in emails and UI helpers.
 * In production/Vercel, avoids accidentally emitting localhost URLs when APP_URL is misconfigured.
 */
export async function resolveAppUrl(
  explicitOrigin?: string | null
): Promise<string> {
  const isProductionEnv =
    process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';

  const envAppUrl = normalizeOrigin(process.env.APP_URL);
  if (envAppUrl && (!isProductionEnv || !isLocalhostUrl(envAppUrl))) {
    return envAppUrl;
  }

  const requestOrigin =
    normalizeOrigin(explicitOrigin) || (await getRequestOriginFromHeaders());
  if (requestOrigin && (!isProductionEnv || !isLocalhostUrl(requestOrigin))) {
    return requestOrigin;
  }

  const vercelProdUrl = normalizeOrigin(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  );
  if (vercelProdUrl) {
    return vercelProdUrl;
  }

  const vercelUrl = normalizeOrigin(process.env.VERCEL_URL);
  if (vercelUrl) {
    return vercelUrl;
  }

  if (envAppUrl) {
    return envAppUrl;
  }

  if (requestOrigin) {
    return requestOrigin;
  }

  return 'http://localhost:3000';
}
