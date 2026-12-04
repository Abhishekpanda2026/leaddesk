'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Compass,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import {
  sendDemoTestLeadAction,
  type SendDemoTestLeadResult,
} from '@/actions/demo';
import { SavingsCalculator } from '@/components/story/SavingsCalculator';
import { STORY_UI_COPY } from '@/lib/story/content';
import { trackStoryEvent } from '@/lib/story/events';

interface Scene14Props {
  isDemoTenant: boolean;
  isLoggedInApp?: boolean;
  onExploreDashboard?: () => void;
}

function buildSalesWhatsAppHref(): string {
  const raw = process.env.NEXT_PUBLIC_SALES_WHATSAPP?.trim() || '';
  const digits = raw.replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(STORY_UI_COPY.ctas.whatsAppPrefill);
  if (!normalized) {
    return `https://wa.me/?text=${text}`;
  }
  return `https://wa.me/${normalized}?text=${text}`;
}

export function Scene14({
  isDemoTenant,
  isLoggedInApp = false,
  onExploreDashboard,
}: Scene14Props) {
  const [isPending, startTransition] = useTransition();
  const [testResult, setTestResult] = useState<SendDemoTestLeadResult | null>(
    null
  );

  function handleSendTestLead() {
    trackStoryEvent({ event: 'cta_test_lead', sceneId: 'scene-14' });
    setTestResult(null);
    startTransition(async () => {
      const res = await sendDemoTestLeadAction();
      setTestResult(res);
    });
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-3 pb-2">
      <SavingsCalculator
        onInteract={() =>
          trackStoryEvent({ event: 'calculator_used', sceneId: 'scene-14' })
        }
      />

      {testResult ? (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs ${
            testResult.error
              ? 'border-rose-300 bg-rose-50 text-rose-800'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900'
          }`}
        >
          {testResult.error ? (
            <p className="font-semibold">{testResult.error}</p>
          ) : (
            <p className="font-semibold">
              Test lead created: {testResult.leadName}.{' '}
              {testResult.providerMode === 'cloud'
                ? `WhatsApp alert sent to ${testResult.ownerWhatsapp}.`
                : 'Mock WhatsApp alert logged — check your Leads & Messages.'}
            </p>
          )}
        </div>
      ) : null}

      <div className="space-y-2">
        {isDemoTenant ? (
          <button
            type="button"
            disabled={isPending}
            onClick={handleSendTestLead}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800 disabled:opacity-60"
          >
            <Sparkles className="size-4" />
            <span>
              {isPending
                ? STORY_UI_COPY.ctas.sendingTestLead
                : STORY_UI_COPY.ctas.sendTestLead}
            </span>
          </button>
        ) : !isLoggedInApp ? (
          <Link
            href="/demo"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-zinc-800"
          >
            <span>{STORY_UI_COPY.ctas.getFreeDemo}</span>
            <ArrowRight className="size-4" />
          </Link>
        ) : null}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {onExploreDashboard ? (
            <button
              type="button"
              onClick={onExploreDashboard}
              className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 text-xs font-bold text-zinc-900 transition hover:bg-zinc-50"
            >
              <Compass className="size-4" />
              <span>{STORY_UI_COPY.ctas.exploreDashboard}</span>
            </button>
          ) : null}

          <a
            href={buildSalesWhatsAppHref()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackStoryEvent({ event: 'cta_whatsapp', sceneId: 'scene-14' })
            }
            className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-600/10 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-600/20 ${
              onExploreDashboard ? '' : 'sm:col-span-2'
            }`}
          >
            <MessageCircle className="size-4" />
            <span>{STORY_UI_COPY.ctas.talkOnWhatsApp}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
