import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft } from 'lucide-react';
import { z } from 'zod';
import { ClientDetailControls } from '@/components/admin/client-detail-controls';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getAdminClientDetail } from '@/lib/admin-query';
import { formatIstDateTime, getServerNowMs } from '@/lib/date';
import { getTemplateLabel } from '@/lib/whatsapp/templates';

function toIstDateInput(iso: string | null): string {
  if (!iso) return '';
  const ist = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function AdminClientDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;

  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const detail = await getAdminClientDetail(id, getServerNowMs());
  if (!detail) {
    notFound();
  }

  const { tenant, owner, leadsTotal, leadsThisMonth, leadsUncalled, messageLogs, auditLogs } =
    detail;

  const appUrl = (process.env.APP_URL || 'http://localhost:3000').replace(
    /\/+$/,
    ''
  );
  const expiresIso = tenant.is_demo
    ? tenant.demo_expires_at
    : tenant.plan_expires_at;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/clients"
          className={buttonVariants({
            variant: 'ghost',
            className: 'h-10 -ml-2 px-3 text-muted-foreground',
          })}
        >
          <ArrowLeft className="size-4" />
          <span>Back to clients</span>
        </Link>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{tenant.name}</h1>
          <Badge variant="secondary" className="capitalize">
            {tenant.plan}
          </Badge>
          <Badge
            className={
              tenant.status === 'active'
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                : 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20'
            }
          >
            {tenant.status}
          </Badge>
          {tenant.is_demo ? <Badge variant="outline">Demo</Badge> : null}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Slug: {tenant.slug} · Created {formatIstDateTime(tenant.created_at)}
        </p>
      </div>

      {/* Lead summary counts */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total leads</p>
            <p className="mt-1 text-2xl font-bold">{leadsTotal}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Leads this month</p>
            <p className="mt-1 text-2xl font-bold">{leadsThisMonth}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Uncalled now</p>
            <p className="mt-1 text-2xl font-bold">{leadsUncalled}</p>
          </CardContent>
        </Card>
      </div>

      <ClientDetailControls
        tenant={tenant}
        ownerEmail={owner?.email ?? null}
        ownerName={owner?.full_name || 'Owner'}
        initialExpiresDate={toIstDateInput(expiresIso)}
        appUrl={appUrl}
      />

      {/* Recent message logs */}
      <Card>
        <CardHeader>
          <CardTitle>Recent message logs ({messageLogs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {messageLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No messages sent for this client yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {messageLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border bg-muted/20 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {getTemplateLabel(log.template)} · {log.to_number}
                    </span>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary">{log.status}</Badge>
                      <span>{log.provider}</span>
                      <span>{formatIstDateTime(log.created_at)}</span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {log.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Client audit log */}
      <Card>
        <CardHeader>
          <CardTitle>Admin audit log ({auditLogs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No admin audit entries for this client yet.
            </p>
          ) : (
            <ul className="divide-y text-sm">
              {auditLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <span className="font-medium">
                    {log.action.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatIstDateTime(log.created_at)}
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

export default function AdminClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-48 animate-pulse rounded-xl bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <AdminClientDetailContent params={params} />
    </Suspense>
  );
}
