import {
  getIstDateInputEndIso,
  getIstDateInputStartIso,
  getIstDaysAgoStartIso,
  getIstMonthStartIso,
  getIstTodayString,
} from '@/lib/date';
import { getSourceLabel } from '@/lib/leads-meta';
import type { Lead } from '@/types/database';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export type ReportPeriodPreset =
  | '7d'
  | '14d'
  | '30d'
  | 'month'
  | 'last_week'
  | 'custom';

export interface DayCount {
  date: string;
  label: string;
  count: number;
}

export interface SourceCount {
  source: string;
  label: string;
  count: number;
  percent: number;
}

export interface LeadReportMetrics {
  totalLeads: number;
  callsMade: number;
  demosBooked: number;
  admissions: number;
  avgFirstCallMinutes: number | null;
  topSource: string | null;
  bySource: SourceCount[];
  byDay: DayCount[];
}

export function getPreviousIstWeekWindow(nowMs: number = Date.now()): {
  startIso: string;
  endIso: string;
} {
  const istDate = new Date(nowMs + IST_OFFSET_MS);
  const daysSinceMonday = (istDate.getUTCDay() + 6) % 7;

  const prevMondayStr = getIstTodayString(
    nowMs - (daysSinceMonday + 7) * DAY_MS
  );
  const prevSundayStr = getIstTodayString(
    nowMs - (daysSinceMonday + 1) * DAY_MS
  );

  return {
    startIso: `${prevMondayStr}T00:00:00+05:30`,
    endIso: `${prevSundayStr}T23:59:59.999+05:30`,
  };
}

export function resolveReportPeriod(
  params: { period?: string; from?: string; to?: string },
  nowMs: number
): {
  period: ReportPeriodPreset;
  from: string;
  to: string;
  startIso: string;
  endIso: string;
  label: string;
} {
  const todayStr = getIstTodayString(nowMs);
  const rawPeriod = params.period ?? '7d';

  if (rawPeriod === 'custom' && params.from && params.to) {
    const startIso = getIstDateInputStartIso(params.from);
    const endIso = getIstDateInputEndIso(params.to);
    if (startIso && endIso && Date.parse(startIso) <= Date.parse(endIso)) {
      return {
        period: 'custom',
        from: params.from,
        to: params.to,
        startIso,
        endIso,
        label: `${params.from} to ${params.to}`,
      };
    }
  }

  if (rawPeriod === '14d') {
    return {
      period: '14d',
      from: '',
      to: '',
      startIso: getIstDaysAgoStartIso(13, nowMs),
      endIso: `${todayStr}T23:59:59.999+05:30`,
      label: 'Last 14 days',
    };
  }

  if (rawPeriod === '30d') {
    return {
      period: '30d',
      from: '',
      to: '',
      startIso: getIstDaysAgoStartIso(29, nowMs),
      endIso: `${todayStr}T23:59:59.999+05:30`,
      label: 'Last 30 days',
    };
  }

  if (rawPeriod === 'month') {
    return {
      period: 'month',
      from: '',
      to: '',
      startIso: getIstMonthStartIso(nowMs),
      endIso: `${todayStr}T23:59:59.999+05:30`,
      label: 'This month',
    };
  }

  if (rawPeriod === 'last_week') {
    const win = getPreviousIstWeekWindow(nowMs);
    return {
      period: 'last_week',
      from: '',
      to: '',
      startIso: win.startIso,
      endIso: win.endIso,
      label: 'Last week (Mon–Sun)',
    };
  }

  return {
    period: '7d',
    from: '',
    to: '',
    startIso: getIstDaysAgoStartIso(6, nowMs),
    endIso: `${todayStr}T23:59:59.999+05:30`,
    label: 'Last 7 days',
  };
}

function formatShortIstDayLabel(yyyyMmDd: string): string {
  const date = new Date(`${yyyyMmDd}T12:00:00+05:30`);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function computeLeadReportMetrics(
  leads: Pick<
    Lead,
    'source' | 'status' | 'first_called_at' | 'created_at'
  >[],
  startIso: string,
  endIso: string
): LeadReportMetrics {
  const totalLeads = leads.length;
  let callsMade = 0;
  let demosBooked = 0;
  let admissions = 0;

  let firstCallSumMinutes = 0;
  let firstCallCount = 0;

  const sourceCounts = new Map<string, number>();
  const dayCounts = new Map<string, number>();

  for (const lead of leads) {
    if (lead.first_called_at !== null || lead.status !== 'new') {
      callsMade += 1;
    }
    if (lead.status === 'demo_booked') {
      demosBooked += 1;
    }
    if (lead.status === 'admitted') {
      admissions += 1;
    }

    if (lead.first_called_at) {
      const diffMs =
        new Date(lead.first_called_at).getTime() -
        new Date(lead.created_at).getTime();
      if (Number.isFinite(diffMs) && diffMs >= 0) {
        firstCallSumMinutes += diffMs / 60_000;
        firstCallCount += 1;
      }
    }

    const src = lead.source || 'manual';
    sourceCounts.set(src, (sourceCounts.get(src) ?? 0) + 1);

    const istDay = getIstTodayString(new Date(lead.created_at).getTime());
    dayCounts.set(istDay, (dayCounts.get(istDay) ?? 0) + 1);
  }

  const avgFirstCallMinutes =
    firstCallCount > 0
      ? Math.round(firstCallSumMinutes / firstCallCount)
      : null;

  const bySource: SourceCount[] = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([source, count]) => ({
      source,
      label: getSourceLabel(source),
      count,
      percent: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
    }));

  const topSource = bySource[0]?.source ?? null;

  // Build ordered daily series across the selected IST date window (max 62 days)
  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  const startDay = getIstTodayString(startMs);
  const endDay = getIstTodayString(endMs);

  const byDay: DayCount[] = [];
  if (Number.isFinite(startMs) && Number.isFinite(endMs) && startMs <= endMs) {
    let cursorMs = Date.parse(`${startDay}T12:00:00+05:30`);
    const endCursorMs = Date.parse(`${endDay}T12:00:00+05:30`);
    let guard = 0;

    while (cursorMs <= endCursorMs && guard < 62) {
      const dayKey = getIstTodayString(cursorMs);
      byDay.push({
        date: dayKey,
        label: formatShortIstDayLabel(dayKey),
        count: dayCounts.get(dayKey) ?? 0,
      });
      cursorMs += DAY_MS;
      guard += 1;
    }
  }

  return {
    totalLeads,
    callsMade,
    demosBooked,
    admissions,
    avgFirstCallMinutes,
    topSource,
    bySource,
    byDay,
  };
}

export function formatResponseMinutes(minutes: number | null): string {
  if (minutes === null) {
    return '—';
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}
