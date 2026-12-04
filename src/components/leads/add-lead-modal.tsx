'use client';

import { useActionState, useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  createManualLeadAction,
  type CreateLeadActionState,
} from '@/actions/leads';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';
import { LEAD_SOURCES } from '@/lib/leads-meta';
import type { TeamMember } from '@/lib/leads-query';

const initialState: CreateLeadActionState = {};

export function AddLeadModal({
  teamMembers,
  buttonClassName,
}: {
  teamMembers: TeamMember[];
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const [state, formAction, isPending] = useActionState(
    async (prev: CreateLeadActionState, formData: FormData) => {
      const result = await createManualLeadAction(prev, formData);
      if (result.success) {
        setOpen(false);
        setFormKey((k) => k + 1);
      }
      return result;
    },
    initialState
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const selectClass =
    'h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50';

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        className={buttonClassName ?? 'h-11 px-4 text-sm font-medium'}
      >
        <Plus className="size-4" />
        <span>{dict.leads.addLead}</span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-lead-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-background p-5 shadow-xl sm:max-w-lg sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="add-lead-title" className="text-lg font-bold">
                {dict.leads.addLead}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X className="size-5" />
              </Button>
            </div>

            <form key={formKey} action={formAction} className="space-y-4">
              {state.error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
                >
                  {state.error}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="lead_name">Student / Lead name *</Label>
                  <Input
                    id="lead_name"
                    name="name"
                    required
                    placeholder="Rahul Verma"
                    className="h-11 text-base"
                    aria-invalid={Boolean(state.fieldErrors?.name)}
                  />
                  {state.fieldErrors?.name ? (
                    <p className="text-xs text-destructive">
                      {state.fieldErrors.name}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead_phone">Phone / WhatsApp *</Label>
                  <Input
                    id="lead_phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    required
                    placeholder="9876543210"
                    className="h-11 text-base"
                    aria-invalid={Boolean(state.fieldErrors?.phone)}
                  />
                  {state.fieldErrors?.phone ? (
                    <p className="text-xs text-destructive">
                      {state.fieldErrors.phone}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead_course">Course / Interest</Label>
                  <Input
                    id="lead_course"
                    name="course_interest"
                    placeholder="NEET 2027 / Class 12"
                    className="h-11 text-base"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead_source">Source</Label>
                  <select
                    id="lead_source"
                    name="source"
                    defaultValue="manual"
                    className={selectClass}
                  >
                    {LEAD_SOURCES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead_email">Email (optional)</Label>
                  <Input
                    id="lead_email"
                    name="email"
                    type="email"
                    placeholder="student@example.com"
                    className="h-11 text-base"
                    aria-invalid={Boolean(state.fieldErrors?.email)}
                  />
                  {state.fieldErrors?.email ? (
                    <p className="text-xs text-destructive">
                      {state.fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lead_assigned">Assign to</Label>
                  <select
                    id="lead_assigned"
                    name="assigned_to"
                    defaultValue=""
                    className={selectClass}
                  >
                    <option value="">{dict.leads.unassigned}</option>
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead_campaign">Campaign (optional)</Label>
                <Input
                  id="lead_campaign"
                  name="campaign"
                  placeholder="Summer Batch 2027"
                  className="h-11 text-base"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead_notes">{dict.leads.notesLabel}</Label>
                <textarea
                  id="lead_notes"
                  name="notes"
                  rows={2}
                  placeholder={dict.leads.notesPlaceholder}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="h-11 sm:px-5"
                >
                  {dict.common.cancel}
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-11 sm:px-6"
                >
                  {isPending ? dict.leads.addingLead : dict.leads.addLead}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
