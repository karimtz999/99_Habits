import type { Recurrence } from '@/types';
import { formatCompactDate, MONTH_LONG, parseISODate, weekdayLong } from '@/utils/date';

export type RecurrenceOption = {
  value: Recurrence;
  /** Short label shown on the choice chip. */
  chip: string;
  /** Label shown on task rows and repeating-plan lists. */
  label: string;
};

export const RECURRENCE_OPTIONS: RecurrenceOption[] = [
  { value: 'none', chip: 'just once', label: 'once' },
  { value: 'daily', chip: 'every day', label: 'every day' },
  { value: 'weekly', chip: 'every week', label: 'every week' },
  { value: 'monthly', chip: 'every month', label: 'every month' },
  { value: 'yearly', chip: 'every year', label: 'every year' },
];

export function isRepeating(recurrence: Recurrence | undefined | null): boolean {
  return !!recurrence && recurrence !== 'none';
}

export function recurrenceLabel(recurrence: Recurrence | undefined | null): string {
  return RECURRENCE_OPTIONS.find((option) => option.value === recurrence)?.label ?? 'once';
}

/** Friendly explanation of exactly which days a repeating plan lands on. */
export function describeRecurrence(recurrence: Recurrence, startDate: string): string {
  const start = parseISODate(startDate);
  const month = MONTH_LONG[start.getMonth()];

  switch (recurrence) {
    case 'daily':
      return `Every day, starting ${formatCompactDate(startDate)}.`;
    case 'weekly':
      return `Every ${weekdayLong(startDate)}, starting ${formatCompactDate(startDate)}.`;
    case 'monthly':
      return `Every month on day ${start.getDate()} (or the last day of shorter months), starting ${formatCompactDate(startDate)}.`;
    case 'yearly':
      return `Every year on ${month} ${start.getDate()}, starting ${formatCompactDate(startDate)}.`;
    default:
      return `Only on ${weekdayLong(startDate)}, ${month} ${start.getDate()}.`;
  }
}

/** Short line for account lists: "every day · started fri dec 25". */
export function recurrenceSummary(recurrence: Recurrence, startDate: string): string {
  if (recurrence === 'none') return `once on ${formatCompactDate(startDate)}`;
  return `${recurrenceLabel(recurrence)} · started ${formatCompactDate(startDate)}`;
}
