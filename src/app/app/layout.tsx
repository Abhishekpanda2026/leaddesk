import { Suspense, type ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { AppShell } from '@/components/layout/app-shell';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { getTenantBlockReason } from '@/lib/tenant-status';

async function AppGuard({ children }: { children: ReactNode }) {
  await connection();
  const current = await getCurrentUserWithTenant();

  if (!current) {
    redirect('/login');
  }

  if (current.realProfile.role === 'super_admin' && !current.impersonation) {
    redirect('/admin');
  }

  if (
    !current.tenant ||
    (!current.impersonation && getTenantBlockReason(current.tenant) !== null)
  ) {
    redirect('/account-paused');
  }

  const demoEndsLabel =
    current.tenant.is_demo && current.tenant.demo_expires_at
      ? new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(new Date(current.tenant.demo_expires_at))
      : null;

  return (
    <AppShell
      tenantId={current.tenant.id}
      tenantName={current.tenant.name}
      userName={current.profile.full_name || current.user.email || 'User'}
      role={current.profile.role}
      isDemo={current.tenant.is_demo}
      demoEndsLabel={demoEndsLabel}
      demoStorySeen={Boolean(current.profile.demo_story_seen)}
      impersonatingTenantName={current.impersonation?.tenantName ?? null}
    >
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-4 text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <AppGuard>{children}</AppGuard>
    </Suspense>
  );
}
