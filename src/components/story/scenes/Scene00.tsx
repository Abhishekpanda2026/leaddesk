'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';

const notifications = [
  { id: 1, name: 'Rahul Sharma', course: 'NEET 2027', delay: 0.15, missed: true },
  { id: 2, name: 'Priya Das', course: 'NEET 2027', delay: 0.45, missed: true },
  { id: 3, name: 'Aman Verma', course: 'Class 12 Bio', delay: 0.75, missed: false },
];

export function Scene00() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="10:15 AM" subtitle="Ad Leads">
      <div className="relative flex h-full flex-col justify-between bg-gradient-to-b from-zinc-50 to-rose-50/60 p-3">
        {/* Spinning clock + floating rupee */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 shadow-xs">
            <motion.svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              className="text-rose-600"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="currentColor"
                strokeWidth="2"
              />
              <motion.line
                x1="12"
                y1="12"
                x2="12"
                y2="7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                style={{ originX: '12px', originY: '12px' }}
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
              />
            </motion.svg>
            <span className="text-[11px] font-semibold text-zinc-700">
              2 hrs later...
            </span>
          </div>

          <motion.div
            initial={reduced ? false : { y: 8, opacity: 0.9 }}
            animate={
              reduced
                ? { opacity: 0.9 }
                : { y: [-2, -16], opacity: [0.95, 0.25] }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
            className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-700"
          >
            ₹ Lost
          </motion.div>
        </div>

        {/* Notifications piling up */}
        <div className="my-auto space-y-2.5">
          {notifications.map((item) => (
            <motion.div
              key={item.id}
              initial={reduced ? false : { opacity: 0, y: 14, scale: 0.96 }}
              animate={{
                opacity: item.missed ? 0.6 : 1,
                y: 0,
                scale: 1,
              }}
              transition={{ duration: 0.4, delay: reduced ? 0 : item.delay }}
              className="relative flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5 shadow-xs"
            >
              <div>
                <p className="text-[11px] font-bold text-zinc-900">
                  New enquiry: {item.name}
                </p>
                <p className="text-[10px] text-zinc-500">{item.course}</p>
              </div>
              {item.missed ? (
                <motion.span
                  initial={reduced ? false : { scale: 1.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, delay: reduced ? 0 : item.delay + 0.9 }}
                  className="rotate-[-6deg] rounded border border-rose-500 bg-rose-50 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-rose-600"
                >
                  Missed
                </motion.span>
              ) : (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                  Pending
                </span>
              )}
            </motion.div>
          ))}
        </div>

        <p className="text-center text-[10px] font-medium text-rose-700">
          Student joined another coaching institute
        </p>
      </div>
    </PhoneFrame>
  );
}
