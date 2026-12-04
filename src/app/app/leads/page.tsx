import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Download } from 'lucide-react';
import { AddLeadModal } from '@/components/leads/add-lead-modal';
import { LeadFilters } from '@/components/leads/lead-filters';
import { LeadsList } from '@/components/leads/leads-list';
import { DemoStoryHeroCard } from '@/components/story/DemoStoryHeroCard';
import { buttonVariants } from '@/components/ui/button';
import { getCurrentUserWithTenant } from '@/lib/auth';
import { dict } from '@/lib/i18n';
import {
  getLeadsSummary,
  getTenantTeamMembers,
  LEADS_PAGE_SIZE,
  queryFilteredLeads,
} from '@/lib/leads-query';
import { getServerNowMs } from '@/lib/date';
import {
  buildLeadsQueryString,
  parseLeadFilterParams,
} from '@/lib/validators/lead';

type SearchParamsPromise = Promise<
  Record<string, string | string[] | undefined>
>;

async function LeadsDashboardContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  await connection();
  const [current, rawSearchParams] = await Promise.all([
    getCurrentUserWithTenant(),
    searchParams,
  ]);

  if (!current || !current.tenant) {
    redirect('/login');
  }

  const filters = parseLeadFilterParams(rawSearchParams);
  const serverNowMs = getServerNowMs();

  const [summary, { leads, totalCount }, teamMembers] = await Promise.all([
    getLeadsSummary(current.tenant.id, serverNowMs),
    queryFilteredLeads(current.tenant.id, filters, {
      page: filters.page,
      pageSize: LEADS_PAGE_SIZE,
      nowMs: serverNowMs,
    }),
    getTenantTeamMembers(current.tenant.id),
  ]);

  const exportQuery = buildLeadsQueryString({ page: 1 }, filters);
  const exportHref = exportQuery
    ? `/api/leads/export?${exportQuery}`
    : '/api/leads/export';

  return (
    <div className="space-y-4">
      <DemoStoryHeroCard isDemoTenant={current.tenant.is_demo} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {dict.leads.title}
          </h1>
          <p className="text-sm text-muted-foreground">{dict.leads.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={exportHref}
            className={buttonVariants({
              variant: 'outline',
              className: 'h-11 flex-1 px-4 sm:flex-none',
            })}
          >
            <Download className="size-4" />
            <span>{dict.leads.exportCsv}</span>
          </a>

          <AddLeadModal
            teamMembers={teamMembers}
            buttonClassName="h-11 flex-1 px-4 text-sm font-medium sm:flex-none"
          />
        </div>
      </div>

      <LeadFilters
        key={JSON.stringify(filters)}
        filters={filters}
        teamMembers={teamMembers}
      />

      <LeadsList
        leads={leads}
        summary={summary}
        teamMembers={teamMembers}
        tenantName={current.tenant.name}
        serverNowMs={serverNowMs}
        totalCount={totalCount}
        page={filters.page}
        pageSize={LEADS_PAGE_SIZE}
        filters={filters}
      />
    </div>
  );
}

export default function AppLeadsPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 animate-pulse rounded-xl bg-muted" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
            <div className="h-20 animate-pulse rounded-xl bg-muted" />
          </div>
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <LeadsDashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
