'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene01() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:20 AM" subtitle="Student Phone">
      <div className="flex h-full flex-col justify-between bg-zinc-100 p-3">
        {/* Student avatar header */}
        <div className="flex items-center gap-2 rounded-xl bg-white p-2 shadow-xs">
          <div className="flex size-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
            RS
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-900">
              {STORY_SAMPLE_DATA.studentName}
            </p>
            <p className="text-[10px] text-zinc-500">Scrolling social feed</p>
          </div>
        </div>

        {/* Generic Ad Card */}
        <motion.div
          initial={reduced ? false : { y: 42, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="my-auto overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-md"
        >
          <div className="flex items-center justify-between border-b border-zinc-100 px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                SP
              </span>
              <div>
                <p className="text-[11px] font-bold text-zinc-900">
                  {STORY_SAMPLE_DATA.instituteName}
                </p>
                <p className="text-[9px] text-zinc-400">Sponsored · Ad</p>
              </div>
            </div>
            <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-600">
              Ad
            </span>
          </div>

          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 p-3.5 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
              Admission Open
            </p>
            <p className="mt-0.5 text-base font-extrabold leading-tight">
              {STORY_SAMPLE_DATA.courseName}
            </p>
            <p className="mt-1 text-[11px] text-indigo-100">
              {STORY_SAMPLE_DATA.instituteName} · Free Demo Class
            </p>
          </div>

          <div className="flex items-center justify-between px-3 py-2.5">
            <span className="text-[10px] font-medium text-zinc-500">
              Limited seats available
            </span>
            <span className="rounded-lg bg-zinc-900 px-3 py-1.5 text-[11px] font-bold text-white">
              Sign up
            </span>
          </div>
        </motion.div>

        <div className="h-3 rounded-full bg-zinc-200/80" />
      </div>
    </PhoneFrame>
  );
}
