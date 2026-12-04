'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart2,
  Bell,
  CheckCircle2,
  Eye,
  Smartphone,
} from 'lucide-react';
import { PhoneFrame } from '@/components/story/PhoneFrame';
import { STORY_UI_COPY } from '@/lib/story/content';

const icons = [CheckCircle2, Bell, Eye, BarChart2, Smartphone];

export function Scene13() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="LeadDesk" subtitle="5 Benefits">
      <div className="flex h-full flex-col justify-center gap-2 bg-gradient-to-b from-emerald-50/70 to-white p-3">
        {STORY_UI_COPY.benefits.map((text, idx) => {
          const Icon = icons[idx] ?? CheckCircle2;
          return (
            <motion.div
              key={text}
              initial={reduced ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: reduced ? 0 : idx * 0.45 }}
              className="flex items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-white px-2.5 py-2 shadow-2xs"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <Icon className="size-4" />
              </span>
              <p className="text-[11px] font-semibold leading-snug text-zinc-800">
                {text}
              </p>
            </motion.div>
          );
        })}
      </div>
    </PhoneFrame>
  );
}
