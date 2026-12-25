/**
 * Calendar helpers. Days are stored as local YYYY-MM-DD strings and parsed at noon
 * so daylight-saving changes never push a date into the previous/next day.
 */

export const WEEKDAY_SHORT = ['sun', 'mon', 'tue', 'wed', 'thur', 'fri', 'sat'] as const;
export const WEEKDAY_LONG = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;
export const MONTH_LONG = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;
export const MONTH_SHORT = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;
export const WEEKDAY_MIN = ['s', 'm', 't', 'w', 't', 'f', 's'] as const;

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function isTodayISO(iso: string): boolean {
  return iso === todayISO();
}

export function daysFromToday(iso: string): number {
  const target = parseISODate(iso).getTime();
  const today = parseISODate(todayISO()).getTime();
  return Math.round((target - today) / 86_400_000);
}

export function weekdayShort(iso: string): string {
  return WEEKDAY_SHORT[parseISODate(iso).getDay()];
}

export function weekdayLong(iso: string): string {
  return WEEKDAY_LONG[parseISODate(iso).getDay()];
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0, 12).getDate();
}

export function monthLong(iso: string): string {
  return MONTH_LONG[parseISODate(iso).getMonth()];
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTH_LONG[monthIndex]} ${year}`;
}

/** "friday, december 25" */
export function formatDayHeading(iso: string): string {
  const date = parseISODate(iso);
  return `${WEEKDAY_LONG[date.getDay()]}, ${MONTH_LONG[date.getMonth()]} ${date.getDate()}`;
}

/** "fri dec 25" */
export function formatCompactDate(iso: string): string {
  const date = parseISODate(iso);
  return `${WEEKDAY_SHORT[date.getDay()]} ${MONTH_SHORT[date.getMonth()]} ${date.getDate()}`;
}

/** "today", "tomorrow", "yesterday" or "sun dec 27" */
export function relativeDayLabel(iso: string): string {
  const diff = daysFromToday(iso);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  return formatCompactDate(iso);
}

export type WeekStripDay = {
  iso: string;
  weekday: string;
  day: number;
};

/**
 * The date strip shows 7 days with the anchor day in the middle (4th cell),
 * just like the reference design.
 */
export function buildWeekStrip(anchorISO: string): WeekStripDay[] {
  return [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const iso = addDays(anchorISO, offset);
    const date = parseISODate(iso);
    return {
      iso,
      weekday: WEEKDAY_SHORT[date.getDay()],
      day: date.getDate(),
    };
  });
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; month: number } {
  const shifted = new Date(year, monthIndex + delta, 1, 12);
  return { year: shifted.getFullYear(), month: shifted.getMonth() };
}

export type MonthCell = {
  iso: string;
  day: number;
  inMonth: boolean;
};

export type MonthGrid = {
  year: number;
  month: number;
  from: string;
  to: string;
  cells: MonthCell[];
};

/** 6 full weeks, Sunday first, so the calendar card never changes height. */
export function buildMonthGrid(year: number, monthIndex: number): MonthGrid {
  const first = new Date(year, monthIndex, 1, 12);
  const startOffset = first.getDay();
  const cells: MonthCell[] = [];

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(year, monthIndex, 1 - startOffset + index, 12);
    cells.push({
      iso: toISODate(date),
      day: date.getDate(),
      inMonth: date.getFullYear() === year && date.getMonth() === monthIndex,
    });
  }

  return {
    year,
    month: monthIndex,
    from: cells[0].iso,
    to: cells[cells.length - 1].iso,
    cells,
  };
}

/** Seconds -> "MM:SS" (can exceed 59 minutes, e.g. 120:00). */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
