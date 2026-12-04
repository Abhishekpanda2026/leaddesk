import type { LeadStatus } from '@/types/database';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const YYYY_MM_DD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function getIstParts(nowMs: number) {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  return {
    year: ist.getUTCFullYear(),
    month: ist.getUTCMonth() + 1,
    day: ist.getUTCDate(),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getServerNowMs(): number {
  return Date.now();
}

export function getIstTodayString(nowMs: number = Date.now()): string {
  const { year, month, day } = getIstParts(nowMs);
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function getIstTodayStartIso(nowMs: number = Date.now()): string {
  return `${getIstTodayString(nowMs)}T00:00:00+05:30`;
}

export function getIstMonthStartIso(nowMs: number = Date.now()): string {
  const { year, month } = getIstParts(nowMs);
  return `${year}-${pad2(month)}-01T00:00:00+05:30`;
}

export function getIstDaysAgoStartIso(
  days: number,
  nowMs: number = Date.now()
): string {
  const targetMs = nowMs - days * DAY_MS;
  return `${getIstTodayString(targetMs)}T00:00:00+05:30`;
}

export function getIstDateInputStartIso(yyyyMmDd: string): string | null {
  if (!YYYY_MM_DD_REGEX.test(yyyyMmDd)) {
    return null;
  }
  const iso = `${yyyyMmDd}T00:00:00+05:30`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export function getIstDateInputEndIso(yyyyMmDd: string): string | null {
  if (!YYYY_MM_DD_REGEX.test(yyyyMmDd)) {
    return null;
  }
  const iso = `${yyyyMmDd}T23:59:59.999+05:30`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

export function formatRelativeTime(isoDate: string, nowMs: number): string {
  const diffMs = Math.max(0, nowMs - new Date(isoDate).getTime());
  const minutes = Math.floor(diffMs / 60_000);

  if (minutes < 1) {
    return 'Just now';
  }
  if (minutes < 60) {
    return `${minutes} min ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} hr ago`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) {
    return '1 day ago';
  }
  return `${days} days ago`;
}

export function formatIstDateTime(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(isoDate));
}

export function isOverdueNewLead(
  status: LeadStatus,
  createdAt: string,
  nowMs: number
): boolean {
  if (status !== 'new') {
    return false;
  }
  return nowMs - new Date(createdAt).getTime() > FIFTEEN_MINUTES_MS;
}
