'use client';

import { useActionState, useEffect, useRef } from 'react';
import { KeyRound } from 'lucide-react';
import {
  changePasswordAction,
  type ChangePasswordActionState,
} from '@/actions/auth';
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

const initialState: ChangePasswordActionState = {};

export function ChangePasswordForm({ isDemo }: { isDemo: boolean }) {
  const [state, formAction, isPending] = useActionState(
    changePasswordAction,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <KeyRound className="size-4" />
          <span>Change password</span>
        </CardTitle>
        <CardDescription>
          {isDemo
            ? 'Demo accounts use the default demo password. You can change your password once your account is converted to a real or Pro plan.'
            : 'Update your login password anytime to keep your account secure.'}
        </CardDescription>
      </CardHeader>

      {isDemo ? null : (
        <CardContent>
          <form ref={formRef} action={formAction} className="space-y-4">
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
              <Label htmlFor="current_password">Current password</Label>
              <Input
                id="current_password"
                name="current_password"
                type="password"
                autoComplete="current-password"
                required
                className="h-11 text-base"
              />
              {state.fieldErrors?.current_password ? (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.current_password}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new_password">New password</Label>
                <Input
                  id="new_password"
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
                <Label htmlFor="confirm_password">Confirm new password</Label>
                <Input
                  id="confirm_password"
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
            </div>

            <Button
              type="submit"
              disabled={isPending}
              className="h-11 w-full sm:w-auto sm:px-6"
            >
              {isPending ? 'Updating...' : 'Update password'}
            </Button>
          </form>
        </CardContent>
      )}
    </Card>
  );
}
