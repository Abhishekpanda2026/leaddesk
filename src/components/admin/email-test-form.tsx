'use client';

import { useActionState } from 'react';
import { Send } from 'lucide-react';
import {
  sendAdminTestEmailAction,
  type SendTestEmailActionState,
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

const initialState: SendTestEmailActionState = {};

export function EmailTestForm({ defaultTo }: { defaultTo?: string }) {
  const [state, formAction, isPending] = useActionState(
    sendAdminTestEmailAction,
    initialState
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send a test email</CardTitle>
        <CardDescription>
          Verify Gmail SMTP delivery using your configured GMAIL_USER and
          GMAIL_APP_PASSWORD.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
            <Label htmlFor="test_email_to">Recipient email address</Label>
            <Input
              id="test_email_to"
              name="to"
              type="email"
              required
              defaultValue={defaultTo ?? ''}
              placeholder="you@gmail.com"
              className="h-11 text-base"
            />
          </div>

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full sm:w-auto sm:px-6"
          >
            <Send className="size-4" />
            <span>{isPending ? 'Sending...' : 'Send test email'}</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
