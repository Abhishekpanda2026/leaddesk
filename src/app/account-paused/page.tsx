import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { PauseCircle } from 'lucide-react';
import { LogoutButton } from '@/components/layout/logout-button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import {
  getTenantBlockReason,
  type TenantBlockReason,
} from '@/lib/tenant-status';

function getPausedCopy(reason: TenantBlockReason) {
  if (reason === 'demo_expired') {
    return {
      title: dict.accountPaused.demoExpiredTitle,
      body: dict.accountPaused.demoExpiredBody,
    };
  }
  if (reason === 'expired') {
    return {
      title: dict.accountPaused.expiredTitle,
      body: dict.accountPaused.expiredBody,
    };
  }
  return {
    title: dict.accountPaused.suspendedTitle,
    body: dict.accountPaused.suspendedBody,
  };
}

async function AccountPausedContent() {
  await connection();
  const current = await getCurrentUserWithTenant();

  if (!current) {
    redirect('/login');
  }

  if (current.profile.role === 'super_admin') {
    redirect('/admin');
  }

  const blockReason = getTenantBlockReason(current.tenant);
  if (!blockReason) {
    redirect('/app');
  }

  const copy = getPausedCopy(blockReason);

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-2 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
          <PauseCircle className="size-6" />
        </div>
        <CardTitle className="text-xl font-bold">{copy.title}</CardTitle>
        {current.tenant ? (
          <CardDescription>{current.tenant.name}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-5 text-center">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {copy.body}
        </p>
        <p className="rounded-lg bg-muted px-3.5 py-2.5 text-xs text-muted-foreground">
          {dict.accountPaused.supportHint}
        </p>
        <div className="flex justify-center">
          <LogoutButton className="w-full max-w-[200px]" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function AccountPausedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Suspense
        fallback={
          <div className="h-64 w-full max-w-md animate-pulse rounded-xl bg-muted" />
        }
      >
        <AccountPausedContent />
      </Suspense>
    </main>
  );
}
