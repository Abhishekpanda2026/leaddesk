import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { BarChart3 } from 'lucide-react';
import { LeadsBarChart } from '@/components/reports/leads-bar-chart';
import { ReportsPeriodFilter } from '@/components/reports/reports-period-filter';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { formatIstDateTime, getServerNowMs } from '@/lib/date';
import { dict } from '@/lib/i18n';
import { getSourceLabel } from '@/lib/leads-meta';
import {
  formatResponseMinutes,
  resolveReportPeriod,
} from '@/lib/reports-calc';
import {
  getTenantReportForRange,
  getTenantSavedReports,
} from '@/lib/reports-query';

type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

async function ReportsContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  await connection();
  const [current, rawParams] = await Promise.all([
    getCurrentUserWithTenant(),
    searchParams,
  ]);

  if (!current || !current.tenant) {
    redirect('/login');
  }

  if (current.profile.role !== 'owner') {
    redirect('/app/leads');
  }

  if (current.tenant.features?.reports === false) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{dict.reports.disabledTitle}</CardTitle>
          <CardDescription>{dict.reports.disabledBody}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const nowMs = getServerNowMs();
  const resolved = resolveReportPeriod(
    {
      period:
        typeof rawParams.period === 'string' ? rawParams.period : undefined,
      from: typeof rawParams.from === 'string' ? rawParams.from : undefined,
      to: typeof rawParams.to === 'string' ? rawParams.to : undefined,
    },
    nowMs
  );

  const [metrics, savedReports] = await Promise.all([
    getTenantReportForRange(
      current.tenant.id,
      resolved.startIso,
      resolved.endIso
    ),
    getTenantSavedReports(current.tenant.id),
  ]);

  const kpis = [
    { label: dict.reports.totalLeads, value: String(metrics.totalLeads) },
    { label: dict.reports.callsMade, value: String(metrics.callsMade) },
    { label: dict.reports.demosBooked, value: String(metrics.demosBooked) },
    { label: dict.reports.admissions, value: String(metrics.admissions) },
    {
      label: dict.reports.avgResponseTime,
      value: formatResponseMinutes(metrics.avgFirstCallMinutes),
    },
    {
      label: dict.reports.topSource,
      value: metrics.topSource ? getSourceLabel(metrics.topSource) : '—',
    },
  ];

  return (
    <div className="space-y-5">
      <ReportsPeriodFilter
        key={`${resolved.period}-${resolved.from}-${resolved.to}`}
        period={resolved.period}
        from={resolved.from}
        to={resolved.to}
        activeLabel={resolved.label}
      />

      {/* Metric summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {kpis.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-1 text-2xl font-bold tracking-tight">
                {item.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bar chart of leads per day */}
      <LeadsBarChart days={metrics.byDay} />

      {/* Source breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {dict.reports.sourceBreakdownTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {metrics.bySource.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {dict.reports.noDataInPeriod}
            </p>
          ) : (
            <div className="space-y-3">
              {metrics.bySource.map((src) => (
                <div key={src.source} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{src.label}</span>
                    <span className="text-xs text-muted-foreground">
                      {src.count} ({src.percent}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.max(4, src.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Saved weekly report snapshots */}
      {savedReports.length > 0 ? (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <BarChart3 className="size-4 text-muted-foreground" />
              <CardTitle className="text-base">
                {dict.reports.weeklySnapshotsTitle}
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {savedReports.map((snap) => (
                <div
                  key={snap.id}
                  className="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium">
                      {formatIstDateTime(snap.period_start)} →{' '}
                      {formatIstDateTime(snap.period_end)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Top source:{' '}
                      {snap.top_source
                        ? getSourceLabel(snap.top_source)
                        : '—'}{' '}
                      · Avg first call:{' '}
                      {formatResponseMinutes(snap.avg_first_call_minutes)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary">{snap.total_leads} leads</Badge>
                    <Badge variant="outline">{snap.calls_made} called</Badge>
                    <Badge variant="outline">
                      {snap.admissions} admitted
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export default function AppReportsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {dict.reports.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {dict.reports.subtitle}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-16 animate-pulse rounded-xl bg-muted" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <div className="h-20 animate-pulse rounded-xl bg-muted" />
              <div className="h-20 animate-pulse rounded-xl bg-muted" />
              <div className="h-20 animate-pulse rounded-xl bg-muted" />
            </div>
            <div className="h-56 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
