'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Plus, X } from 'lucide-react';
import {
  createClientAction,
  type CreateClientActionState,
} from '@/actions/admin';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';
import { CLIENT_PLANS } from '@/lib/validators/admin';
import {
  DEMO_BUSINESS_TYPES,
  DEMO_BUSINESS_TYPE_LABELS,
} from '@/lib/validators/demo';

const initialState: CreateClientActionState = {};

export function CreateClientModal() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const [state, formAction, isPending] = useActionState(
    createClientAction,
    initialState
  );

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  function openFreshModal() {
    setCopied(false);
    setFormKey((k) => k + 1);
    setOpen(true);
  }

  async function copyCredentials() {
    if (!state.credentials) return;
    const text = `LeadDesk Login for ${state.credentials.tenantName}\nLogin URL: ${state.credentials.loginUrl}\nEmail: ${state.credentials.email}\nPassword: ${state.credentials.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  }

  const selectClass =
    'h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50';

  return (
    <>
      <Button
        type="button"
        onClick={openFreshModal}
        className="h-11 px-4 text-sm font-semibold"
      >
        <Plus className="size-4" />
        <span>{dict.admin.createClient}</span>
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-client-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-background p-5 shadow-xl sm:max-w-lg sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="create-client-title" className="text-lg font-bold">
                {dict.admin.createClient}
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

            {state.success && state.credentials ? (
              <div key={formKey} className="space-y-4">
                {state.emailSent ? (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-800 dark:text-emerald-300">
                    Client <strong>{state.credentials.tenantName}</strong>{' '}
                    created and welcome email sent. Save these credentials now
                    (shown once):
                  </div>
                ) : (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm text-amber-900 dark:text-amber-300">
                    Account created, but the email could not be sent
                    {state.emailError ? ` (${state.emailError})` : ''}. Here are
                    the details to share manually:
                  </div>
                )}

                <div className="space-y-1.5 rounded-lg border bg-muted/40 p-3.5 text-sm">
                  <p>
                    <span className="text-muted-foreground">Login URL:</span>{' '}
                    <span className="font-mono text-xs">
                      {state.credentials.loginUrl}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Email:</span>{' '}
                    <span className="font-medium">
                      {state.credentials.email}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Password:</span>{' '}
                    <span className="font-mono font-semibold">
                      {state.credentials.password}
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={copyCredentials}
                    className="h-11 flex-1"
                  >
                    {copied ? (
                      <>
                        <Check className="size-4 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" />
                        <span>Copy credentials</span>
                      </>
                    )}
                  </Button>
                  <Link
                    href={`/admin/clients/${state.credentials.tenantId}`}
                    onClick={() => setOpen(false)}
                    className={buttonVariants({ className: 'h-11 flex-1' })}
                  >
                    Open client details
                  </Link>
                </div>
              </div>
            ) : (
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
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="c_business_name">Business name *</Label>
                    <Input
                      id="c_business_name"
                      name="business_name"
                      required
                      placeholder="Sankalp Coaching Classes"
                      className="h-11 text-base"
                    />
                    {state.fieldErrors?.business_name ? (
                      <p className="text-xs text-destructive">
                        {state.fieldErrors.business_name}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="c_owner_name">Owner name *</Label>
                    <Input
                      id="c_owner_name"
                      name="owner_name"
                      required
                      placeholder="Suresh Verma"
                      className="h-11 text-base"
                    />
                    {state.fieldErrors?.owner_name ? (
                      <p className="text-xs text-destructive">
                        {state.fieldErrors.owner_name}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="c_owner_whatsapp">
                      Owner phone / WhatsApp *
                    </Label>
                    <Input
                      id="c_owner_whatsapp"
                      name="owner_whatsapp"
                      type="tel"
                      inputMode="tel"
                      required
                      placeholder="9876543210"
                      className="h-11 text-base"
                    />
                    {state.fieldErrors?.owner_whatsapp ? (
                      <p className="text-xs text-destructive">
                        {state.fieldErrors.owner_whatsapp}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="c_owner_email">Owner email *</Label>
                    <Input
                      id="c_owner_email"
                      name="owner_email"
                      type="email"
                      required
                      placeholder="owner@institute.com"
                      className="h-11 text-base"
                    />
                    {state.fieldErrors?.owner_email ? (
                      <p className="text-xs text-destructive">
                        {state.fieldErrors.owner_email}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="c_business_type">Business type</Label>
                    <select
                      id="c_business_type"
                      name="business_type"
                      defaultValue="coaching"
                      className={selectClass}
                    >
                      {DEMO_BUSINESS_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {DEMO_BUSINESS_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="c_plan">Plan</Label>
                    <select
                      id="c_plan"
                      name="plan"
                      defaultValue="trial"
                      className={selectClass}
                    >
                      {CLIENT_PLANS.map((p) => (
                        <option key={p} value={p}>
                          {p.charAt(0).toUpperCase() + p.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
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
                    {isPending ? 'Creating...' : dict.admin.createClient}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
