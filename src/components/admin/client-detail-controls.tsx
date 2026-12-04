'use client';

import { useActionState, useState, useTransition } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  LogIn,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';
import {
  resetOwnerPasswordAction,
  startImpersonationAction,
  toggleTenantStatusAction,
  updateClientFeaturesAction,
  updateClientPlanAction,
  type UpdatePlanActionState,
} from '@/actions/admin';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ALL_PLANS } from '@/lib/validators/admin';
import type { Tenant, TenantFeatures } from '@/types/database';

interface ClientDetailControlsProps {
  tenant: Tenant;
  ownerEmail: string | null;
  ownerName: string;
  initialExpiresDate: string;
  appUrl: string;
}

const FEATURE_ITEMS: {
  key: keyof TenantFeatures;
  label: string;
  desc: string;
}[] = [
  {
    key: 'lead_alerts',
    label: 'Owner WhatsApp alerts',
    desc: 'Instant WhatsApp alert to owner when a new lead arrives.',
  },
  {
    key: 'auto_reply',
    label: 'Student auto-reply',
    desc: 'Automatic WhatsApp greeting sent to new enquiries.',
  },
  {
    key: 'reminders',
    label: 'Uncalled lead reminders',
    desc: 'Periodic reminder alerts for uncalled leads.',
  },
  {
    key: 'reports',
    label: 'Reports & analytics',
    desc: 'Conversion stats and weekly summary reports.',
  },
  {
    key: 'fee_reminders',
    label: 'Fee reminders',
    desc: 'Optional fee follow-up workflows.',
  },
];

const initialPlanState: UpdatePlanActionState = {};

