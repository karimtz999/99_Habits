import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

import { addDaysISO, toISODate } from './dates.js';
import { buildDemoHistory, buildDemoTasks, DEMO_HISTORY_DAYS } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_FILE = path.join(__dirname, '..', 'data', 'db.json');
const DB_FILE = process.env.DATA_FILE ? path.resolve(process.env.DATA_FILE) : DEFAULT_DB_FILE;
const DEMO_SEED_ENABLED = process.env.DEMO_SEED !== 'false';
const DB_VERSION = 2;

/**
 * @type {null | { version: number, seededDates: string[], tasks: any[] }}
 * Older databases (version 1 stored mood moments) are replaced by fresh demo data.
 */
let db = null;

function freshDb(now = new Date()) {
  const today = toISODate(now);
  const seededDates = [];
  if (DEMO_SEED_ENABLED) {
    for (let offset = DEMO_HISTORY_DAYS; offset >= 0; offset -= 1) {
      seededDates.push(addDaysISO(today, -offset));
    }
  }

  return {
    version: DB_VERSION,
    seededDates,
    tasks: DEMO_SEED_ENABLED ? [...buildDemoHistory(today), ...buildDemoTasks(today, now)] : [],
  };
}

function persist() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

/**
 * The demo day is seeded once per date, the first time the server runs on that date,
 * but only when that date has no tasks yet. Once seeded, the date is remembered so
 * completing or deleting demo tasks never brings them back.
 */
function ensureDemoSeedForDate(date) {
  if (!DEMO_SEED_ENABLED) return false;
  if (db.seededDates.includes(date)) return false;

  const existing = db.tasks.filter((task) => task.date === date);
  if (existing.length === 0) {
    db.tasks.push(...buildDemoTasks(date));
  }
  db.seededDates.push(date);
  persist();
  return existing.length === 0;
}

function markDateAsSeeded(date) {
  if (!db.seededDates.includes(date)) {
    db.seededDates.push(date);
  }
}

export function initStore() {
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`Could not parse ${DB_FILE}: ${error.message}. Delete the file to reseed the demo data.`);
    }

    if (parsed?.version !== DB_VERSION || !Array.isArray(parsed.tasks)) {
      // Schema changed (e.g. the old moments database): start over with fresh demo data.
      db = freshDb();
      persist();
    } else {
      db = {
        version: DB_VERSION,
        seededDates: Array.isArray(parsed.seededDates) ? parsed.seededDates : [],
        tasks: parsed.tasks,
      };
    }
  } else {
    db = freshDb();
    persist();
  }

  ensureDemoSeedForDate(toISODate());
  return DB_FILE;
}

function getDb() {
  if (!db) throw new Error('Store has not been initialized. Call initStore() first.');
  return db;
}

export function getDbFile() {
  return DB_FILE;
}

export function isDemoSeedEnabled() {
  return DEMO_SEED_ENABLED;
}

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const completionOrder = Number(a.completed) - Number(b.completed);
    if (completionOrder !== 0) return completionOrder;

    const createdOrder = String(a.createdAt).localeCompare(String(b.createdAt));
    if (createdOrder !== 0) return createdOrder;

    return String(a.id).localeCompare(String(b.id));
  });
}

export function listTasks({ date, from, to } = {}) {
  const store = getDb();

  if (date) {
    if (date === toISODate()) {
      ensureDemoSeedForDate(date);
    }
    return sortTasks(store.tasks.filter((task) => task.date === date));
  }

  if (from && to) {
    return sortTasks(store.tasks.filter((task) => task.date >= from && task.date <= to));
  }

  return sortTasks(store.tasks);
}

export function getTask(id) {
  return getDb().tasks.find((task) => task.id === id) ?? null;
}

