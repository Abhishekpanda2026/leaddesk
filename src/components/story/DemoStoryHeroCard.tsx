'use client';

import { useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import { DemoStoryModal } from '@/components/story/DemoStoryModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { STORY_SAMPLE_DATA, STORY_UI_COPY } from '@/lib/story/content';

export function DemoStoryHeroCard({
  isDemoTenant = false,
}: {
  isDemoTenant?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Card className="overflow-hidden border-emerald-500/30 bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 shadow-sm dark:from-emerald-950/30 dark:via-background dark:to-amber-950/20">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3.5">
            {/* Preview thumbnail */}
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={STORY_UI_COPY.heroButton}
              className="group relative flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-zinc-800 bg-zinc-900 p-1.5 text-white shadow-md transition hover:scale-[1.03]"
            >
              <span className="text-[8px] font-bold text-emerald-400">
                0 sec
              </span>
              <span className="mt-1 flex size-8 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm group-hover:bg-emerald-400">
                <Play className="ml-0.5 size-4 fill-current" />
              </span>
              <span className="mt-1 truncate text-[7px] text-zinc-300">
                {STORY_SAMPLE_DATA.instituteName}
              </span>
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 rounded-full bg-emerald-600/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="size-3" />
                <span>70-second explainer</span>
              </div>
              <h2 className="text-base font-bold tracking-tight sm:text-lg">
                {STORY_UI_COPY.heroTitle}
              </h2>
              <p className="max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {STORY_UI_COPY.heroSubtitle}
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setOpen(true)}
            className="h-11 shrink-0 gap-2 bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700"
          >
            <Play className="size-4 fill-current" />
            <span>{STORY_UI_COPY.heroButton}</span>
          </Button>
        </CardContent>
      </Card>

      <DemoStoryModal
        open={open}
        onClose={() => setOpen(false)}
        isDemoTenant={isDemoTenant}
      />
    </>
  );
}
