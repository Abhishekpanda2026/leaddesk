import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  IMPERSONATION_COOKIE_NAME,
  verifyImpersonationCookie,
} from '@/lib/impersonation-cookie';
import { getTenantBlockReason } from '@/lib/tenant-status';
import type { Tenant, UserRole } from '@/types/database';

function redirectWithCookies(
  request: NextRequest,
  pathname: string,
  sourceResponse: NextResponse
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = '';

  const redirectResponse = NextResponse.redirect(url);
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const { pathname } = request.nextUrl;
  if (
    pathname === '/demo' ||
    pathname === '/privacy' ||
    pathname === '/terms' ||
    pathname.startsWith('/demo/') ||
    pathname.startsWith('/api/demo') ||
    pathname.startsWith('/api/cron/') ||
    pathname.startsWith('/api/intake/') ||
    pathname.startsWith('/api/webhooks/') ||
    pathname.startsWith('/f/')
  ) {
    return supabaseResponse;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isRootRoute = pathname === '/';
  const isLoginRoute = pathname === '/login';
  const isPausedRoute = pathname === '/account-paused';
  const isAppRoute = pathname === '/app' || pathname.startsWith('/app/');
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  if (!user) {
    if (isAppRoute || isAdminRoute || isPausedRoute || isRootRoute) {
      return redirectWithCookies(request, '/login', supabaseResponse);
    }
    return supabaseResponse;
  }

  const needsRoleCheck =
    isRootRoute || isLoginRoute || isPausedRoute || isAppRoute || isAdminRoute;

  if (!needsRoleCheck) {
    return supabaseResponse;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, tenant_id')
    .eq('id', user.id)
    .maybeSingle<{ role: UserRole; tenant_id: string | null }>();

  if (!profile) {
    if (isAppRoute || isAdminRoute || isPausedRoute || isRootRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.search = '?error=no_profile';
      const redirectResponse = NextResponse.redirect(loginUrl);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });
      return redirectResponse;
    }
    return supabaseResponse;
  }

  if (profile.role === 'super_admin') {
    const impersonateCookie = request.cookies.get(
      IMPERSONATION_COOKIE_NAME
    )?.value;
    const isImpersonating = Boolean(
      verifyImpersonationCookie(impersonateCookie, user.id)
    );

    if (isImpersonating && isAppRoute) {
      return supabaseResponse;
    }

    if (isRootRoute || isLoginRoute || isAppRoute || isPausedRoute) {
      return redirectWithCookies(request, '/admin', supabaseResponse);
    }
    return supabaseResponse;
  }

  // owner or staff
  if (isAdminRoute) {
    return redirectWithCookies(request, '/app', supabaseResponse);
  }

  let tenant: Pick<Tenant, 'status' | 'is_demo' | 'demo_expires_at'> | null =
    null;

  if (profile.tenant_id) {
    const { data: tenantRow } = await supabase
      .from('tenants')
      .select('status, is_demo, demo_expires_at')
      .eq('id', profile.tenant_id)
      .maybeSingle<Pick<Tenant, 'status' | 'is_demo' | 'demo_expires_at'>>();

    tenant = tenantRow ?? null;
  }

  const blockReason = getTenantBlockReason(tenant);

  if (blockReason) {
    if (!isPausedRoute) {
      return redirectWithCookies(request, '/account-paused', supabaseResponse);
    }
    return supabaseResponse;
  }

  if (isRootRoute || isLoginRoute || isPausedRoute) {
    return redirectWithCookies(request, '/app', supabaseResponse);
  }

  return supabaseResponse;
}
