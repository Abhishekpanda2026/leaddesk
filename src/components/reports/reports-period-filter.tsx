'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ReportPeriodPreset } from '@/lib/reports-calc';

interface ReportsPeriodFilterProps {
  period: ReportPeriodPreset;
  from: string;
  to: string;
  activeLabel: string;
}

const PRESETS: { value: ReportPeriodPreset; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: 'month', label: 'This month' },
  { value: 'last_week', label: 'Last week' },
  { value: 'custom', label: 'Custom' },
];

export function ReportsPeriodFilter({
  period,
  from,
  to,
  activeLabel,
}: ReportsPeriodFilterProps) {
  const router = useRouter();
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function selectPreset(next: ReportPeriodPreset) {
    if (next === 'custom') {
      const qs = new URLSearchParams({ period: 'custom' });
      if (customFrom) qs.set('from', customFrom);
      if (customTo) qs.set('to', customTo);
      router.push(`/app/reports?${qs.toString()}`);
      return;
    }
    router.push(next === '7d' ? '/app/reports' : `/app/reports?period=${next}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customFrom || !customTo) return;
    const qs = new URLSearchParams({
      period: 'custom',
      from: customFrom,
      to: customTo,
    });
    router.push(`/app/reports?${qs.toString()}`);
  }

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((item) => {
            const active = period === item.value;
            return (
              <Button
                key={item.value}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                onClick={() => selectPreset(item.value)}
                className="h-9 px-3 text-xs sm:text-sm"
              >
                {item.label}
              </Button>
            );
          })}
        </div>
        <span className="text-xs font-medium text-muted-foreground">
          {activeLabel}
        </span>
      </div>

      {period === 'custom' ? (
        <form
          onSubmit={applyCustom}
          className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-end"
        >
          <div>
            <label
              htmlFor="report-from"
              className="mb-1 block text-xs text-muted-foreground"
            >
              From
            </label>
            <Input
              id="report-from"
              type="date"
              required
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-10"
            />
          </div>
          <div>
            <label
              htmlFor="report-to"
              className="mb-1 block text-xs text-muted-foreground"
            >
              To
            </label>
            <Input
              id="report-to"
              type="date"
              required
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-10"
            />
          </div>
          <Button type="submit" className="h-10 px-4">
            Apply
          </Button>
        </form>
      ) : null}
    </div>
  );
}
