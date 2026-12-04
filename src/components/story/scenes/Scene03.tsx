'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

export function Scene03() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:21 AM" subtitle="Enquiry Form">
      <div className="flex h-full flex-col justify-between bg-gradient-to-b from-emerald-50/50 to-white p-3.5">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-600 text-[10px] font-bold text-white">
            SP
          </span>
          <div>
            <p className="text-xs font-bold text-zinc-900">
              {STORY_SAMPLE_DATA.instituteName}
            </p>
            <p className="text-[10px] text-zinc-500">Book Free Demo Class</p>
          </div>
        </div>

        <div className="my-auto space-y-2.5">
          <FieldRow
            label="Name"
            value={STORY_SAMPLE_DATA.studentName}
            delay={0.2}
            reduced={Boolean(reduced)}
          />
          <FieldRow
            label="Phone"
            value={STORY_SAMPLE_DATA.maskedPhone}
            delay={0.9}
            reduced={Boolean(reduced)}
          />
          <FieldRow
            label="Course"
            value={STORY_SAMPLE_DATA.courseName}
            delay={1.6}
            reduced={Boolean(reduced)}
          />
        </div>

        <motion.div
          initial={reduced ? false : { scale: 1 }}
          animate={reduced ? undefined : { scale: [1, 0.94, 1] }}
          transition={{ duration: 0.4, delay: 2.5 }}
          className="rounded-xl bg-emerald-600 py-2.5 text-center text-xs font-bold text-white shadow-sm"
        >
          Submit Enquiry ✓
        </motion.div>
      </div>
    </PhoneFrame>
  );
}

function FieldRow({
  label,
  value,
  delay,
  reduced,
}: {
  label: string;
  value: string;
  delay: number;
  reduced: boolean;
}) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-semibold text-zinc-500">{label}</p>
      <div className="flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-2.5 shadow-2xs">
        <motion.span
          initial={reduced ? false : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: reduced ? 0 : delay }}
          className="text-xs font-semibold text-zinc-900"
        >
          {value}
        </motion.span>
      </div>
    </div>
  );
}