export function createTask({ title, durationMin, important, date }) {
  const store = getDb();
  const now = new Date().toISOString();

  const task = {
    id: randomUUID(),
    title,
    durationMin,
    important: Boolean(important),
    completed: false,
    completedAt: null,
    date,
    createdAt: now,
  };

  store.tasks.push(task);
  markDateAsSeeded(date);
  persist();
  return task;
}

export function updateTask(id, patch) {
  const store = getDb();
  const task = store.tasks.find((item) => item.id === id);
  if (!task) return null;

  const allowedKeys = ['title', 'durationMin', 'important', 'completed', 'date'];
  for (const key of allowedKeys) {
    if (patch[key] !== undefined) {
      task[key] = patch[key];
    }
  }

  if (patch.completed === true) {
    task.completedAt = new Date().toISOString();
  } else if (patch.completed === false) {
    task.completedAt = null;
  }

  if (patch.date) {
    markDateAsSeeded(patch.date);
  }

  persist();
  return task;
}

export function deleteTask(id) {
  const store = getDb();
  const index = store.tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;

  store.tasks.splice(index, 1);
  persist();
  return true;
}

// ---------------------------------------------------------------------------
// Streak
// ---------------------------------------------------------------------------

/**
 * done = all tasks finished, partial = some finished (or today, still open),
 * missed = planned but none finished (past days only), none = rest day.
 */
function classifyDay(total, completed, isToday = false) {
  if (total === 0) return 'none';
  if (completed >= total) return 'done';
  // Today is never marked as missed: until the day is over an unfinished plan
  // is simply "in progress" (orange), and the streak logic below decides
  // whether it already counts.
  if (completed === 0) return isToday ? 'partial' : 'missed';
  return 'partial';
}

/**
 * Streak rules
 *  - A day with at least one completed task (done or partial) counts and keeps
 *    the streak alive; green and orange days both count.
 *  - A day with planned tasks and zero completed (missed, red) breaks it.
 *  - Days with no tasks planned are rest days: they neither count nor break it.
 *  - Today only starts counting once you check something off; before that the
 *    streak is measured up to yesterday so an unfinished day doesn't cost you.
 */
export function getStreak() {
  const store = getDb();
  const today = toISODate();
  ensureDemoSeedForDate(today);

  const totals = new Map();
  let earliest = today;

  for (const task of store.tasks) {
    if (task.date > today) continue; // future plans don't affect the streak yet
    if (task.date < earliest) earliest = task.date;
    const entry = totals.get(task.date) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (task.completed) entry.completed += 1;
    totals.set(task.date, entry);
  }

  const days = [];
  for (let date = earliest; date <= today; date = addDaysISO(date, 1)) {
    const entry = totals.get(date) ?? { total: 0, completed: 0 };
    days.push({
      date,
      status: classifyDay(entry.total, entry.completed, date === today),
      total: entry.total,
      completed: entry.completed,
      percent: entry.total === 0 ? 0 : Math.round((entry.completed / entry.total) * 100),
    });
  }

  let cursor = today;
  const todayEntry = totals.get(today) ?? { total: 0, completed: 0 };
  if (!(todayEntry.total > 0 && todayEntry.completed > 0)) {
    cursor = addDaysISO(today, -1);
  }

  let currentStreak = 0;
  while (cursor >= earliest) {
    const entry = totals.get(cursor) ?? { total: 0, completed: 0 };
    if (entry.total === 0) {
      cursor = addDaysISO(cursor, -1);
      continue;
    }
    if (entry.completed > 0) {
      currentStreak += 1;
      cursor = addDaysISO(cursor, -1);
      continue;
    }
    break;
  }

  let bestStreak = 0;
  let run = 0;
  for (const day of days) {
    if (day.total === 0) continue;
    if (day.completed > 0) {
      run += 1;
      if (run > bestStreak) bestStreak = run;
    } else {
      run = 0;
    }
  }

  return { today, currentStreak, bestStreak, days };
}

export function resetStore() {
  db = freshDb();
  persist();
  return getStreak();
}
