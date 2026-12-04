'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene07() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:21 AM" subtitle="LeadDesk">
      <div className="flex h-full flex-col gap-2.5 bg-zinc-50 p-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-extrabold text-zinc-900">Leads Dashboard</p>
          <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-700">
            Live
          </span>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-white p-1.5 shadow-2xs">
            <p className="text-[9px] text-zinc-500">Today</p>
            <p className="text-sm font-extrabold text-zinc-900">12</p>
          </div>
          <div className="rounded-lg bg-amber-50 p-1.5 shadow-2xs">
            <p className="text-[9px] text-amber-700">New</p>
            <p className="text-sm font-extrabold text-amber-800">4</p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-1.5 shadow-2xs">
            <p className="text-[9px] text-emerald-700">Admitted</p>
            <p className="text-sm font-extrabold text-emerald-800">3</p>
          </div>
        </div>

        {/* Lead rows */}
        <div className="space-y-2">
          <motion.div
            initial={reduced ? false : { y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.45 }}
            className="rounded-xl border border-emerald-300 bg-white p-2.5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-zinc-900">
                {STORY_SAMPLE_DATA.studentName}
              </p>
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-bold text-blue-700">
                New · Just now
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-zinc-500">
              {STORY_SAMPLE_DATA.courseName} · {STORY_SAMPLE_DATA.maskedPhone} ·
              Ad
            </p>
          </motion.div>

          <div className="rounded-xl border border-zinc-200 bg-white p-2.5 opacity-85">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-zinc-900">
                {STORY_SAMPLE_DATA.studentSecondName}
              </p>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">
                Called
              </span>
            </div>
            <p className="mt-0.5 text-[10px] text-zinc-500">
              {STORY_SAMPLE_DATA.courseName} ·{' '}
              {STORY_SAMPLE_DATA.maskedPhoneSecond}
            </p>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
}
