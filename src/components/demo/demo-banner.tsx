'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { HelpCircle, PlayCircle, Sparkles, X } from 'lucide-react';
import {
  sendDemoTestLeadAction,
  type SendDemoTestLeadResult,
} from '@/actions/demo';
import { Button } from '@/components/ui/button';
import { dict } from '@/lib/i18n';

interface DemoBannerProps {
  demoEndsLabel: string;
  onStartTour: () => void;
  onReplayStory?: () => void;
}

export function DemoBanner({
  demoEndsLabel,
  onStartTour,
  onReplayStory,
}: DemoBannerProps) {
  const [isPending, startTransition] = useTransition();
  const [toast, setToast] = useState<SendDemoTestLeadResult | null>(null);

  function handleSendTestLead() {
    setToast(null);
    startTransition(async () => {
      const res = await sendDemoTestLeadAction();
      setToast(res);
    });
  }

  return (
    <>
      <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-amber-950 dark:text-amber-200 sm:text-sm">
            {dict.demo.bannerPrefix} {dict.demo.bannerEndsOn}{' '}
            <span className="font-semibold">{demoEndsLabel}</span>.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {onReplayStory ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onReplayStory}
                className="h-9 bg-background px-3 text-xs font-medium"
              >
                <PlayCircle className="size-3.5" />
                <span>Replay story</span>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onStartTour}
              className="h-9 bg-background px-3 text-xs font-medium"
            >
              <HelpCircle className="size-3.5" />
              <span>{dict.demo.startTour}</span>
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={handleSendTestLead}
              className="h-9 px-3 text-xs font-semibold"
            >
              <Sparkles className="size-3.5" />
              <span>
                {isPending ? dict.demo.sendingTestLead : dict.demo.sendTestLead}
              </span>
            </Button>
          </div>
        </div>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed right-4 bottom-20 left-4 z-50 mx-auto max-w-md rounded-xl border bg-background p-4 shadow-lg md:bottom-6 md:left-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 text-sm">
              {toast.error ? (
                <p className="font-medium text-destructive">{toast.error}</p>
              ) : (
                <>
                  <p className="font-semibold text-foreground">
                    New test lead added: {toast.leadName}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {toast.providerMode === 'cloud'
                      ? `WhatsApp alert sent to ${toast.ownerWhatsapp} and auto-reply sent to the student.`
                      : `Mock WhatsApp alert logged for ${toast.ownerWhatsapp ?? 'your number'} and student auto-reply logged.`}
                  </p>
                  <div className="flex items-center gap-3 pt-1 text-xs font-medium">
                    <Link
                      href="/app/leads"
                      onClick={() => setToast(null)}
                      className="text-primary underline underline-offset-4"
                    >
                      View in Leads
                    </Link>
                    <Link
                      href="/app/messages"
                      onClick={() => setToast(null)}
                      className="text-primary underline underline-offset-4"
                    >
                      View in Messages
                    </Link>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
