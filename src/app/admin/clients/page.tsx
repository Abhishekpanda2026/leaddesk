import { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { Building2 } from 'lucide-react';
import { ClientsFilters } from '@/components/admin/clients-filters';
import { CreateClientModal } from '@/components/admin/create-client-modal';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getAdminClientsList } from '@/lib/admin-query';
import {
  formatIstDateTime,
  formatRelativeTime,
  getServerNowMs,
} from '@/lib/date';
import { dict } from '@/lib/i18n';
import { parseAdminClientFilters } from '@/lib/validators/admin';

type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

function getTenantStatusBadgeClass(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    case 'suspended':
      return 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/20';
    case 'expired':
    default:
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
  }
}

async function AdminClientsContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  await connection();
  const rawParams = await searchParams;
  const filters = parseAdminClientFilters(rawParams);
  const nowMs = getServerNowMs();
  const rows = await getAdminClientsList(filters, nowMs);

  return (
    <div className="space-y-4">
      <ClientsFilters key={JSON.stringify(filters)} filters={filters} />

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center space-y-2 py-12 text-center">
            <Building2 className="size-8 text-muted-foreground" />
            <p className="text-base font-semibold">No clients found</p>
            <p className="text-sm text-muted-foreground">
              Create your first client or adjust filters above.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile cards */}
          <div className="space-y-3 md:hidden">
            {rows.map((row) => (
              <Card key={row.tenant.id}>
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/clients/${row.tenant.id}`}
                        className="block truncate text-base font-semibold hover:underline"
                      >
                        {row.tenant.name}
                      </Link>
                      <p className="truncate text-xs text-muted-foreground">
                        {row.ownerEmail || 'No owner email'}
                      </p>
                    </div>
                    <Badge className={getTenantStatusBadgeClass(row.tenant.status)}>
                      {row.tenant.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge variant="secondary">{row.tenant.plan}</Badge>
                    {row.tenant.is_demo ? (
                      <Badge variant="outline">Demo</Badge>
                    ) : null}
                    <span className="text-muted-foreground">
                      {row.leadsThisMonth} leads this month
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Active{' '}
                      {row.lastActivityAt
                        ? formatRelativeTime(row.lastActivityAt, nowMs)
                        : '—'}
                    </span>
                    <span>
                      {row.expiryIso
                        ? `Exp ${formatIstDateTime(row.expiryIso)}`
                        : 'No expiry'}
                    </span>
                  </div>

                  <Link
                    href={`/admin/clients/${row.tenant.id}`}
                    className={buttonVariants({
                      variant: 'outline',
                      className: 'h-10 w-full',
                    })}
                  >
                    Manage client
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-background md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Business</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Owner email</th>
                  <th className="px-4 py-3">Leads (month)</th>
                  <th className="px-4 py-3">Last activity</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row) => (
                  <tr key={row.tenant.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 align-middle">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/clients/${row.tenant.id}`}
                          className="font-semibold hover:underline"
                        >
                          {row.tenant.name}
                        </Link>
                        {row.tenant.is_demo ? (
                          <Badge variant="outline">Demo</Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {row.tenant.business_type}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-middle capitalize">
                      <Badge variant="secondary">{row.tenant.plan}</Badge>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <Badge
                        className={getTenantStatusBadgeClass(row.tenant.status)}
                      >
                        {row.tenant.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 align-middle text-muted-foreground">
                      {row.ownerEmail || '—'}
                    </td>
                    <td className="px-4 py-3 align-middle font-medium">
                      {row.leadsThisMonth}
                    </td>
                    <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                      {row.lastActivityAt
                        ? formatRelativeTime(row.lastActivityAt, nowMs)
                        : '—'}
                    </td>
                    <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                      {row.expiryIso ? formatIstDateTime(row.expiryIso) : '—'}
                    </td>
                    <td className="px-4 py-3 align-middle text-right">
                      <Link
                        href={`/admin/clients/${row.tenant.id}`}
                        className={buttonVariants({
                          variant: 'outline',
                          size: 'sm',
                          className: 'h-9 px-3',
                        })}
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminClientsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.admin.clientsTitle}
          </h1>
          <p className="text-sm text-muted-foreground">
            {dict.admin.clientsSubtitle}
          </p>
        </div>

        <CreateClientModal />
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-24 animate-pulse rounded-xl bg-muted" />
            <div className="h-64 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <AdminClientsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
