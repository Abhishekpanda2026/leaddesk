'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { CheckCheck } from 'lucide-react';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene06() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:21 AM" subtitle="Student Phone">
      <div className="flex h-full flex-col justify-between bg-[#e7f4ea] p-3">
        <div className="flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-white">
          <span className="flex size-7 items-center justify-center rounded-full bg-white text-[10px] font-bold text-emerald-800">
            SP
          </span>
          <div>
            <p className="text-xs font-bold">
              {STORY_SAMPLE_DATA.instituteName}
            </p>
            <p className="text-[9px] text-emerald-100">Auto Reply</p>
          </div>
        </div>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 18, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45 }}
          className="my-auto rounded-2xl rounded-tl-sm bg-white p-3.5 shadow-md"
        >
          <p className="text-xs leading-relaxed text-zinc-800">
            Thanks for your interest in{' '}
            <strong>{STORY_SAMPLE_DATA.instituteName}</strong>. Our team will
            call you shortly.
          </p>
          <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-emerald-600">
            <span>10:21 AM</span>
            <CheckCheck className="size-3.5" />
          </div>
        </motion.div>

        <div className="rounded-xl bg-white/80 px-3 py-2 text-center text-[10px] font-semibold text-emerald-800">
          Student feels welcomed immediately ✓
        </div>
      </div>
    </PhoneFrame>
  );
}
