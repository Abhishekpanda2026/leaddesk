import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { AlertTriangle, ArrowRight, History } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getAdminOverviewStats } from '@/lib/admin-query';
import { formatIstDateTime, getServerNowMs } from '@/lib/date';
import {
  DAILY_EMAIL_LIMIT,
  DAILY_EMAIL_WARNING_THRESHOLD,
} from '@/lib/email';
import { dict } from '@/lib/i18n';

async function AdminOverviewContent() {
  await connection();
  const stats = await getAdminOverviewStats(getServerNowMs());

  const cards = [
    {
      label: 'Total clients',
      value: stats.totalClients,
      sub: `${stats.activeClients} active`,
    },
    {
      label: 'Active demos',
      value: stats.activeDemos,
      sub: 'Live 7-day trials',
    },
    {
      label: 'Demos this week',
      value: stats.demosThisWeek,
      sub: 'Last 7 days',
    },
    {
      label: 'Leads processed this month',
      value: stats.leadsThisMonth,
      sub: 'Across client accounts',
    },
  ];

  const nearEmailLimit =
    stats.emailsSentToday >= DAILY_EMAIL_WARNING_THRESHOLD;

  return (
    <div className="space-y-6">
      {nearEmailLimit ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              Email limit nearly reached for today ({stats.emailsSentToday} /{' '}
              {DAILY_EMAIL_LIMIT} sent).
            </span>
          </div>
          <Link
            href="/admin/email-test"
            className="text-xs font-semibold underline underline-offset-4"
          >
            View email logs
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {c.label}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight">
                {c.value}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{dict.admin.clientsTitle}</CardTitle>
            <CardDescription>
              Create accounts, edit plans, toggle features, or log in as a
              client.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/clients"
              className={buttonVariants({ className: 'h-10' })}
            >
              <span>Manage clients</span>
              <ArrowRight className="size-4" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{dict.admin.demoRequestsTitle}</CardTitle>
            <CardDescription>
              Follow up on hot demos on WhatsApp, extend trials, or convert to
              real clients.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/demo-requests"
              className={buttonVariants({
                variant: 'outline',
                className: 'h-10',
              })}
            >
              <span>View demo requests</span>
              <ArrowRight className="size-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <History className="size-4 text-muted-foreground" />
            <CardTitle>Recent admin audit log</CardTitle>
          </div>
          <CardDescription>
            Every super admin action is recorded here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stats.recentAuditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No admin actions recorded yet.
            </p>
          ) : (
            <ul className="divide-y">
              {stats.recentAuditLogs.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <span className="font-medium">
                      {entry.action.replace(/_/g, ' ')}
                    </span>
                    {entry.tenantName ? (
                      <span className="text-muted-foreground">
                        {' '}
                        · {entry.tenantName}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatIstDateTime(entry.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.admin.overviewTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dict.admin.overviewSubtitle}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-muted" />
            </div>
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <AdminOverviewContent />
      </Suspense>
    </div>
  );
}
