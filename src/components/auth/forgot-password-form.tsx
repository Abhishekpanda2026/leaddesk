'use client';

import { useActionState } from 'react';
import {
  requestPasswordResetAction,
  type ForgotPasswordActionState,
} from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const initialState: ForgotPasswordActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {state.error}
        </div>
      ) : null}

      {state.success && state.message ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {state.message}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="forgot_email">Email address</Label>
        <Input
          id="forgot_email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="h-11 text-base"
        />
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-11 w-full text-base font-medium"
      >
        {isPending ? 'Sending reset link...' : 'Send reset link'}
      </Button>
    </form>
  );
}
