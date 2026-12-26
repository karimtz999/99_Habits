import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, randomUUID } from 'node:crypto';

import { addDaysISO, toISODate } from './dates.js';
import { buildDemoHistory, buildDemoTasks, DEMO_HISTORY_DAYS } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DB_FILE = path.join(__dirname, '..', 'data', 'db.json');
const DB_FILE = process.env.DATA_FILE ? path.resolve(process.env.DATA_FILE) : DEFAULT_DB_FILE;
const DEMO_SEED_ENABLED = process.env.DEMO_SEED !== 'false';
const DB_VERSION = 3;
const SESSION_DAYS = 30;
const MAX_RANGE_DAYS = 4000;

export const RECURRENCES = ['none', 'daily', 'weekly', 'monthly', 'yearly'];

/**
 * Database layout (version 3):
 * {
 *   version: 3,
 *   demo: { date, tasks, series },       // the tutorial / sample data, never a real account
 *   users: [{ id, email, name, ..., tasks, series }],  // every account starts empty
 *   sessions: [{ token, userId, createdAt, expiresAt }]
 * }
 * Older databases (version 2 = single-user tasks, version 1 = tasks + moments) are
 * migrated: their tasks are kept as the tutorial data and no real account is created.
 */
let db = null;

function localLoginEnabled() {
  if (process.env.ALLOW_LOCAL_LOGIN === 'true') return true;
  if (process.env.ALLOW_LOCAL_LOGIN === 'false') return false;
  return process.env.NODE_ENV !== 'production';
}

function googleClientIds() {
  return String(process.env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

function normalizeTask(task) {
  return {
    ...task,
    recurrence: RECURRENCES.includes(task.recurrence) ? task.recurrence : 'none',
    seriesId: task.seriesId ?? null,
  };
}

function normalizeUser(user) {
  return {
    id: user.id ?? `usr_${randomUUID()}`,
    email: user.email ?? '',
    name: user.name ?? 'Friend',
    picture: user.picture ?? null,
    provider: user.provider ?? 'google',
    googleSub: user.googleSub ?? null,
    createdAt: user.createdAt ?? new Date().toISOString(),
    tasks: Array.isArray(user.tasks) ? user.tasks.map(normalizeTask) : [],
    series: Array.isArray(user.series) ? user.series : [],
  };
}

function buildDemo(today, now = new Date()) {
  if (!DEMO_SEED_ENABLED) {
    return { date: today, tasks: [], series: [] };
  }

  return {
    date: today,
    tasks: [...buildDemoHistory(today), ...buildDemoTasks(today, now)].map(normalizeTask),
    series: [],
  };
}

function freshDb(now = new Date()) {
  return {
    version: DB_VERSION,
    demo: buildDemo(toISODate(now), now),
    users: [],
    sessions: [],
  };
}

function pruneSessions() {
  if (!db || !Array.isArray(db.sessions)) return false;
  const now = Date.now();
  const kept = db.sessions.filter((session) => session.expiresAt > now);
  const changed = kept.length !== db.sessions.length;
  db.sessions = kept;
  return changed;
}

function persist() {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const tempFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

/** The tutorial data always matches "today" so the sample streak stays 35 days. */
function ensureDemoFresh() {
  const today = toISODate();
  if (!db.demo || db.demo.date !== today) {
    db.demo = buildDemo(today);
    persist();
    return true;
  }
  return false;
}

export function initStore() {
  const today = toISODate();

  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`Could not parse ${DB_FILE}: ${error.message}. Delete the file to reseed the demo data.`);
    }

    if (
      parsed?.version === DB_VERSION &&
      parsed.demo &&
      Array.isArray(parsed.demo.tasks) &&
      Array.isArray(parsed.users) &&
      Array.isArray(parsed.sessions)
    ) {
      db = {
        version: DB_VERSION,
        demo: {
          date: parsed.demo.date || today,
          tasks: parsed.demo.tasks.map(normalizeTask),
          series: Array.isArray(parsed.demo.series) ? parsed.demo.series : [],
        },
        users: parsed.users.map(normalizeUser),
        sessions: parsed.sessions,
      };
    } else if (parsed?.version === 2 && Array.isArray(parsed.tasks)) {
      // Version 2 was a single-user demo database: keep those tasks as the tutorial.
      db = {
        version: DB_VERSION,
        demo: { date: today, tasks: parsed.tasks.map(normalizeTask), series: [] },
        users: [],
        sessions: [],
      };
      persist();
    } else {
      // Unknown / much older schema (e.g. version 1 with moments): start fresh.
      db = freshDb();
      persist();
    }

    if (pruneSessions()) persist();
  } else {
    db = freshDb();
    persist();
  }

  ensureDemoFresh();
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

export function isLocalLoginEnabled() {
  return localLoginEnabled();
}

export function getAuthConfig() {
  const ids = googleClientIds();
  return {
    googleEnabled: ids.length > 0,
    googleClientId: ids[0] ?? null,
    localLoginEnabled: localLoginEnabled(),
  };
}

// ---------------------------------------------------------------------------
// Scopes: the tutorial (demo) or one signed-in user
// ---------------------------------------------------------------------------

export function getDemoScope() {
  ensureDemoFresh();
  const store = getDb();
  return { isDemo: true, data: store.demo };
}

export function getUserScope(user) {
  return { isDemo: false, data: user };
}

// ---------------------------------------------------------------------------
// Accounts + sessions
// ---------------------------------------------------------------------------

export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture ?? null,
    provider: user.provider,
    createdAt: user.createdAt,
  };
}

