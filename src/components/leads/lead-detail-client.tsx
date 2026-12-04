'use client';

import { useActionState, useOptimistic, useState, useTransition } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import {
  assignLeadAction,
  logLeadCallAction,
  logLeadWhatsAppAction,
  updateLeadNotesAction,
  updateLeadStatusAction,
  type UpdateNotesActionState,
} from '@/actions/leads';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';
import { getStatusBadgeClass, LEAD_STATUSES } from '@/lib/leads-meta';
import type { TeamMember } from '@/lib/leads-query';
import { getTelHref, getWhatsAppHref } from '@/lib/phone';
import type { Lead, LeadStatus } from '@/types/database';

interface LeadDetailClientProps {
  lead: Lead;
  teamMembers: TeamMember[];
  tenantName: string;
}

const initialNotesState: UpdateNotesActionState = {};

export function LeadDetailClient({
  lead,
  teamMembers,
  tenantName,
}: LeadDetailClientProps) {
  const [, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const [optimisticStatus, setOptimisticStatus] = useOptimistic(lead.status);
  const [optimisticAssigned, setOptimisticAssigned] = useOptimistic(
    lead.assigned_to ?? ''
  );

  const [notesState, notesFormAction, isSavingNotes] = useActionState(
    updateLeadNotesAction,
    initialNotesState
  );

  function handleStatusChange(nextStatus: LeadStatus) {
    setActionError(null);
    startTransition(async () => {
      setOptimisticStatus(nextStatus);
      const res = await updateLeadStatusAction({
        lead_id: lead.id,
        status: nextStatus,
      });
      if (res.error) {
        setActionError(res.error);
      }
    });
  }

  function handleAssignChange(nextAssigned: string) {
    setActionError(null);
    startTransition(async () => {
      setOptimisticAssigned(nextAssigned);
      const res = await assignLeadAction({
        lead_id: lead.id,
        assigned_to: nextAssigned || null,
      });
      if (res.error) {
        setActionError(res.error);
      }
    });
  }

  function handleCallClick() {
    setActionError(null);
    startTransition(async () => {
      if (optimisticStatus === 'new') {
        setOptimisticStatus('called');
      }
      const res = await logLeadCallAction(lead.id);
      if (res.error) {
        setActionError(res.error);
      }
    });
  }

  function handleWhatsAppClick() {
    setActionError(null);
    startTransition(async () => {
      await logLeadWhatsAppAction(lead.id);
    });
  }

  return (
    <div className="space-y-4">
      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <a
          href={getTelHref(lead.phone)}
          onClick={handleCallClick}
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
          onClick={handleWhatsAppClick}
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

      <Card>
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="detail-status">Status</Label>
            <select
              id="detail-status"
              value={optimisticStatus}
              onChange={(e) =>
                handleStatusChange(e.target.value as LeadStatus)
              }
              className={`h-11 w-full rounded-lg border px-3 text-base font-medium outline-none ${getStatusBadgeClass(
                optimisticStatus
              )}`}
            >
              {LEAD_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="detail-assigned">{dict.leads.assignedToLabel}</Label>
            <select
              id="detail-assigned"
              value={optimisticAssigned}
              onChange={(e) => handleAssignChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
            >
              <option value="">{dict.leads.unassigned}</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dict.leads.notesLabel}</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={notesFormAction} className="space-y-3">
            <input type="hidden" name="lead_id" value={lead.id} />

            {notesState.error ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {notesState.error}
              </div>
            ) : null}

            {notesState.success && notesState.message ? (
              <div
                role="status"
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
              >
                {notesState.message}
              </div>
            ) : null}

            <textarea
              name="notes"
              rows={3}
              defaultValue={lead.notes ?? ''}
              placeholder={dict.leads.notesPlaceholder}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
            />

            <Button
              type="submit"
              disabled={isSavingNotes}
              className="h-11 w-full sm:w-auto sm:px-6"
            >
              {isSavingNotes ? dict.leads.savingNotes : dict.leads.saveNotes}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
