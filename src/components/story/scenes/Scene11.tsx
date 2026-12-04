'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { BellRing } from 'lucide-react';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene11() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:41 AM" subtitle="Auto Reminder">
      <div className="flex h-full flex-col justify-between bg-rose-50/50 p-3">
        {/* Uncalled lead with pulsing red tag */}
        <div className="rounded-xl border border-rose-200 bg-white p-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-900">
              {STORY_SAMPLE_DATA.studentSecondName}
            </p>
            <motion.span
              animate={reduced ? undefined : { opacity: [1, 0.45, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="rounded-full bg-rose-600 px-2 py-0.5 text-[9px] font-bold text-white"
            >
              Not called · 20m
            </motion.span>
          </div>
          <p className="mt-0.5 text-[10px] text-zinc-500">
            {STORY_SAMPLE_DATA.courseName} · {STORY_SAMPLE_DATA.maskedPhoneSecond}
          </p>
        </div>

        {/* Owner reminder bubble */}
        <motion.div
          initial={reduced ? false : { y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.6 }}
          className="my-auto rounded-2xl border border-amber-300 bg-white p-3.5 shadow-md"
        >
          <div className="flex items-center gap-2 text-amber-700">
            <BellRing className="size-4 shrink-0" />
            <span className="text-[11px] font-extrabold uppercase">
              Owner Reminder
            </span>
          </div>
          <p className="mt-1.5 text-xs font-bold text-zinc-900">
            Reminder: 3 leads not called yet.
          </p>
          <p className="mt-1 text-[10px] text-zinc-500">
            Sent automatically after 20 minutes
          </p>
        </motion.div>

        <p className="text-center text-[10px] font-semibold text-rose-700">
          Zero enquiries slip through the cracks
        </p>
      </div>
    </PhoneFrame>
  );
}