function createSession(userId) {
  const store = getDb();
  pruneSessions();
  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  store.sessions.push({
    token,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
  persist();
  return token;
}

export function getUserByToken(token) {
  if (!token) return null;
  const store = getDb();
  if (pruneSessions()) persist();
  const session = store.sessions.find((item) => item.token === token);
  if (!session) return null;
  return store.users.find((user) => user.id === session.userId) ?? null;
}

export function signOutWithToken(token) {
  const store = getDb();
  const before = store.sessions.length;
  store.sessions = store.sessions.filter((session) => session.token !== token);
  if (store.sessions.length !== before) persist();
}

export function signInLocal({ email, name }) {
  const store = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = (name || '').trim().replace(/\s+/g, ' ') || cleanEmail.split('@')[0];

  let user = store.users.find(
    (item) => item.provider === 'local' && item.email.toLowerCase() === cleanEmail,
  );
  let created = false;

  if (!user) {
    user = normalizeUser({
      id: `usr_${randomUUID()}`,
      email: cleanEmail,
      name: cleanName,
      picture: null,
      provider: 'local',
      googleSub: null,
      createdAt: new Date().toISOString(),
      tasks: [],
      series: [],
    });
    store.users.push(user);
    created = true;
  }

  const token = createSession(user.id);
  return { token, user, created };
}

/**
 * Verifies a Google ID token with Google's tokeninfo endpoint, then finds or
 * creates the matching account. Accounts are always created with zero tasks.
 */
export async function signInWithGoogle(idToken) {
  const allowed = googleClientIds();
  if (allowed.length === 0) {
    const error = new Error('Google sign-in is not configured on the server. Set GOOGLE_CLIENT_ID or use local sign-in.');
    error.status = 503;
    throw error;
  }

  let payload;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
    if (!response.ok) throw new Error(`Google answered ${response.status}`);
    payload = await response.json();
  } catch {
    const error = new Error('Google could not verify this sign-in. Please try again.');
    error.status = 401;
    throw error;
  }

  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const validAudience = audiences.some((aud) => allowed.includes(aud));
  const validIssuer = payload.iss === 'accounts.google.com' || payload.iss === 'https://accounts.google.com';
  const validExpiry = Number(payload.exp) * 1000 > Date.now();
  const emailVerified = payload.email_verified === true || payload.email_verified === 'true';

  if (!payload.sub || !payload.email || !validAudience || !validIssuer || !validExpiry || !emailVerified) {
    const error = new Error('Google returned an account that could not be accepted. Check the OAuth client ID configuration.');
    error.status = 401;
    throw error;
  }

  const store = getDb();
  let user = store.users.find((item) => item.googleSub === payload.sub);
  let created = false;

  if (!user) {
    user = normalizeUser({
      id: `usr_${randomUUID()}`,
      email: String(payload.email).toLowerCase(),
      name: String(payload.name || String(payload.email).split('@')[0]).slice(0, 80),
      picture: payload.picture || null,
      provider: 'google',
      googleSub: String(payload.sub),
      createdAt: new Date().toISOString(),
      tasks: [],
      series: [],
    });
    store.users.push(user);
    created = true;
  } else {
    // Keep the profile fresh on every login.
    user.email = String(payload.email).toLowerCase();
    if (payload.name) user.name = String(payload.name).slice(0, 80);
    if (payload.picture) user.picture = payload.picture;
    persist();
  }

  const token = createSession(user.id);
  return { token, user, created };
}

export function getAccountOverview(user) {
  const store = getDb();
  const fresh = store.users.find((item) => item.id === user.id) ?? user;
  const streak = getStreak(getUserScope(fresh));
  const completedTasks = fresh.tasks.filter((task) => task.completed).length;
  return {
    user: publicUser(fresh),
    stats: {
      totalTasks: fresh.tasks.length,
      completedTasks,
      openTasks: fresh.tasks.length - completedTasks,
      seriesCount: fresh.series.length,
      currentStreak: streak.currentStreak,
      bestStreak: streak.bestStreak,
    },
  };
}

/** Wipes every task and repeating plan from one account. The account itself stays. */
export function resetAccount(user) {
  const data = user.data;
  const removedTasks = data.tasks.length;
  const removedSeries = data.series.length;
  data.tasks = [];
  data.series = [];
  persist();
  return { removedTasks, removedSeries };
}

// ---------------------------------------------------------------------------
// Recurring plans
// ---------------------------------------------------------------------------

function partsOf(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function weekdayOf(iso) {
  const { year, month, day } = partsOf(iso);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Does a repeating plan land on this calendar day?
 *  - daily: every day from startDate
 *  - weekly: the same weekday as startDate
 *  - monthly: the same day-of-month (clamped to the last day of shorter months)
 *  - yearly: the same month + day (Feb 29 falls on Feb 28 in non-leap years)
 */
export function matchesRecurrence(series, date) {
  if (date < series.startDate) return false;

  const start = partsOf(series.startDate);
  const target = partsOf(date);

  switch (series.recurrence) {
    case 'daily':
      return true;
    case 'weekly':
      return weekdayOf(date) === weekdayOf(series.startDate);
    case 'monthly': {
      const targetDay = Math.min(start.day, daysInMonth(target.year, target.month));
      return target.day === targetDay;
    }
    case 'yearly': {
      const targetDay = Math.min(start.day, daysInMonth(target.year, target.month));
      return target.month === start.month && target.day === targetDay;
    }
    default:
      return false;
  }
}

function buildInstance(series, date, createdAt) {
  return {
    id: randomUUID(),
    title: series.title,
    durationMin: series.durationMin,
    important: Boolean(series.important),
    completed: false,
    completedAt: null,
    date,
    createdAt: createdAt ?? new Date().toISOString(),
    recurrence: series.recurrence,
    seriesId: series.id,
  };
}

function ensureInstanceOn(scope, date) {
  const data = scope.data;
  if (!data.series || data.series.length === 0) return false;
  let changed = false;

  for (const series of data.series) {
    if (series.recurrence === 'none') continue;
    if (!matchesRecurrence(series, date)) continue;
    const exists = data.tasks.some((task) => task.seriesId === series.id && task.date === date);
    if (exists) continue;
    data.tasks.push(buildInstance(series, date, series.createdAt));
    changed = true;
  }

  return changed;
}

function ensureInstancesInRange(scope, from, to) {
  const data = scope.data;
  if (!data.series || data.series.length === 0) return false;
  if (from > to) return false;
  let changed = false;

  for (const series of data.series) {
    if (series.recurrence === 'none') continue;
    const start = series.startDate > from ? series.startDate : from;
    if (start > to) continue;

    const existing = new Set(
      data.tasks.filter((task) => task.seriesId === series.id).map((task) => task.date),
    );

    let date = start;
    for (let guard = 0; date <= to && guard < MAX_RANGE_DAYS; guard += 1) {
      if (!existing.has(date) && matchesRecurrence(series, date)) {
        data.tasks.push(buildInstance(series, date, series.createdAt));
        existing.add(date);
        changed = true;
      }
      date = addDaysISO(date, 1);
    }
  }

  return changed;
}

function ensureSeriesThroughToday(scope) {
  const data = scope.data;
  if (!data.series || data.series.length === 0) return false;
  const today = toISODate();
  let changed = false;

  for (const series of data.series) {
    if (series.recurrence === 'none' || series.startDate > today) continue;
    if (ensureInstancesInRange(scope, series.startDate, today)) changed = true;
  }

  return changed;
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => {
    const completionOrder = Number(a.completed) - Number(b.completed);
    if (completionOrder !== 0) return completionOrder;

    const createdOrder = String(a.createdAt).localeCompare(String(b.createdAt));
    if (createdOrder !== 0) return createdOrder;

    return String(a.id).localeCompare(String(b.id));
  });
}

export function listTasks(scope, { date, from, to } = {}) {
  const data = scope.data;
  let changed = false;

  if (date) {
    changed = ensureInstanceOn(scope, date);
  } else if (from && to) {
    changed = ensureInstancesInRange(scope, from, to);
  } else {
    changed = ensureSeriesThroughToday(scope);
  }

  if (changed) persist();

  if (date) {
    return sortTasks(data.tasks.filter((task) => task.date === date));
  }

  if (from && to) {
    return sortTasks(data.tasks.filter((task) => task.date >= from && task.date <= to));
  }

  return sortTasks(data.tasks);
}

export function getTask(scope, id) {
  return scope.data.tasks.find((task) => task.id === id) ?? null;
}

export function createTask(scope, { title, durationMin, important, date, recurrence = 'none' }) {
  const data = scope.data;
  const now = new Date().toISOString();
  const kind = RECURRENCES.includes(recurrence) ? recurrence : 'none';

  if (kind === 'none') {
    const task = {
      id: randomUUID(),
      title,
      durationMin,
      important: Boolean(important),
      completed: false,
      completedAt: null,
      date,
      createdAt: now,
      recurrence: 'none',
      seriesId: null,
    };
    data.tasks.push(task);
    persist();
    return { task, series: null };
  }

  const series = {
    id: `ser_${randomUUID()}`,
    title,
    durationMin,
    important: Boolean(important),
    recurrence: kind,
    startDate: date,
    createdAt: now,
  };
  data.series.push(series);
  ensureInstanceOn(scope, date);
  const task = data.tasks.find((item) => item.seriesId === series.id && item.date === date);
  persist();
  return { task, series };
}

export function updateTask(scope, id, patch) {
  const task = scope.data.tasks.find((item) => item.id === id);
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

  persist();
  return task;
}

export function deleteTask(scope, id) {
  const tasks = scope.data.tasks;
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;

  tasks.splice(index, 1);
  persist();
  return true;
}

// ---------------------------------------------------------------------------
// Repeating plans (series)
// ---------------------------------------------------------------------------

export function listSeries(scope) {
  return scope.data.series.map((series) => {
    const instances = scope.data.tasks.filter((task) => task.seriesId === series.id);
    return {
      ...series,
      plannedCount: instances.length,
      completedCount: instances.filter((task) => task.completed).length,
    };
  });
}

export function deleteSeries(scope, id) {
  const data = scope.data;
  const index = data.series.findIndex((series) => series.id === id);
  if (index === -1) return false;

  data.series.splice(index, 1);
  data.tasks = data.tasks.filter((task) => task.seriesId !== id);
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
export function getStreak(scope) {
  const data = scope.data;
  const today = toISODate();
  if (ensureSeriesThroughToday(scope)) persist();

  const totals = new Map();
  let earliest = null;

  for (const task of data.tasks) {
    if (task.date > today) continue; // future plans don't affect the streak yet
    if (earliest === null || task.date < earliest) earliest = task.date;
    const entry = totals.get(task.date) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (task.completed) entry.completed += 1;
    totals.set(task.date, entry);
  }

  // A brand-new (or freshly reset) account has no tracked days yet.
  if (earliest === null) {
    return { today, currentStreak: 0, bestStreak: 0, days: [] };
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

// ---------------------------------------------------------------------------
// Development reset (tutorial data)
// ---------------------------------------------------------------------------

/**
 * Restores the tutorial data. With { all: true } it also removes every account
 * and session, which is handy for a clean local demo / automated tests.
 */
export function resetStore({ all = false } = {}) {
  const today = toISODate();
  getDb().demo = buildDemo(today);
  if (all) {
    db.users = [];
    db.sessions = [];
  }
  persist();
  return getStreak(getDemoScope());
}

export { DEMO_HISTORY_DAYS };
