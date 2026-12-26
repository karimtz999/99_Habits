export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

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
  /** How this task repeats. 'none' = one-off task. */
  recurrence: Recurrence;
  /** The repeating plan this task belongs to (null for one-off tasks). */
  seriesId: string | null;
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
  recurrence?: Recurrence;
};

export type UpdateTaskInput = {
  title?: string;
  durationMin?: number;
  important?: boolean;
  completed?: boolean;
  date?: string;
};

/** A repeating plan; every matching calendar day gets its own task copy. */
export type Series = {
  id: string;
  title: string;
  durationMin: number;
  important: boolean;
  recurrence: Recurrence;
  /** First day the plan applies, YYYY-MM-DD. */
  startDate: string;
  createdAt: string;
};

export type SeriesWithCounts = Series & {
  plannedCount: number;
  completedCount: number;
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

// ---------------------------------------------------------------------------
// Accounts
// ---------------------------------------------------------------------------

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  picture: string | null;
  provider: 'google' | 'local';
  createdAt: string;
};

export type AuthConfig = {
  googleEnabled: boolean;
  googleClientId: string | null;
  localLoginEnabled: boolean;
};

export type AuthSessionResponse = {
  token: string;
  user: AuthUser;
  created: boolean;
};

export type AccountStats = {
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  seriesCount: number;
  currentStreak: number;
  bestStreak: number;
};

export type AccountOverview = {
  user: AuthUser;
  stats: AccountStats;
};
