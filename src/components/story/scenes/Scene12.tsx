'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PhoneFrame } from '@/components/story/PhoneFrame';

const bars = [
  { label: 'Mon', height: 34 },
  { label: 'Tue', height: 52 },
  { label: 'Wed', height: 46 },
  { label: 'Thu', height: 68 },
  { label: 'Fri', height: 82 },
  { label: 'Sat', height: 64 },
];

export function Scene12() {
  const reduced = useReducedMotion();

  return (
    <PhoneFrame title="Mon 9:00 AM" subtitle="Weekly Report">
      <div className="flex h-full flex-col justify-between bg-zinc-50 p-3">
        <div className="grid grid-cols-2 gap-2">
          <MetricBox label="Leads" value="120" color="bg-white text-zinc-900" />
          <MetricBox label="Calls" value="108" color="bg-white text-zinc-900" />
          <MetricBox label="Demos" value="36" color="bg-indigo-50 text-indigo-900" />
          <MetricBox
            label="Admissions"
            value="14"
            color="bg-emerald-600 text-white"
          />
        </div>

        {/* Bar chart */}
        <div className="rounded-xl border border-zinc-200 bg-white p-2.5">
          <p className="mb-2 text-[10px] font-bold text-zinc-600">
            Leads this week
          </p>
          <div className="flex h-24 items-end justify-between gap-2 px-1">
            {bars.map((bar, idx) => (
              <div key={bar.label} className="flex flex-1 flex-col items-center gap-1">
                <motion.div
                  initial={reduced ? false : { scaleY: 0.15, opacity: 0.4 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: reduced ? 0 : idx * 0.1 }}
                  style={{ height: `${bar.height}%`, originY: 1 }}
                  className="w-full rounded-t-md bg-emerald-500"
                />
                <span className="text-[9px] font-medium text-zinc-500">
                  {bar.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-amber-100 px-3 py-1.5 text-center text-[11px] font-bold text-amber-900">
          Best source: Instagram Ad ★
        </div>
      </div>
    </PhoneFrame>
  );
}

function MetricBox({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className={`rounded-xl border border-zinc-200/70 p-2 shadow-2xs ${color}`}>
      <p className="text-[10px] opacity-80">{label}</p>
      <p className="text-lg font-extrabold leading-tight">{value}</p>
    </div>
  );
}
