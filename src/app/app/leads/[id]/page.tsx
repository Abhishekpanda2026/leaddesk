import { Suspense } from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { ArrowLeft, Clock } from 'lucide-react';
import { z } from 'zod';
import { LeadDetailClient } from '@/components/leads/lead-detail-client';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCurrentUserWithTenant } from '@/lib/auth';
import {
  formatIstDateTime,
  formatRelativeTime,
  getServerNowMs,
  isOverdueNewLead,
} from '@/lib/date';
import { dict } from '@/lib/i18n';
import {
  getEventDescription,
  getSourceLabel,
  getStatusBadgeClass,
  getStatusLabel,
} from '@/lib/leads-meta';
import { getLeadWithEvents, getTenantTeamMembers } from '@/lib/leads-query';

async function LeadDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const [current, resolvedParams] = await Promise.all([
    getCurrentUserWithTenant(),
    params,
  ]);

  if (!current || !current.tenant) {
    redirect('/login');
  }

  if (!z.string().uuid().safeParse(resolvedParams.id).success) {
    notFound();
  }

  const [leadData, teamMembers] = await Promise.all([
    getLeadWithEvents(current.tenant.id, resolvedParams.id),
    getTenantTeamMembers(current.tenant.id),
  ]);

  if (!leadData) {
    notFound();
  }

  const { lead, events } = leadData;
  const serverNowMs = getServerNowMs();
  const overdue = isOverdueNewLead(lead.status, lead.created_at, serverNowMs);
  const memberNameMap = new Map(teamMembers.map((m) => [m.id, m.full_name]));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/app/leads"
          className={buttonVariants({
            variant: 'ghost',
            className: 'h-10 -ml-2 px-3 text-muted-foreground',
          })}
        >
          <ArrowLeft className="size-4" />
          <span>{dict.leads.backToLeads}</span>
        </Link>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">{lead.name}</h1>
          <Badge className={getStatusBadgeClass(lead.status)}>
            {getStatusLabel(lead.status)}
          </Badge>
          {overdue ? (
            <Badge className="border-red-500/30 bg-red-600 text-white">
              {dict.leads.notCalledTag}
            </Badge>
          ) : null}
        </div>
        <p className="text-base font-medium text-muted-foreground">
          {lead.phone} · Arrived {formatRelativeTime(lead.created_at, serverNowMs)}
        </p>
      </div>

      <LeadDetailClient
        lead={lead}
        teamMembers={teamMembers}
        tenantName={current.tenant.name}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dict.leads.detailsTitle}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">Course / Interest</p>
            <p className="font-medium">{lead.course_interest || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="font-medium">{lead.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Source</p>
            <p className="font-medium">{getSourceLabel(lead.source)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Campaign</p>
            <p className="font-medium">{lead.campaign || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">First called</p>
            <p className="font-medium">
              {lead.first_called_at
                ? formatIstDateTime(lead.first_called_at)
                : 'Not called yet'}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Created</p>
            <p className="font-medium">{formatIstDateTime(lead.created_at)}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dict.leads.timelineTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {dict.leads.noActivityYet}
            </p>
          ) : (
            <ul className="space-y-3">
              {events.map((event) => {
                const actorName = event.user_id
                  ? memberNameMap.get(event.user_id)
                  : null;
                return (
                  <li
                    key={event.id}
                    className="flex items-start gap-3 border-b pb-3 last:border-b-0 last:pb-0"
                  >
                    <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {getEventDescription(event)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {actorName ? `${actorName} · ` : ''}
                        {formatIstDateTime(event.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-10 w-32 animate-pulse rounded-lg bg-muted" />
          <div className="h-28 animate-pulse rounded-xl bg-muted" />
          <div className="h-56 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <LeadDetailContent params={params} />
    </Suspense>
  );
}
