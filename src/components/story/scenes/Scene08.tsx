'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneCall } from 'lucide-react';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene08() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:22 AM" subtitle="Calling">
      <div className="flex h-full flex-col justify-between bg-zinc-50 p-3">
        {/* Lead card */}
        <div className="rounded-xl border border-zinc-200 bg-white p-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-zinc-900">
              {STORY_SAMPLE_DATA.studentName}
            </p>
            <motion.span
              initial={reduced ? false : { opacity: 0.8 }}
              animate={{ opacity: 1 }}
              transition={{ delay: reduced ? 0 : 1.1 }}
              className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"
            >
              Status: Called ✓
            </motion.span>
          </div>
          <p className="text-[10px] text-zinc-500">
            {STORY_SAMPLE_DATA.maskedPhone}
          </p>
          <motion.div
            animate={reduced ? undefined : { scale: [1, 0.94, 1] }}
            transition={{ duration: 0.4, delay: 0.4 }}
            className="mt-2 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-white"
          >
            <PhoneCall className="size-3.5" />
            <span>Call Now</span>
          </motion.div>
        </div>

        {/* Dialer card */}
        <motion.div
          initial={reduced ? false : { y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, delay: reduced ? 0 : 0.65 }}
          className="rounded-2xl bg-zinc-900 p-4 text-center text-white shadow-lg"
        >
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
            <PhoneCall className="size-5" />
          </div>
          <p className="mt-2 text-sm font-bold">
            {STORY_SAMPLE_DATA.studentName}
          </p>
          <p className="text-[11px] text-zinc-400">
            {STORY_SAMPLE_DATA.maskedPhone}
          </p>
          <p className="mt-2 font-mono text-xs font-bold text-emerald-400">
            00:18 · Connected
          </p>
        </motion.div>
      </div>
    </PhoneFrame>
  );
}