export function ClientDetailControls({
  tenant,
  ownerEmail,
  ownerName,
  initialExpiresDate,
  appUrl,
}: ClientDetailControlsProps) {
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [features, setFeatures] = useState<TenantFeatures>(tenant.features);
  const [resetCreds, setResetCreds] = useState<{
    email?: string;
    password: string;
    emailSent?: boolean;
    emailError?: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [planState, planFormAction, isSavingPlan] = useActionState(
    updateClientPlanAction,
    initialPlanState
  );

  function handleToggleStatus() {
    setActionError(null);
    const nextStatus = tenant.status === 'suspended' ? 'active' : 'suspended';
    startTransition(async () => {
      const res = await toggleTenantStatusAction({
        tenant_id: tenant.id,
        status: nextStatus,
      });
      if (res.error) setActionError(res.error);
    });
  }

  function handleImpersonate() {
    setActionError(null);
    startTransition(async () => {
      const res = await startImpersonationAction(tenant.id);
      if (res?.error) setActionError(res.error);
    });
  }

  function handleFeatureToggle(key: keyof TenantFeatures) {
    setActionError(null);
    const updated: TenantFeatures = {
      ...features,
      [key]: !features[key],
    };
    setFeatures(updated);

    startTransition(async () => {
      const res = await updateClientFeaturesAction({
        tenant_id: tenant.id,
        ...updated,
      });
      if (res.error) {
        setFeatures(features);
        setActionError(res.error);
      }
    });
  }

  function handleResetPassword() {
    setActionError(null);
    setResetCreds(null);
    startTransition(async () => {
      const res = await resetOwnerPasswordAction(tenant.id);
      if (res.error) {
        setActionError(res.error);
      } else if (res.password) {
        setResetCreds({
          email: res.email,
          password: res.password,
          emailSent: res.emailSent,
          emailError: res.emailError,
        });
      }
    });
  }

  async function copyValue(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const baseUrl = appUrl.replace(/\/+$/, '');
  const formUrl = `${baseUrl}/f/${tenant.intake_key}`;
  const webhookUrl = `${baseUrl}/api/intake/${tenant.intake_key}`;

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {/* Top quick actions */}
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          disabled={isPending}
          onClick={handleImpersonate}
          className="h-11 px-4"
        >
          <LogIn className="size-4" />
          <span>Login as client</span>
        </Button>

        <Button
          type="button"
          variant={tenant.status === 'suspended' ? 'outline' : 'destructive'}
          disabled={isPending}
          onClick={handleToggleStatus}
          className="h-11 px-4"
        >
          {tenant.status === 'suspended' ? (
            <>
              <PlayCircle className="size-4" />
              <span>Reactivate client</span>
            </>
          ) : (
            <>
              <PauseCircle className="size-4" />
              <span>Suspend client</span>
            </>
          )}
        </Button>
      </div>

      {/* Plan & Expiry */}
      <Card>
        <CardHeader>
          <CardTitle>Plan & expiry</CardTitle>
          <CardDescription>
            Update subscription plan and optional expiry date (IST).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={planFormAction} className="space-y-4">
            <input type="hidden" name="tenant_id" value={tenant.id} />

            {planState.error ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                {planState.error}
              </div>
            ) : null}

            {planState.success && planState.message ? (
              <div
                role="status"
                className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
              >
                {planState.message}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="plan_select">Plan</Label>
                <select
                  id="plan_select"
                  name="plan"
                  defaultValue={tenant.plan}
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
                >
                  {ALL_PLANS.map((p) => (
                    <option key={p} value={p}>
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="expires_date">
                  {tenant.is_demo ? 'Demo expiry date' : 'Plan expiry date'}
                </Label>
                <Input
                  id="expires_date"
                  name="expires_date"
                  type="date"
                  defaultValue={initialExpiresDate}
                  className="h-11 text-base"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSavingPlan}
              className="h-11 w-full sm:w-auto sm:px-6"
            >
              {isSavingPlan ? 'Saving...' : 'Save plan'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Feature toggles */}
      <Card>
        <CardHeader>
          <CardTitle>Feature toggles</CardTitle>
          <CardDescription>
            Turn tenant capabilities on or off immediately.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          {FEATURE_ITEMS.map((item) => {
            const enabled = Boolean(features[item.key]);
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  disabled={isPending}
                  onClick={() => handleFeatureToggle(item.key)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    enabled ? 'bg-primary' : 'bg-muted-foreground/30'
                  }`}
                >
                  <span
                    className={`inline-block size-5 transform rounded-full bg-white shadow transition-transform ${
                      enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Owner credentials & password reset */}
      <Card>
        <CardHeader>
          <CardTitle>Owner account</CardTitle>
          <CardDescription>
            {ownerName} · {ownerEmail || 'No email'} ·{' '}
            {tenant.owner_whatsapp || 'No WhatsApp'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {resetCreds ? (
            <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
              <p className="font-semibold">
                {resetCreds.emailSent
                  ? 'Password reset & emailed (shown once):'
                  : 'Password reset, but email could not be sent. Share manually:'}
              </p>
              <p>
                Email:{' '}
                <span className="font-medium">{resetCreds.email ?? ownerEmail}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Password:{' '}
                  <code className="rounded bg-background px-2 py-0.5 font-mono font-semibold">
                    {resetCreds.password}
                  </code>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => copyValue('pw', resetCreds.password)}
                  className="h-8"
                >
                  {copiedKey === 'pw' ? (
                    <Check className="size-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  <span>{copiedKey === 'pw' ? 'Copied!' : 'Copy'}</span>
                </Button>
              </div>
            </div>
          ) : null}

          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={handleResetPassword}
            className="h-11"
          >
            <KeyRound className="size-4" />
            <span>Reset owner password</span>
          </Button>
        </CardContent>
      </Card>

      {/* Intake links */}
      <Card>
        <CardHeader>
          <CardTitle>Intake links</CardTitle>
          <CardDescription>
            Intake key: <code className="font-mono">{tenant.intake_key}</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Hosted form
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                {formUrl}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyValue('form', formUrl)}
                className="h-9"
              >
                {copiedKey === 'form' ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === 'form' ? 'Copied!' : 'Copy'}</span>
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">
              Webhook POST endpoint
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                {webhookUrl}
              </code>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => copyValue('hook', webhookUrl)}
                className="h-9"
              >
                {copiedKey === 'hook' ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                <span>{copiedKey === 'hook' ? 'Copied!' : 'Copy'}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
