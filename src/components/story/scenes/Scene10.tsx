'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_SAMPLE_DATA } from '@/lib/story/content';

const stages = ['New', 'Called', 'Demo booked', 'Admitted'];

export function Scene10() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="Pipeline" subtitle="Journey">
      <div className="flex h-full flex-col justify-between bg-zinc-50 p-3">
        <div className="grid grid-cols-4 gap-1 text-center">
          {stages.map((stage, i) => (
            <div
              key={stage}
              className={`rounded-md px-1 py-1 text-[9px] font-bold ${
                i === 3
                  ? 'bg-emerald-600 text-white'
                  : 'bg-zinc-200 text-zinc-700'
              }`}
            >
              {stage}
            </div>
          ))}
        </div>

        {/* Moving student card */}
        <div className="relative my-auto space-y-3">
          <motion.div
            initial={reduced ? false : { x: -40, opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="rounded-2xl border-2 border-emerald-500 bg-white p-3 shadow-md"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-zinc-900">
                {STORY_SAMPLE_DATA.studentName}
              </p>
              <span className="text-sm" aria-hidden="true">
                🎉
              </span>
            </div>
            <p className="text-[10px] text-zinc-500">
              {STORY_SAMPLE_DATA.courseName}
            </p>
            <motion.div
              initial={reduced ? false : { scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4, delay: reduced ? 0 : 0.9 }}
              className="mt-2 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800"
            >
              Admitted + fee collected ✓
            </motion.div>
          </motion.div>

          {/* Subtle confetti dots */}
          {!reduced ? (
            <div className="flex justify-center gap-3">
              {['bg-amber-400', 'bg-emerald-500', 'bg-indigo-500', 'bg-rose-500'].map(
                (color, idx) => (
                  <motion.span
                    key={color}
                    initial={{ y: 6, opacity: 0 }}
                    animate={{ y: [-4, 4, -4], opacity: 1 }}
                    transition={{
                      duration: 1.4,
                      delay: idx * 0.12,
                      repeat: Infinity,
                    }}
                    className={`size-2 rounded-full ${color}`}
                  />
                )
              )}
            </div>
          ) : null}
        </div>

        <p className="text-center text-[10px] font-medium text-zinc-600">
          Every stage visible at a glance
        </p>
      </div>
    </PhoneFrame>
  );
}
