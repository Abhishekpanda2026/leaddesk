import { NextResponse, type NextRequest } from 'next/server';
import { consumeDemoMagicToken } from '@/lib/demo/magic-token';
import { recordDemoLogin } from '@/lib/demo/tracking';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { getTenantBlockReason } from '@/lib/tenant-status';
import type { Profile, Tenant } from '@/types/database';

function redirectToLogin(request: NextRequest, errorCode: string) {
  const url = new URL('/login', request.url);
  url.searchParams.set('error', errorCode);
  return NextResponse.redirect(url);
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`demo-enter:ip:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    );
  }

  const token = request.nextUrl.searchParams.get('token')?.trim() ?? '';
  if (!token) {
    return redirectToLogin(request, 'demo_link_invalid');
  }

  const consumed = await consumeDemoMagicToken(token);
  if (!consumed) {
    return redirectToLogin(request, 'demo_link_invalid');
  }

  const admin = createAdminClient();
  const [{ data: authUserRes }, { data: profile }] = await Promise.all([
    admin.auth.admin.getUserById(consumed.userId),
    admin
      .from('profiles')
      .select('id, tenant_id, role')
      .eq('id', consumed.userId)
      .maybeSingle<Pick<Profile, 'id' | 'tenant_id' | 'role'>>(),
  ]);

  const email = authUserRes.user?.email;
  if (!email || !profile?.tenant_id) {
    return redirectToLogin(request, 'demo_link_invalid');
  }

  const { data: tenant } = await admin
    .from('tenants')
    .select('status, is_demo, demo_expires_at')
    .eq('id', profile.tenant_id)
    .maybeSingle<Pick<Tenant, 'status' | 'is_demo' | 'demo_expires_at'>>();

  if (getTenantBlockReason(tenant) !== null) {
    return redirectToLogin(request, 'demo_expired');
  }

  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: 'magiclink',
      email,
    });

  const tokenHash = linkData?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    return redirectToLogin(request, 'demo_link_invalid');
  }

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: 'magiclink',
  });

  if (verifyError) {
    return redirectToLogin(request, 'demo_link_invalid');
  }

  await recordDemoLogin(consumed.userId);

  return NextResponse.redirect(new URL('/app/leads', request.url));
}
