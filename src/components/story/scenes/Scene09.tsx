'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene09() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:25 AM" subtitle="Follow-up Chat">
      <div className="flex h-full flex-col justify-between bg-[#e7f4ea] p-3">
        <div className="flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-white">
          <span className="flex size-7 items-center justify-center rounded-full bg-indigo-500 text-xs font-bold">
            RS
          </span>
          <div>
            <p className="text-xs font-bold">{STORY_SAMPLE_DATA.studentName}</p>
            <p className="text-[9px] text-emerald-100">Prefilled WhatsApp</p>
          </div>
        </div>

        <div className="my-auto space-y-2.5">
          <motion.div
            initial={reduced ? false : { opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="ml-6 rounded-2xl rounded-tr-sm bg-[#d9fdd3] p-2.5 text-[11px] leading-relaxed text-zinc-900 shadow-xs"
          >
            Hello Rahul, this is{' '}
            <strong>{STORY_SAMPLE_DATA.instituteName}</strong>. Would you like
            to book a free demo class?
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: reduced ? 0 : 1.25 }}
            className="mr-8 rounded-2xl rounded-tl-sm bg-white p-2.5 text-[11px] font-semibold text-zinc-900 shadow-xs"
          >
            Yes, tomorrow 5 pm 👍
          </motion.div>
        </div>

        <div className="rounded-xl bg-white/80 px-3 py-1.5 text-center text-[10px] font-semibold text-emerald-800">
          One tap — no typing needed
        </div>
      </div>
    </PhoneFrame>
  );
}
