import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StoryPlayer } from '@/components/story/StoryPlayer';
import { STORY_UI_COPY } from '@/lib/story/content';

export default function PublicDemoStoryPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/60 via-white to-zinc-50 px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {STORY_UI_COPY.publicTitle}
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-zinc-900 sm:text-2xl">
              {STORY_UI_COPY.publicSubtitle}
            </h1>
          </div>
          <Link
            href="/demo"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 sm:text-sm"
          >
            <span>{STORY_UI_COPY.publicBottomCta}</span>
            <ArrowRight className="size-4" />
          </Link>
        </header>

        <StoryPlayer isDemoTenant={false} />

        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-bold text-zinc-900">
              Ready to test this with your own WhatsApp number?
            </p>
            <p className="text-xs text-zinc-600">
              Get an instant 7-day demo workspace with sample NEET/JEE leads.
            </p>
          </div>
          <Link
            href="/demo"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            <span>{STORY_UI_COPY.publicBottomCta}</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
