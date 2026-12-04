'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene04() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:21 AM" subtitle="Sync">
      <div className="flex h-full flex-col items-center justify-between bg-gradient-to-b from-zinc-50 to-emerald-50/70 p-4">
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
          0 seconds delay
        </span>

        <div className="relative flex w-full flex-col items-center gap-5 py-2">
          {/* Lead card */}
          <motion.div
            initial={reduced ? false : { y: -12, opacity: 0.7 }}
            animate={reduced ? undefined : { y: 12, opacity: 1 }}
            transition={{ duration: 0.9, repeat: Infinity, repeatType: 'reverse' }}
            className="w-full rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm"
          >
            <p className="text-xs font-bold text-zinc-900">
              {STORY_SAMPLE_DATA.studentName}
            </p>
            <p className="text-[10px] text-zinc-500">
              {STORY_SAMPLE_DATA.courseName} · {STORY_SAMPLE_DATA.maskedPhone}
            </p>
          </motion.div>

          {/* Dashed arrow connector */}
          <svg width="24" height="44" viewBox="0 0 24 44" fill="none">
            <path
              d="M12 2V38M12 38L6 32M12 38L18 32"
              stroke="#059669"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {/* LeadDesk Cloud */}
          <motion.div
            initial={reduced ? false : { scale: 0.94 }}
            animate={reduced ? undefined : { scale: [0.96, 1.03, 0.96] }}
            transition={{ duration: 1.8, repeat: Infinity }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 px-4 py-3.5 text-white shadow-md"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path
                d="M7 18H17.5C19.43 18 21 16.43 21 14.5C21 12.7 19.63 11.21 17.87 11.02C17.25 7.6 14.27 5 10.7 5C6.72 5 3.5 8.22 3.5 12.2C3.5 12.53 3.52 12.86 3.57 13.18C2.63 13.8 2 14.87 2 16.1C2 18 3.56 18 7 18Z"
                fill="#10b981"
              />
            </svg>
            <span className="text-sm font-extrabold tracking-tight">
              LeadDesk Cloud
            </span>
          </motion.div>
        </div>

        <p className="text-center text-[10px] font-medium text-zinc-500">
          No CSV downloads · No Excel copy-paste
        </p>
      </div>
    </PhoneFrame>
  );
}
