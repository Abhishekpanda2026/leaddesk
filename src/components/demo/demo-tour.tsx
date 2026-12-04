'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ListChecks,
  Phone,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const TOUR_STEPS = [
  {
    title: '1. Instant Lead List',
    icon: Users,
    body: 'Every enquiry from Facebook/Instagram ads, Google, or your website lands here immediately. Leads waiting over 15 minutes get a red "Not called" badge so nothing slips through.',
  },
  {
    title: '2. One-Tap Call & WhatsApp',
    icon: Phone,
    body: 'Tap Call to dial right from your phone, or WhatsApp to open a prefilled greeting. The very first Call automatically moves a New lead to Called.',
  },
  {
    title: '3. Track Every Status',
    icon: ListChecks,
    body: 'Move leads smoothly across New -> Called -> Demo booked -> Admitted -> Lost right from the list without reloading the page.',
  },
  {
    title: '4. Reports & WhatsApp Logs',
    icon: BarChart3,
    body: 'Click "Send a test lead" in the top bar anytime to watch a new enquiry arrive and inspect the instant owner alert & student auto-reply in Messages.',
  },
];

const TOUR_EVENT = 'leaddesk-demo-tour-updated';

function subscribeTourSeen(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(TOUR_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(TOUR_EVENT, callback);
  };
}

interface DemoTourProps {
  tenantId: string;
  forceOpen: boolean;
  onClose: () => void;
}

export function DemoTour({ tenantId, forceOpen, onClose }: DemoTourProps) {
  const storageKey = `leaddesk_tour_seen_${tenantId}`;
  const hasSeen = useSyncExternalStore(
    subscribeTourSeen,
    () => window.localStorage.getItem(storageKey) === '1',
    () => true
  );

  const [stepIndex, setStepIndex] = useState(0);
  const isOpen = forceOpen || !hasSeen;

  if (!isOpen) {
    return null;
  }

  function finishTour() {
    window.localStorage.setItem(storageKey, '1');
    window.dispatchEvent(new Event(TOUR_EVENT));
    setStepIndex(0);
    onClose();
  }

  const current = TOUR_STEPS[stepIndex];
  const Icon = current.icon;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-tour-title"
    >
      <div className="w-full rounded-t-2xl bg-background p-5 shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Quick Tour ({stepIndex + 1} of {TOUR_STEPS.length})
              </p>
              <h2 id="demo-tour-title" className="text-base font-bold">
                {current.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={finishTour}
            aria-label="Close tour"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {current.body}
        </p>

        <div className="mt-4 flex items-center gap-1.5">
          {TOUR_STEPS.map((step, idx) => (
            <span
              key={step.title}
              className={`h-1.5 flex-1 rounded-full ${
                idx <= stepIndex ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={finishTour}
            className="h-10 px-3 text-muted-foreground"
          >
            Skip
          </Button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIndex((i) => i - 1)}
                className="h-10 px-4"
              >
                Back
              </Button>
            ) : null}

            {isLast ? (
              <Button
                type="button"
                size="sm"
                onClick={finishTour}
                className="h-10 px-4"
              >
                <CheckCircle2 className="size-4" />
                <span>Done</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={() => setStepIndex((i) => i + 1)}
                className="h-10 px-4"
              >
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
