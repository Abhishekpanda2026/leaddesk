import { Suspense } from 'react';
import { connection } from 'next/server';
import { EmailTestForm } from '@/components/admin/email-test-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getRecentEmailLogs } from '@/lib/admin-query';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { formatIstDateTime } from '@/lib/date';
import {
  DAILY_EMAIL_LIMIT,
  getEmailProviderStatus,
  getTodayEmailsSentCount,
} from '@/lib/email';

async function EmailTestContent() {
  await connection();
  const [current, sentToday, logs] = await Promise.all([
    getCurrentUserWithTenant(),
    getTodayEmailsSentCount(),
    getRecentEmailLogs(15),
  ]);

  const status = getEmailProviderStatus();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant="secondary"
          className={
            status.configured
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
          }
        >
          {status.configured
            ? `Gmail SMTP (${status.user})`
            : 'Console fallback (Gmail not configured)'}
        </Badge>
        <Badge variant="outline">
          Sent today: {sentToday} / {DAILY_EMAIL_LIMIT}
        </Badge>
      </div>

      <EmailTestForm defaultTo={current?.user.email ?? undefined} />

      <Card>
        <CardHeader>
          <CardTitle>Recent email logs ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No email attempts logged yet.
            </p>
          ) : (
            <div className="divide-y text-sm">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {log.to_email} · {log.subject}
                    </p>
                    {log.error ? (
                      <p className="text-xs text-destructive">{log.error}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge
                      variant="secondary"
                      className={
                        log.status === 'sent'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : log.status === 'failed'
                            ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                      }
                    >
                      {log.status}
                    </Badge>
                    <span>{formatIstDateTime(log.created_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminEmailTestPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Email test</h1>
        <p className="text-sm text-muted-foreground">
          Test Gmail SMTP configuration and inspect recent email delivery logs.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-8 w-52 animate-pulse rounded-lg bg-muted" />
            <div className="h-48 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <EmailTestContent />
      </Suspense>
    </div>
  );
}
