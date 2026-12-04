'use client';

import { useOptimistic, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import {
  logLeadCallAction,
  logLeadWhatsAppAction,
  updateLeadStatusAction,
} from '@/actions/leads';
import { AddLeadModal } from '@/components/leads/add-lead-modal';
import { SummaryCards } from '@/components/leads/summary-cards';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { formatRelativeTime, isOverdueNewLead } from '@/lib/date';
import { dict } from '@/lib/i18n';
import {
  getSourceLabel,
  getStatusBadgeClass,
  LEAD_STATUSES,
} from '@/lib/leads-meta';
import type { LeadsSummary, TeamMember } from '@/lib/leads-query';
import { getTelHref, getWhatsAppHref } from '@/lib/phone';
import {
  buildLeadsQueryString,
  type LeadFilters,
} from '@/lib/validators/lead';
import type { Lead, LeadStatus } from '@/types/database';

interface LeadsListProps {
  leads: Lead[];
  summary: LeadsSummary;
  teamMembers: TeamMember[];
  tenantName: string;
  serverNowMs: number;
  totalCount: number;
  page: number;
  pageSize: number;
  filters: LeadFilters;
}

interface OptimisticState {
  leads: Lead[];
  summary: LeadsSummary;
}

type OptimisticAction = {
  type: 'status';
  leadId: string;
  nextStatus: LeadStatus;
  firstCalledAt?: string;
};

function adjustSummaryForStatusChange(
  summary: LeadsSummary,
  oldStatus: LeadStatus,
  newStatus: LeadStatus
): LeadsSummary {
  if (oldStatus === newStatus) return summary;
  const next = { ...summary };

  if (oldStatus === 'new' && newStatus !== 'new') {
    next.notCalled = Math.max(0, next.notCalled - 1);
  } else if (oldStatus !== 'new' && newStatus === 'new') {
    next.notCalled += 1;
  }

  if (oldStatus === 'demo_booked' && newStatus !== 'demo_booked') {
    next.demoBooked = Math.max(0, next.demoBooked - 1);
  } else if (oldStatus !== 'demo_booked' && newStatus === 'demo_booked') {
    next.demoBooked += 1;
  }

  if (oldStatus !== 'admitted' && newStatus === 'admitted') {
    next.admittedThisMonth += 1;
  } else if (oldStatus === 'admitted' && newStatus !== 'admitted') {
    next.admittedThisMonth = Math.max(0, next.admittedThisMonth - 1);
  }

  return next;
}

export function LeadsList({
  leads,
  summary,
  teamMembers,
  tenantName,
  serverNowMs,
  totalCount,
  page,
  pageSize,
  filters,
}: LeadsListProps) {
  const [, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const [optimistic, applyOptimistic] = useOptimistic<
    OptimisticState,
    OptimisticAction
  >({ leads, summary }, (state, action) => {
    if (action.type !== 'status') return state;

    const target = state.leads.find((l) => l.id === action.leadId);
    if (!target) return state;

    const nextLeads = state.leads.map((l) =>
      l.id === action.leadId
        ? {
            ...l,
            status: action.nextStatus,
            first_called_at:
              action.firstCalledAt ??
              (action.nextStatus === 'called' && !l.first_called_at
                ? new Date().toISOString()
                : l.first_called_at),
          }
        : l
    );

    return {
      leads: nextLeads,
      summary: adjustSummaryForStatusChange(
        state.summary,
        target.status,
        action.nextStatus
      ),
    };
  });

  const memberNameMap = new Map(teamMembers.map((m) => [m.id, m.full_name]));

  function handleStatusChange(lead: Lead, nextStatus: LeadStatus) {
    setActionError(null);
    startTransition(async () => {
      applyOptimistic({
        type: 'status',
        leadId: lead.id,
        nextStatus,
      });
      const res = await updateLeadStatusAction({
        lead_id: lead.id,
        status: nextStatus,
      });
      if (res.error) {
        setActionError(res.error);
      }
    });
  }

  function handleCallClick(lead: Lead) {
    setActionError(null);
    startTransition(async () => {
      if (lead.status === 'new') {
        applyOptimistic({
          type: 'status',
          leadId: lead.id,
          nextStatus: 'called',
          firstCalledAt: lead.first_called_at ?? new Date().toISOString(),
        });
      }
      const res = await logLeadCallAction(lead.id);
      if (res.error) {
        setActionError(res.error);
      }
    });
  }

  function handleWhatsAppClick(lead: Lead) {
    setActionError(null);
    startTransition(async () => {
      await logLeadWhatsAppAction(lead.id);
    });
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalCount, page * pageSize);

  const prevHref =
    page > 1
      ? `/app/leads?${buildLeadsQueryString({ page: page - 1 }, filters)}`
      : null;
  const nextHref =
    page < totalPages
      ? `/app/leads?${buildLeadsQueryString({ page: page + 1 }, filters)}`
      : null;

  return (
    <div className="space-y-4">
      <SummaryCards summary={optimistic.summary} />

      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {optimistic.summary.totalTenantLeads === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center space-y-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="size-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-semibold">{dict.leads.emptyTitle}</h2>
              <p className="max-w-md text-sm text-muted-foreground">
                {dict.leads.emptyDesc}
              </p>
            </div>
            <p className="max-w-md rounded-lg bg-muted px-3.5 py-2 text-xs text-muted-foreground">
              {dict.leads.emptyHint}
            </p>
            <div className="pt-1">
              <AddLeadModal teamMembers={teamMembers} />
            </div>
          </CardContent>
        </Card>
      ) : optimistic.leads.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center space-y-3 py-10 text-center">
            <p className="text-base font-semibold">
              {dict.leads.filteredEmptyTitle}
            </p>
            <p className="text-sm text-muted-foreground">
              {dict.leads.filteredEmptyDesc}
            </p>
            <Link
              href="/app/leads"
              className={buttonVariants({ variant: 'outline' })}
            >
              {dict.leads.clearFilters}
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="space-y-3 md:hidden">
            {optimistic.leads.map((lead) => {
              const overdue = isOverdueNewLead(
                lead.status,
                lead.created_at,
                serverNowMs
              );
              const assignedName = lead.assigned_to
                ? memberNameMap.get(lead.assigned_to)
                : null;

              return (
                <Card key={lead.id} className="overflow-hidden">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/app/leads/${lead.id}`}
                          className="block truncate text-base font-semibold hover:underline"
                        >
                          {lead.name}
                        </Link>
                        <p className="text-sm text-muted-foreground">
                          {lead.phone}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatRelativeTime(lead.created_at, serverNowMs)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {overdue ? (
                        <Badge className="border-red-500/30 bg-red-600 text-white">
                          {dict.leads.notCalledTag}
                        </Badge>
                      ) : null}
                      <Badge variant="secondary">
                        {getSourceLabel(lead.source)}
                      </Badge>
                      {lead.course_interest ? (
                        <Badge variant="outline">{lead.course_interest}</Badge>
                      ) : null}
                      {assignedName ? (
                        <Badge variant="outline">{assignedName}</Badge>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Status for ${lead.name}`}
                        value={lead.status}
                        onChange={(e) =>
                          handleStatusChange(lead, e.target.value as LeadStatus)
                        }
                        className={`h-10 flex-1 rounded-lg border px-2.5 text-sm font-medium outline-none ${getStatusBadgeClass(
                          lead.status
                        )}`}
                      >
                        {LEAD_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>

                      <Link
                        href={`/app/leads/${lead.id}`}
                        className={buttonVariants({
                          variant: 'outline',
                          className: 'h-10 px-3',
                        })}
                      >
                        {dict.leads.viewDetails}
                      </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                      <a
                        href={getTelHref(lead.phone)}
                        onClick={() => handleCallClick(lead)}
                        className={buttonVariants({
                          className: 'h-12 w-full text-base font-semibold',
                        })}
                      >
                        <Phone className="size-4" />
                        <span>{dict.leads.call}</span>
                      </a>

                      <a
                        href={getWhatsAppHref(
                          lead.phone,
                          lead.name,
                          tenantName,
                          lead.course_interest
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleWhatsAppClick(lead)}
                        className={buttonVariants({
                          variant: 'outline',
                          className:
                            'h-12 w-full border-emerald-600/40 bg-emerald-600/10 text-base font-semibold text-emerald-700 hover:bg-emerald-600/20 dark:text-emerald-300',
                        })}
                      >
                        <MessageCircle className="size-4" />
                        <span>{dict.leads.whatsapp}</span>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border bg-background md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Course & Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Arrived</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {optimistic.leads.map((lead) => {
                  const overdue = isOverdueNewLead(
                    lead.status,
                    lead.created_at,
                    serverNowMs
                  );
                  const assignedName = lead.assigned_to
                    ? memberNameMap.get(lead.assigned_to)
                    : null;

                  return (
                    <tr key={lead.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/app/leads/${lead.id}`}
                            className="font-semibold hover:underline"
                          >
                            {lead.name}
                          </Link>
                          {overdue ? (
                            <Badge className="border-red-500/30 bg-red-600 text-white">
                              {dict.leads.notCalledTag}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {lead.phone}
                        </p>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <p className="text-sm">
                          {lead.course_interest || '—'}
                        </p>
                        <Badge variant="secondary" className="mt-1">
                          {getSourceLabel(lead.source)}
                        </Badge>
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <select
                          aria-label={`Status for ${lead.name}`}
                          value={lead.status}
                          onChange={(e) =>
                            handleStatusChange(
                              lead,
                              e.target.value as LeadStatus
                            )
                          }
                          className={`h-9 rounded-lg border px-2.5 text-xs font-medium outline-none ${getStatusBadgeClass(
                            lead.status
                          )}`}
                        >
                          {LEAD_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                        {formatRelativeTime(lead.created_at, serverNowMs)}
                      </td>

                      <td className="px-4 py-3 align-middle text-xs text-muted-foreground">
                        {assignedName ?? dict.leads.unassigned}
                      </td>

                      <td className="px-4 py-3 align-middle">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={getTelHref(lead.phone)}
                            onClick={() => handleCallClick(lead)}
                            className={buttonVariants({
                              size: 'sm',
                              className: 'h-9 px-3',
                            })}
                          >
                            <Phone className="size-3.5" />
                            <span>{dict.leads.call}</span>
                          </a>

                          <a
                            href={getWhatsAppHref(
                              lead.phone,
                              lead.name,
                              tenantName,
                              lead.course_interest
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => handleWhatsAppClick(lead)}
                            className={buttonVariants({
                              variant: 'outline',
                              size: 'sm',
                              className:
                                'h-9 border-emerald-600/40 bg-emerald-600/10 px-3 text-emerald-700 hover:bg-emerald-600/20 dark:text-emerald-300',
                            })}
                          >
                            <MessageCircle className="size-3.5" />
                            <span>{dict.leads.whatsapp}</span>
                          </a>

                          <Link
                            href={`/app/leads/${lead.id}`}
                            className={buttonVariants({
                              variant: 'ghost',
                              size: 'sm',
                              className: 'h-9 px-2.5',
                            })}
                          >
                            {dict.leads.viewDetails}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 pt-1 text-sm text-muted-foreground sm:flex-row">
            <p>
              Showing {startItem}–{endItem} of {totalCount}
            </p>
            <div className="flex items-center gap-2">
              {prevHref ? (
                <Link
                  href={prevHref}
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'h-10 px-3',
                  })}
                >
                  <ChevronLeft className="size-4" />
                  <span>Previous</span>
                </Link>
              ) : null}

              {nextHref ? (
                <Link
                  href={nextHref}
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'h-10 px-3',
                  })}
                >
                  <span>Next</span>
                  <ChevronRight className="size-4" />
                </Link>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
