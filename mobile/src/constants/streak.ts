import type { StreakDayStatus } from '@/types';

/** Palette for the Streak tab (matches the streak reference). */
export const STREAK_COLORS = {
  page: '#FBFBFC',
  card: '#F2F2F5',
  pillIdle: '#FFFFFF',
  ink: '#1D1D1F',
  muted: '#77777F',
  faint: '#A9A9B1',
  dashed: '#BDBDC6',
  /** all tasks done — green dot / flame day */
  done: '#3EA65A',
  /** some tasks done — orange dot / "!" day */
  partial: '#F3A52F',
  /** planned but nothing done — red dot / "×" day */
  missed: '#E5484D',
} as const;

export const STREAK_STATUS_COLOR: Record<StreakDayStatus, string | null> = {
  done: STREAK_COLORS.done,
  partial: STREAK_COLORS.partial,
  missed: STREAK_COLORS.missed,
  none: null,
};

/** Monday-first labels for the week strip and the month grid. */
export const WEEKDAY_MON_FIRST_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAY_MON_FIRST_MIN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
