import { Suspense, type ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { AdminShell } from '@/components/layout/admin-shell';
import { getCurrentUserWithTenant } from '@/lib/auth';

async function AdminGuard({ children }: { children: ReactNode }) {
  await connection();
  const current = await getCurrentUserWithTenant();

  if (!current) {
    redirect('/login');
  }

  if (current.realProfile.role !== 'super_admin') {
    redirect('/app');
  }

  return (
    <AdminShell
      userName={
        current.realProfile.full_name || current.user.email || 'Super Admin'
      }
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-4 text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
