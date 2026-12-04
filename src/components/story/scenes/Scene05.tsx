'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneCall, MessageSquare } from 'lucide-react';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene05() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:21 AM" subtitle="Owner Phone">
      <div className="flex h-full flex-col justify-between bg-[#e7f4ea] p-3">
        {/* Generic green chat header */}
        <div className="flex items-center justify-between rounded-xl bg-emerald-700 px-3 py-2 text-white">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold">
              LD
            </span>
            <div>
              <p className="text-xs font-bold">LeadDesk Alerts</p>
              <p className="text-[9px] text-emerald-100">Instant Alert</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[9px] font-semibold">
            0 sec
          </span>
        </div>

        {/* Vibrating chat bubble */}
        <motion.div
          initial={reduced ? false : { scale: 0.9, opacity: 0, x: -12 }}
          animate={
            reduced
              ? { scale: 1, opacity: 1, x: 0 }
              : { scale: 1, opacity: 1, x: [0, -3, 3, -2, 2, 0] }
          }
          transition={{ duration: 0.65 }}
          className="my-auto rounded-2xl rounded-tl-sm bg-white p-3 shadow-md"
        >
          <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
            New Lead Alert
          </p>
          <div className="mt-1.5 space-y-1 text-xs text-zinc-800">
            <p>
              <strong>Name:</strong> {STORY_SAMPLE_DATA.studentName}
            </p>
            <p>
              <strong>Course:</strong> {STORY_SAMPLE_DATA.courseName}
            </p>
            <p>
              <strong>Phone:</strong> {STORY_SAMPLE_DATA.maskedPhone}
            </p>
            <p>
              <strong>Source:</strong> Ad
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-[11px] font-bold text-white">
              <PhoneCall className="size-3.5" />
              <span>Call</span>
            </div>
            <div className="flex items-center justify-center gap-1 rounded-lg border border-emerald-600 py-1.5 text-[11px] font-bold text-emerald-700">
              <MessageSquare className="size-3.5" />
              <span>Reply</span>
            </div>
          </div>
        </motion.div>

        <p className="text-center text-[10px] font-medium text-emerald-900">
          Owner knows the moment a student applies
        </p>
      </div>
    </PhoneFrame>
  );
}
