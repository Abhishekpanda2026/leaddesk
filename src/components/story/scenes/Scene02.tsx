'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene02() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:20 AM" subtitle="Student Phone">
      <div className="relative flex h-full flex-col justify-between bg-zinc-50 p-3">
        {/* Ad banner tap */}
        <motion.div
          initial={reduced ? false : { opacity: 1, scale: 1 }}
          animate={reduced ? undefined : { opacity: 0.25, scale: 0.96 }}
          transition={{ duration: 0.45, delay: 1.0 }}
          className="rounded-xl border border-indigo-200 bg-white p-2.5 shadow-xs"
        >
          <p className="text-[11px] font-bold text-zinc-900">
            {STORY_SAMPLE_DATA.courseName} — {STORY_SAMPLE_DATA.instituteName}
          </p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] text-zinc-500">Admission Open</span>
            <div className="relative">
              <span className="inline-block rounded-md bg-zinc-900 px-2.5 py-1 text-[10px] font-bold text-white">
                Sign up
              </span>
              {/* Ripple + finger tap */}
              {!reduced ? (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0.9 }}
                  animate={{ scale: 2.1, opacity: 0 }}
                  transition={{ duration: 0.6, delay: 0.35 }}
                  className="pointer-events-none absolute inset-0 rounded-full border-2 border-indigo-500"
                />
              ) : null}
            </div>
          </div>
        </motion.div>

        {/* Transitioning clean landing page */}
        <motion.div
          initial={reduced ? false : { y: 36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: reduced ? 0 : 1.05 }}
          className="rounded-2xl border border-emerald-200 bg-white p-3.5 shadow-md"
        >
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-[10px] font-bold text-white">
              SP
            </span>
            <div>
              <p className="text-xs font-bold text-zinc-900">
                {STORY_SAMPLE_DATA.instituteName}
              </p>
              <p className="text-[10px] text-emerald-700">
                Official Enquiry Page
              </p>
            </div>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="h-6 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-[10px] leading-6 text-zinc-400">
              Student Name
            </div>
            <div className="h-6 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-[10px] leading-6 text-zinc-400">
              WhatsApp Number
            </div>
            <div className="h-6 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-[10px] leading-6 text-zinc-400">
              {STORY_SAMPLE_DATA.courseName}
            </div>
          </div>
        </motion.div>

        <p className="text-center text-[10px] font-medium text-emerald-700">
          Opens fast on any mobile network
        </p>
      </div>
    </PhoneFrame>
  );
}
