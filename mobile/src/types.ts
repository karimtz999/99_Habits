export type Task = {
  id: string;
  title: string;
  durationMin: number;
  important: boolean;
  completed: boolean;
  completedAt: string | null;
  /** Calendar day in YYYY-MM-DD (local time) */
  date: string;
  createdAt: string;
};

export type TaskSummary = {
  total: number;
  completed: number;
  remaining: number;
  percent: number;
  minutesPlanned: number;
  minutesCompleted: number;
};

export type CreateTaskInput = {
  title: string;
  durationMin: number;
  important: boolean;
  date: string;
};

export type UpdateTaskInput = {
  title?: string;
  durationMin?: number;
  important?: boolean;
  completed?: boolean;
  date?: string;
};

/** done = every task finished, partial = some (or today still open), missed = none, none = rest day */
export type StreakDayStatus = 'done' | 'partial' | 'missed' | 'none';

export type StreakDay = {
  /** Calendar day in YYYY-MM-DD */
  date: string;
  status: StreakDayStatus;
  total: number;
  completed: number;
  percent: number;
};

export type StreakSummary = {
  today: string;
  currentStreak: number;
  bestStreak: number;
  /** One entry per calendar day from the first tracked day up to today. */
  days: StreakDay[];
};
