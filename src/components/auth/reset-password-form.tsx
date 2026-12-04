'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import {
  completePasswordResetAction,
  type ResetPasswordActionState,
} from '@/actions/auth';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const initialState: ResetPasswordActionState = {};

export function ResetPasswordForm({ tokenHash }: { tokenHash: string }) {
  const [state, formAction, isPending] = useActionState(
    completePasswordResetAction,
    initialState
  );

  if (state.success) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {state.message}
        </div>
        <Link
          href="/login"
          className={buttonVariants({
            className: 'h-11 w-full text-base font-medium',
          })}
        >
          Sign in with new password
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token_hash" value={tokenHash} />

      {state.error ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {state.error}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="reset_new_password">New password</Label>
        <Input
          id="reset_new_password"
          name="new_password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="At least 8 characters"
          className="h-11 text-base"
        />
        {state.fieldErrors?.new_password ? (
          <p className="text-xs text-destructive">
            {state.fieldErrors.new_password}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reset_confirm_password">Confirm new password</Label>
        <Input
          id="reset_confirm_password"
          name="confirm_password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="h-11 text-base"
        />
        {state.fieldErrors?.confirm_password ? (
          <p className="text-xs text-destructive">
            {state.fieldErrors.confirm_password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-11 w-full text-base font-medium"
      >
        {isPending ? 'Saving password...' : 'Save new password'}
      </Button>
    </form>
  );
}
