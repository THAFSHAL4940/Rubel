import { MONTH_NAMES_LONG, MONTH_NAMES_SHORT } from '../constants';
import type { MonthKey } from '../types';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Formats an amount in INR using en-IN locale (e.g., ₹1,25,000.00).
 */
export function formatINR(amount: number, showDecimals = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return showDecimals ? inrFormatter.format(safe) : inrWholeFormatter.format(safe);
}

/**
 * Compact INR formatting for chart axis ticks (e.g., ₹500, ₹12k, ₹1.5L).
 */
export function formatCompactINR(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

/**
 * Returns YYYY-MM for a Date object in local timezone.
 */
export function toMonthKey(date: Date): MonthKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Returns YYYY-MM-DD for a Date object in local timezone.
 */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): MonthKey {
  return toMonthKey(new Date());
}

export function parseMonthKey(monthKey: MonthKey): { year: number; month: number } {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  return { year, month }; // month is 1-12
}

export function shiftMonthKey(monthKey: MonthKey, delta: number): MonthKey {
  const { year, month } = parseMonthKey(monthKey);
  const d = new Date(year, month - 1 + delta, 1);
  return toMonthKey(d);
}

export function formatMonthLabel(monthKey: MonthKey, style: 'long' | 'short' = 'long'): string {
  const { year, month } = parseMonthKey(monthKey);
  const names = style === 'long' ? MONTH_NAMES_LONG : MONTH_NAMES_SHORT;
  return `${names[month - 1]} ${year}`;
}

export function getDaysInMonth(monthKey: MonthKey): number {
  const { year, month } = parseMonthKey(monthKey);
  return new Date(year, month, 0).getDate();
}

/**
 * Determines divisor days for Daily Average Spend.
 * - Current month: days elapsed up to today (min 1)
 * - Past month: full days in month
 * - Future month: 0 (no elapsed days yet)
 */
export function getElapsedDaysForMonth(monthKey: MonthKey): {
  days: number;
  label: string;
} {
  const currentKey = getCurrentMonthKey();
  const totalDays = getDaysInMonth(monthKey);

  if (monthKey === currentKey) {
    const today = new Date().getDate();
    return {
      days: Math.max(1, today),
      label: `across ${today} ${today === 1 ? 'day' : 'days'} so far`,
    };
  }
  if (monthKey < currentKey) {
    return {
      days: totalDays,
      label: `across ${totalDays} days`,
    };
  }
  return {
    days: 0,
    label: 'upcoming month',
  };
}

/**
 * Returns default date string when opening the Add Expense modal for a month.
 */
export function getDefaultDateForMonth(monthKey: MonthKey): string {
  const currentKey = getCurrentMonthKey();
  if (monthKey === currentKey) {
    return toDateString(new Date());
  }
  return `${monthKey}-01`;
}

/**
 * Formats YYYY-MM-DD cleanly for display (e.g., "01 Jan 2027" or "Today").
 */
export function formatDisplayDate(dateStr: string): string {
  const todayStr = toDateString(new Date());
  if (dateStr === todayStr) return 'Today';

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateStr === toDateString(yesterday)) return 'Yesterday';

  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')} ${MONTH_NAMES_SHORT[m - 1]} ${y}`;
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function slugifyCategoryName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `cat-${Date.now().toString(36)}`;
}

export interface MonthWeekRange {
  weekNumber: number;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startDay: number;
  endDay: number;
  isCurrentWeek: boolean;
}

/**
 * Splits a month into clean 7-day budget weeks (Week 1: 1-7, Week 2: 8-14, ..., Week 5: 29-end).
 */
export function getWeeksForMonth(monthKey: MonthKey): MonthWeekRange[] {
  const { year, month } = parseMonthKey(monthKey);
  const totalDays = getDaysInMonth(monthKey);
  const shortMonth = MONTH_NAMES_SHORT[month - 1];
  const todayStr = toDateString(new Date());

  const weeks: MonthWeekRange[] = [];
  let startDay = 1;
  let weekNumber = 1;

  while (startDay <= totalDays) {
    const endDay = Math.min(totalDays, startDay + 6);
    const startDate = `${year}-${String(month).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
    weeks.push({
      weekNumber,
      label: `Week ${weekNumber} (${startDay}–${endDay} ${shortMonth})`,
      startDate,
      endDate,
      startDay,
      endDay,
      isCurrentWeek: todayStr >= startDate && todayStr <= endDate,
    });
    startDay = endDay + 1;
    weekNumber += 1;
  }

  return weeks;
}

/**
 * Adds months to a YYYY-MM-DD string, clamping day to the target month's length.
 */
export function addMonthsToDateString(dateStr: string, months: number): string {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!y || !m || !d) return toDateString(new Date());

  const targetMonthIndex = m - 1 + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const safeDay = Math.min(d, maxDay);

  return `${targetYear}-${String(normalizedMonth + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function addYearsToDateString(dateStr: string, years: number): string {
  return addMonthsToDateString(dateStr, years * 12);
}

/**
 * Returns integer days between today (local) and a YYYY-MM-DD date string.
 * Negative = past/overdue, 0 = today, positive = days in the future.
 */
export function getDaysUntilDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return 0;
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetMidnight = new Date(y, m - 1, d).getTime();
  return Math.round((targetMidnight - todayMidnight) / (1000 * 60 * 60 * 24));
}

/**
 * Calculates remaining months from today until targetDate (fractional, minimum 1 for monthly plan math).
 */
export function getMonthsUntilDate(targetDate: string): number {
  const days = getDaysUntilDate(targetDate);
  if (days <= 0) return 0;
  return Math.max(0.25, Math.round((days / 30.4375) * 10) / 10);
}

/**
 * Formats a YYYY-MM-DD string as "15 Jan 2027" (without "Today"/"Yesterday" substitution).
 */
export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')} ${MONTH_NAMES_SHORT[m - 1]} ${y}`;
}
