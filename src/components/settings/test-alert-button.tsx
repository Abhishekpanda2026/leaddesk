'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import {
  sendTestAlertAction,
  type TestAlertResult,
} from '@/actions/notifications';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { dict } from '@/lib/i18n';
import type { WhatsAppProviderName } from '@/lib/whatsapp/types';

interface TestAlertButtonProps {
  ownerWhatsapp: string | null;
  providerMode: WhatsAppProviderName;
}

export function TestAlertButton({
  ownerWhatsapp,
  providerMode,
}: TestAlertButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<TestAlertResult | null>(null);

  function handleSendTest() {
    setResult(null);
    startTransition(async () => {
      const res = await sendTestAlertAction();
      setResult(res);
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{dict.settings.testAlertTitle}</CardTitle>
          <Badge variant="secondary">
            {providerMode === 'cloud'
              ? dict.messages.cloudModeBadge
              : dict.messages.mockModeBadge}
          </Badge>
        </div>
        <CardDescription>{dict.settings.testAlertDesc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {result?.error ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {result.error}
          </div>
        ) : null}

        {result?.success && result.message ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-700 dark:text-emerald-400"
          >
            <span>{result.message}</span>
            <Link
              href="/app/messages"
              className="font-medium underline underline-offset-4"
            >
              Open Messages
            </Link>
          </div>
        ) : null}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Target number:{' '}
            <span className="font-medium text-foreground">
              {ownerWhatsapp || 'Not set'}
            </span>
          </p>

          <Button
            type="button"
            variant="outline"
            disabled={isPending || !ownerWhatsapp}
            onClick={handleSendTest}
            className="h-11 w-full sm:w-auto sm:px-5"
          >
            <Send className="size-4" />
            <span>
              {isPending
                ? dict.settings.sendingTestAlert
                : dict.settings.testAlertButton}
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
