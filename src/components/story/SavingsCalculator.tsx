'use client';

import { useRef, useState } from 'react';
import { Calculator } from 'lucide-react';
import { STORY_UI_COPY } from '@/lib/story/content';

interface SavingsCalculatorProps {
  onInteract?: () => void;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(amount)));
}

export function SavingsCalculator({ onInteract }: SavingsCalculatorProps) {
  const [monthlySpend, setMonthlySpend] = useState(15000);
  const [enquiries, setEnquiries] = useState(120);
  const [lostPercent, setLostPercent] = useState(30);
  const [avgFee, setAvgFee] = useState(18000);
  const [admissionRate, setAdmissionRate] = useState(10);
  const trackedRef = useRef(false);

  function markUsed() {
    if (!trackedRef.current) {
      trackedRef.current = true;
      onInteract?.();
    }
  }

  const safeEnquiries = Math.max(0, enquiries);
  const safeSpend = Math.max(0, monthlySpend);
  const safeLostRate = Math.min(100, Math.max(0, lostPercent)) / 100;
  const safeAdmissionRate = Math.min(100, Math.max(0, admissionRate)) / 100;
  const safeAvgFee = Math.max(0, avgFee);

  const lost = safeEnquiries * safeLostRate;
  const extraAdmissions = lost * safeAdmissionRate * 0.5;
  const extraRevenue = extraAdmissions * safeAvgFee;
  const costPerEnquiry = safeEnquiries > 0 ? safeSpend / safeEnquiries : 0;
  const wastedAdSpend = costPerEnquiry * lost;

  const copy = STORY_UI_COPY.calculator;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-3.5 text-zinc-900 shadow-sm sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Calculator className="size-4" />
          </span>
          <h3 className="text-sm font-bold">{copy.title}</h3>
        </div>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
          {copy.badge}
        </span>
      </div>

      <div className="space-y-2.5 text-xs">
        <SliderField
          id="calc-spend"
          label={copy.monthlySpendLabel}
          value={monthlySpend}
          min={2000}
          max={100000}
          step={1000}
          onChange={(v) => {
            markUsed();
            setMonthlySpend(v);
          }}
        />
        <SliderField
          id="calc-enquiries"
          label={copy.enquiriesLabel}
          value={enquiries}
          min={10}
          max={1000}
          step={10}
          onChange={(v) => {
            markUsed();
            setEnquiries(v);
          }}
        />
        <SliderField
          id="calc-lost"
          label={copy.lostPercentLabel}
          value={lostPercent}
          min={5}
          max={80}
          step={5}
          onChange={(v) => {
            markUsed();
            setLostPercent(v);
          }}
        />
        <SliderField
          id="calc-fee"
          label={copy.avgFeeLabel}
          value={avgFee}
          min={2000}
          max={100000}
          step={1000}
          onChange={(v) => {
            markUsed();
            setAvgFee(v);
          }}
        />
        <SliderField
          id="calc-rate"
          label={copy.admissionRateLabel}
          value={admissionRate}
          min={2}
          max={40}
          step={1}
          onChange={(v) => {
            markUsed();
            setAdmissionRate(v);
          }}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-rose-50 p-2.5">
          <p className="text-[11px] text-rose-700">{copy.outputs.lostEnquiries}</p>
          <p className="mt-0.5 text-base font-bold text-rose-900">
            {Math.round(lost)}
          </p>
        </div>
        <div className="rounded-xl bg-amber-50 p-2.5">
          <p className="text-[11px] text-amber-700">{copy.outputs.wastedSpend}</p>
          <p className="mt-0.5 text-base font-bold text-amber-900">
            {formatInr(wastedAdSpend)}
          </p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-2.5">
          <p className="text-[11px] text-emerald-700">
            {copy.outputs.extraAdmissions}
          </p>
          <p className="mt-0.5 text-base font-bold text-emerald-900">
            +{extraAdmissions.toFixed(1)}
          </p>
        </div>
        <div className="rounded-xl bg-emerald-600 p-2.5 text-white">
          <p className="text-[11px] text-emerald-100">
            {copy.outputs.extraRevenue}
          </p>
          <p className="mt-0.5 text-base font-bold">{formatInr(extraRevenue)}</p>
        </div>
      </div>

      <p className="mt-2.5 text-[10px] leading-relaxed text-zinc-500">
        {copy.assumptionsNote}
      </p>
    </div>
  );
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-medium text-zinc-700">
          {label}
        </label>
        <input
          type="number"
          aria-label={label}
          value={value}
          min={0}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          className="h-7 w-24 rounded-md border border-zinc-300 bg-zinc-50 px-2 text-right font-semibold text-zinc-900"
        />
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer accent-emerald-600"
      />
    </div>
  );
}
