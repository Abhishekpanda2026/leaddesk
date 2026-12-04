'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { loginAction, type LoginActionState } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { dict } from '@/lib/i18n';

const initialState: LoginActionState = {};

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState
  );

  const bannerError = state.error || initialError;

  return (
    <form action={formAction} className="space-y-4">
      {bannerError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          {bannerError}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="email">{dict.auth.emailLabel}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder={dict.auth.emailPlaceholder}
          className="h-11 text-base"
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
        {state.fieldErrors?.email ? (
          <p className="text-xs text-destructive">{state.fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">{dict.auth.passwordLabel}</Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder={dict.auth.passwordPlaceholder}
          className="h-11 text-base"
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
        {state.fieldErrors?.password ? (
          <p className="text-xs text-destructive">
            {state.fieldErrors.password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        className="h-11 w-full text-base font-medium"
      >
        {isPending ? dict.auth.signingIn : dict.auth.signInButton}
      </Button>
    </form>
  );
}
