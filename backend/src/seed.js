import { randomUUID } from 'node:crypto';

import { addDaysISO } from './dates.js';

/**
 * Starting data so the first launch matches the reference screens:
 * 10 tasks for today (7 completed -> 70% goal) plus 49 days of history that
 * produce a 35-day streak, with green, orange (partial) and red (missed) days.
 */

export const DEMO_TASKS = [
  {
    title: 'Complete project report',
    durationMin: 50,
    important: true,
    completed: false,
  },
  {
    title: 'Attend meeting with client',
    durationMin: 90,
    important: false,
    completed: false,
  },
  {
    title: 'Call Sarah about the new project',
    durationMin: 120,
    important: false,
    completed: false,
  },
  {
    title: 'Morning inbox triage',
    durationMin: 20,
    important: false,
    completed: true,
  },
  {
    title: 'Review sprint board',
    durationMin: 45,
    important: false,
    completed: true,
  },
  {
    title: 'Team stand-up meeting',
    durationMin: 30,
    important: false,
    completed: true,
  },
  {
    title: 'Update expense sheet',
    durationMin: 30,
    important: false,
    completed: true,
  },
  {
    title: 'Reply to design feedback',
    durationMin: 45,
    important: false,
    completed: true,
  },
  {
    title: 'Call Sarah about the venue',
    durationMin: 120,
    important: false,
    completed: true,
  },
  {
    title: "Plan tomorrow's top three",
    durationMin: 15,
    important: false,
    completed: true,
  },
];

const ONE_MINUTE = 60 * 1000;

export function buildDemoTasks(date, now = new Date()) {
  const firstCreatedAt = now.getTime() - DEMO_TASKS.length * ONE_MINUTE;

  return DEMO_TASKS.map((task, index) => ({
    id: randomUUID(),
    title: task.title,
    durationMin: task.durationMin,
    important: task.important,
    completed: task.completed,
    completedAt: task.completed
      ? new Date(now.getTime() - (DEMO_TASKS.length - index) * ONE_MINUTE).toISOString()
      : null,
    date,
    createdAt: new Date(firstCreatedAt + index * ONE_MINUTE).toISOString(),
    recurrence: 'none',
    seriesId: null,
  }));
}

/** How many days of completed history sit before today in the demo data. */
export const DEMO_HISTORY_DAYS = 49;

/**
 * Days before today (offsets) that were missed: tasks were planned, none done.
 * Offset 35 breaks the earlier run, so the 35 days after it (up to today) form
 * the current 35-day streak.
 */
export const DEMO_MISSED_OFFSETS = [35, 41, 48];

/** Days before today that were only partly finished (orange days). */
export const DEMO_PARTIAL_OFFSETS = [5, 12, 19, 26, 33, 40, 46];

const HISTORY_TITLES = [
  'Morning inbox triage',
  'Deep work block',
  'Team stand-up meeting',
  'Review sprint board',
  'Update expense sheet',
  'Reply to design feedback',
  "Plan tomorrow's top three",
  'Client follow-up call',
  'Draft project brief',
  'Walk 8k steps',
  'Read 20 pages',
  'Meal prep for the week',
  'Gym session',
  'Weekly review',
  'Inbox zero sweep',
  'Research new ideas',
  'Tidy the workspace',
  'Book train tickets',
];

const HISTORY_DURATIONS = [15, 20, 25, 30, 40, 45, 50, 60, 90];

/**
 * Builds the demo history for the days before `today`.
 * - missed days: 4 planned tasks, 0 completed (red)
 * - partial days: 3-5 tasks, ~60% completed (orange)
 * - every other day: all planned tasks completed (green)
 */
export function buildDemoHistory(today) {
  const [year, month, day] = today.split('-').map(Number);
  const tasks = [];

  for (let offset = DEMO_HISTORY_DAYS; offset >= 1; offset -= 1) {
    const date = addDaysISO(today, -offset);
    const missed = DEMO_MISSED_OFFSETS.includes(offset);
    const partial = DEMO_PARTIAL_OFFSETS.includes(offset);
    const count = 3 + (offset % 3); // 3, 4 or 5 tasks that day
    const completedCount = missed
      ? 0
      : partial
        ? Math.max(1, Math.min(count - 1, Math.round(count * 0.6)))
        : count;

    for (let index = 0; index < count; index += 1) {
      const completed = index < completedCount;
      const createdAt = new Date(year, month - 1, day - offset, 8, 0, index * 12, 0);
      const completedAt = new Date(year, month - 1, day - offset, 10, 0, index * 20, 0);

      tasks.push({
        id: randomUUID(),
        title: HISTORY_TITLES[(offset * 5 + index) % HISTORY_TITLES.length],
        durationMin: HISTORY_DURATIONS[(offset * 3 + index * 2) % HISTORY_DURATIONS.length],
        important: index === 0 && offset % 3 === 0,
        completed,
        completedAt: completed ? completedAt.toISOString() : null,
        date,
        createdAt: createdAt.toISOString(),
        recurrence: 'none',
        seriesId: null,
      });
    }
  }

  return tasks;
}
