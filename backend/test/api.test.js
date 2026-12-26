import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

// Configure the store BEFORE importing it (DATA_FILE is read at module load).
const dataFile = path.join(os.tmpdir(), `task-streak-test-${process.pid}-${Date.now()}.json`);
process.env.DATA_FILE = dataFile;
process.env.LOG_REQUESTS = 'false';
process.env.ALLOW_LOCAL_LOGIN = 'true';
delete process.env.GOOGLE_CLIENT_ID;

const { createApp } = await import('../src/app.js');
const { initStore, signInWithGoogle } = await import('../src/store.js');
initStore();

function localISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

function findLeapYear(fromYear) {
  let year = fromYear;
  while (!((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) year += 1;
  return year;
}

const server = createApp().listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

async function api(pathname, { method = 'GET', token, body } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return { status: response.status, body: parsed };
}

test('Task Streak API: tutorial data, accounts, reset and repeating tasks', async (t) => {
  const now = new Date();
  const today = localISO(now);
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const nextYear = now.getFullYear() + 4;
  const monthYear = nextYear + 1;
  const leapYear = findLeapYear(now.getFullYear() + 5);

  let demoStreak;
  let token;
  let userId;

  await t.test('tutorial data is served without a login and keeps the 35-day demo streak', async () => {
    const tasks = await api(`/api/tasks?date=${today}`);
    assert.equal(tasks.status, 200);
    assert.equal(tasks.body.scope, 'tutorial');
    assert.equal(tasks.body.summary.total, 10);
    assert.equal(tasks.body.summary.completed, 7);
    assert.equal(tasks.body.summary.percent, 70);
    assert.ok(tasks.body.tasks.every((task) => task.recurrence === 'none' && task.seriesId === null));

    demoStreak = await api('/api/streak');
    assert.equal(demoStreak.status, 200);
    assert.equal(demoStreak.body.today, today);
    assert.equal(demoStreak.body.currentStreak, 35);
    assert.equal(demoStreak.body.bestStreak, 35);
    assert.equal(demoStreak.body.days.length, 50);
    const counts = {};
    for (const day of demoStreak.body.days) counts[day.status] = (counts[day.status] ?? 0) + 1;
    assert.deepEqual(counts, { done: 39, partial: 8, missed: 3 });
  });

  await t.test('auth config reports local login on and Google off with no client id', async () => {
    const config = await api('/api/auth/config');
    assert.equal(config.status, 200);
    assert.equal(config.body.localLoginEnabled, true);
    assert.equal(config.body.googleEnabled, false);
    assert.equal(config.body.googleClientId, null);

    const google = await api('/api/auth/google', { method: 'POST', body: { idToken: 'fake-token' } });
    assert.equal(google.status, 503);
  });

  await t.test('local sign-in validates its input and creates an empty account', async () => {
    const bad = await api('/api/auth/local', { method: 'POST', body: { email: 'not-an-email' } });
    assert.equal(bad.status, 400);

    const signIn = await api('/api/auth/local', {
      method: 'POST',
      body: { email: 'New.User@Example.com', name: 'New User' },
    });
    assert.equal(signIn.status, 200);
    assert.equal(signIn.body.created, true);
    assert.equal(signIn.body.user.email, 'new.user@example.com');
    assert.equal(signIn.body.user.name, 'New User');
    assert.equal(signIn.body.user.provider, 'local');
    assert.ok(signIn.body.token.length >= 40);
    token = signIn.body.token;
    userId = signIn.body.user.id;

    const day = await api(`/api/tasks?date=${today}`, { token });
    assert.equal(day.status, 200);
    assert.equal(day.body.scope, 'account');
    assert.equal(day.body.summary.total, 0);
    assert.deepEqual(day.body.tasks, []);

    const streak = await api('/api/streak', { token });
    assert.equal(streak.status, 200);
    assert.deepEqual(streak.body, { today, currentStreak: 0, bestStreak: 0, days: [] });

    const me = await api('/api/auth/me', { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.id, userId);

    const overview = await api('/api/account/overview', { token });
    assert.equal(overview.status, 200);
    assert.deepEqual(overview.body.stats, {
      totalTasks: 0,
      completedTasks: 0,
      openTasks: 0,
      seriesCount: 0,
      currentStreak: 0,
      bestStreak: 0,
    });

    assert.equal((await api('/api/auth/me')).status, 401);
    assert.equal((await api('/api/auth/me', { token: 'nope' })).status, 401);
    assert.equal((await api('/api/tasks', { token: 'nope' })).status, 401);
    assert.equal((await api('/api/account/reset', { method: 'POST', body: {} })).status, 401);
  });

  await t.test('one-off task starts at zero and builds a streak once completed', async () => {
    const created = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: '  Write   the plan ', durationMin: 30, date: today },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.task.title, 'Write the plan');
    assert.equal(created.body.task.recurrence, 'none');
    assert.equal(created.body.task.seriesId, null);
    assert.equal(created.body.series, undefined);

    let streak = await api('/api/streak', { token });
    assert.equal(streak.body.currentStreak, 0);
    assert.equal(streak.body.bestStreak, 0);
    assert.equal(streak.body.days.length, 1);
    assert.equal(streak.body.days[0].status, 'partial');
    assert.equal(streak.body.days[0].percent, 0);

    const done = await api(`/api/tasks/${created.body.task.id}`, {
      method: 'PATCH',
      token,
      body: { completed: true },
    });
    assert.equal(done.status, 200);
    assert.equal(done.body.task.completed, true);

    streak = await api('/api/streak', { token });
    assert.equal(streak.body.currentStreak, 1);
    assert.equal(streak.body.bestStreak, 1);
    assert.equal(streak.body.days[0].status, 'done');
    assert.equal(streak.body.days[0].percent, 100);
  });

  await t.test('daily repeating task appears on every day and tracks completion per day', async () => {
    const created = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: 'Drink water', durationMin: 5, date: today, recurrence: 'daily' },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.task.date, today);
    assert.equal(created.body.task.recurrence, 'daily');
    assert.equal(created.body.series.recurrence, 'daily');
    assert.equal(created.body.task.seriesId, created.body.series.id);
    const seriesId = created.body.series.id;
    const todayInstance = created.body.task;

    const before = await api(`/api/tasks?date=${yesterday}`, { token });
    assert.equal(before.body.tasks.filter((task) => task.seriesId === seriesId).length, 0);

    const tomorrowRes = await api(`/api/tasks?date=${tomorrow}`, { token });
    assert.equal(tomorrowRes.body.tasks.length, 1);
    assert.equal(tomorrowRes.body.tasks[0].title, 'Drink water');
    assert.equal(tomorrowRes.body.tasks[0].date, tomorrow);
    assert.equal(tomorrowRes.body.tasks[0].completed, false);
    assert.notEqual(tomorrowRes.body.tasks[0].id, todayInstance.id);

    const range = await api(`/api/tasks?from=${today}&to=${addDays(today, 6)}`, { token });
    const waterDays = range.body.tasks.filter((task) => task.seriesId === seriesId);
    assert.equal(waterDays.length, 7);
    assert.deepEqual(waterDays.map((task) => task.date).sort(), [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(today, n)));

    // Completing today's copy must not complete tomorrow's.
    const completed = await api(`/api/tasks/${todayInstance.id}`, {
      method: 'PATCH',
      token,
      body: { completed: true },
    });
    assert.equal(completed.status, 200);
    const nextDay = await api(`/api/tasks?date=${tomorrow}`, { token });
    assert.equal(nextDay.body.tasks[0].completed, false);

    // Streak for today is green (2/2) but only today exists in history.
    const streak = await api('/api/streak', { token });
    assert.equal(streak.body.days[0].total, 2);
    assert.equal(streak.body.days[0].completed, 2);
    assert.equal(streak.body.days[0].status, 'done');
    assert.equal(streak.body.currentStreak, 1);
    assert.equal(streak.body.bestStreak, 1);

    // A repeating instance cannot be moved to another day.
    const move = await api(`/api/tasks/${tomorrowRes.body.tasks[0].id}`, {
      method: 'PATCH',
      token,
      body: { date: addDays(tomorrow, 1) },
    });
    assert.equal(move.status, 400);

    const badRecurrence = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: 'Hourly thing', durationMin: 5, date: today, recurrence: 'hourly' },
    });
    assert.equal(badRecurrence.status, 400);
  });

  await t.test('weekly, monthly and yearly repeats land on the right calendar days', async () => {
    const weekly = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: 'Weekly review', durationMin: 20, date: today, recurrence: 'weekly' },
    });
    assert.equal(weekly.status, 201);
    assert.equal(weekly.body.series.recurrence, 'weekly');

    const weekLater = await api(`/api/tasks?date=${addDays(today, 7)}`, { token });
    assert.ok(weekLater.body.tasks.some((task) => task.title === 'Weekly review' && task.seriesId === weekly.body.series.id));
    const notWeekly = await api(`/api/tasks?date=${addDays(today, 3)}`, { token });
    assert.ok(!notWeekly.body.tasks.some((task) => task.seriesId === weekly.body.series.id));

    const monthlyStart = `${monthYear}-01-31`;
    const monthly = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: 'Pay rent', durationMin: 10, date: monthlyStart, recurrence: 'monthly' },
    });
    assert.equal(monthly.status, 201);
    const monthSeries = monthly.body.series.id;

    for (const [date, shouldExist] of [
      [`${monthYear}-01-31`, true],
      [`${monthYear}-02-28`, true], // clamped to the last day of February
      [`${monthYear}-02-27`, false],
      [`${monthYear}-03-31`, true],
      [`${monthYear}-03-30`, false],
      [`${monthYear}-04-30`, true], // clamped to the last day of April
    ]) {
      const res = await api(`/api/tasks?date=${date}`, { token });
      assert.equal(res.body.tasks.some((task) => task.seriesId === monthSeries), shouldExist, `monthly on ${date}`);
    }

    const yearlyStart = `${leapYear}-02-29`;
    const yearly = await api('/api/tasks', {
      method: 'POST',
      token,
      body: { title: 'Leap day review', durationMin: 60, date: yearlyStart, recurrence: 'yearly' },
    });
    assert.equal(yearly.status, 201);
    const yearSeries = yearly.body.series.id;

    for (const [date, shouldExist] of [
      [`${leapYear}-02-29`, true],
      [`${leapYear}-03-01`, false],
      [`${leapYear + 1}-02-28`, true], // Feb 29 -> Feb 28 in a non-leap year
      [`${leapYear + 1}-03-01`, false],
      [`${leapYear + 2}-02-28`, true],
    ]) {
      const res = await api(`/api/tasks?date=${date}`, { token });
      assert.equal(res.body.tasks.some((task) => task.seriesId === yearSeries), shouldExist, `yearly on ${date}`);
    }

    const series = await api('/api/series', { token });
    assert.equal(series.status, 200);
    assert.equal(series.body.series.length, 4);
    const daily = series.body.series.find((item) => item.title === 'Drink water');
    assert.equal(daily.completedCount, 1);
    assert.ok(daily.plannedCount >= 8, `expected at least 8 daily instances, got ${daily.plannedCount}`);
    assert.equal(series.body.series.find((item) => item.title === 'Pay rent').startDate, monthlyStart);

    const tutorialSeries = await api('/api/series');
    assert.equal(tutorialSeries.status, 200);
    assert.deepEqual(tutorialSeries.body.series, []);
  });

  await t.test('deleting a repeating plan stops all of its occurrences', async () => {
    const series = await api('/api/series', { token });
    const weekly = series.body.series.find((item) => item.title === 'Weekly review');
    const removed = await api(`/api/series/${weekly.id}`, { method: 'DELETE', token });
    assert.equal(removed.status, 204);

    const weekLater = await api(`/api/tasks?date=${addDays(today, 7)}`, { token });
    assert.ok(!weekLater.body.tasks.some((task) => task.seriesId === weekly.id));
    assert.equal((await api(`/api/series/${weekly.id}`, { method: 'DELETE', token })).status, 404);
  });

  await t.test('account reset wipes the user data to zero without touching the tutorial or the login', async () => {
    const before = await api('/api/account/overview', { token });
    assert.equal(before.body.stats.seriesCount, 3);
    assert.ok(before.body.stats.totalTasks > 0);

    const reset = await api('/api/account/reset', { method: 'POST', token, body: {} });
    assert.equal(reset.status, 200);
    assert.equal(reset.body.ok, true);
    assert.ok(reset.body.removed.removedTasks > 0);
    assert.equal(reset.body.removed.removedSeries, 3);
    assert.deepEqual(reset.body.overview.stats, {
      totalTasks: 0,
      completedTasks: 0,
      openTasks: 0,
      seriesCount: 0,
      currentStreak: 0,
      bestStreak: 0,
    });

    assert.equal((await api(`/api/tasks?date=${today}`, { token })).body.summary.total, 0);
    assert.deepEqual((await api('/api/series', { token })).body.series, []);
    assert.deepEqual((await api('/api/streak', { token })).body, {
      today,
      currentStreak: 0,
      bestStreak: 0,
      days: [],
    });

    // Signing in again with the same email returns the same, still-empty account.
    const again = await api('/api/auth/local', {
      method: 'POST',
      body: { email: 'new.user@example.com', name: 'New User' },
    });
    assert.equal(again.status, 200);
    assert.equal(again.body.created, false);
    assert.equal(again.body.user.id, userId);
    assert.equal((await api(`/api/tasks?date=${today}`, { token: again.body.token })).body.summary.total, 0);

    // The tutorial data was never affected by the account's changes or reset.
    const demoAgain = await api('/api/streak');
    assert.equal(demoAgain.body.currentStreak, 35);
    assert.equal(demoAgain.body.bestStreak, 35);
    assert.equal(demoAgain.body.days.length, 50);
  });

  await t.test('logout invalidates only that session token', async () => {
    const loginA = await api('/api/auth/local', { method: 'POST', body: { email: 'second@example.com' } });
    const loginB = await api('/api/auth/local', { method: 'POST', body: { email: 'second@example.com' } });
    assert.equal(loginA.body.created, true);
    assert.equal(loginB.body.created, false);
    assert.equal(loginA.body.user.id, loginB.body.user.id);

    const out = await api('/api/auth/logout', { method: 'POST', token: loginA.body.token, body: {} });
    assert.equal(out.status, 200);
    assert.equal((await api('/api/auth/me', { token: loginA.body.token })).status, 401);
    assert.equal((await api('/api/auth/me', { token: loginB.body.token })).status, 200);
  });

  await t.test('tutorial edits work and the dev reset restores the sample (optionally wiping accounts)', async () => {
    const created = await api('/api/tasks', {
      method: 'POST',
      body: { title: 'Tutorial extra task', durationMin: 15, date: today },
    });
    assert.equal(created.status, 201);
    assert.equal((await api(`/api/tasks?date=${today}`)).body.summary.total, 11);

    const restored = await api('/api/dev/reset', { method: 'POST', body: {} });
    assert.equal(restored.status, 200);
    assert.equal(restored.body.streak.currentStreak, 35);
    assert.equal((await api(`/api/tasks?date=${today}`)).body.summary.total, 10);
    assert.equal((await api('/api/auth/me', { token })).status, 200);

    const wipe = await api('/api/dev/reset', { method: 'POST', body: { all: true } });
    assert.equal(wipe.status, 200);
    assert.equal(wipe.body.streak.currentStreak, 35);
    assert.equal((await api('/api/auth/me', { token })).status, 401);

    const fresh = await api('/api/auth/local', {
      method: 'POST',
      body: { email: 'new.user@example.com', name: 'New User' },
    });
    assert.equal(fresh.body.created, true);
    assert.notEqual(fresh.body.user.id, userId);
    assert.equal((await api(`/api/tasks?date=${today}`, { token: fresh.body.token })).body.summary.total, 0);
  });
});

test('Google sign-in verifies the ID token, creates an empty account and reuses it on the next login', async () => {
  const clientId = 'task-streak-test.apps.googleusercontent.com';
  process.env.GOOGLE_CLIENT_ID = clientId;
  const realFetch = globalThis.fetch;
  let tokenInfo = null;
  let tokenInfoCalls = 0;

  globalThis.fetch = async (url) => {
    assert.ok(String(url).startsWith('https://oauth2.googleapis.com/tokeninfo?id_token='));
    tokenInfoCalls += 1;
    return { ok: true, status: 200, json: async () => tokenInfo };
  };

  const validPayload = () => ({
    aud: clientId,
    iss: 'https://accounts.google.com',
    sub: 'google-sub-1234567890',
    email: 'Google.User@Gmail.com',
    email_verified: 'true',
    name: 'Google User',
    picture: 'https://example.com/avatar.png',
    exp: String(Math.floor(Date.now() / 1000) + 3600),
  });

  try {
    tokenInfo = validPayload();
    const first = await signInWithGoogle('fake-id-token');
    assert.equal(first.created, true);
    assert.equal(first.user.provider, 'google');
    assert.equal(first.user.googleSub, 'google-sub-1234567890');
    assert.equal(first.user.email, 'google.user@gmail.com');
    assert.equal(first.user.name, 'Google User');
    assert.equal(first.user.picture, 'https://example.com/avatar.png');
    assert.ok(first.token.length >= 40);
    assert.equal(first.user.tasks.length, 0);
    assert.equal(first.user.series.length, 0);

    // The same Google account signs in again: same account, still empty, no duplicate.
    tokenInfo = { ...validPayload(), name: 'Google User Updated' };
    const second = await signInWithGoogle('fake-id-token');
    assert.equal(second.created, false);
    assert.equal(second.user.id, first.user.id);
    assert.equal(second.user.name, 'Google User Updated');
    assert.notEqual(second.token, first.token);
    assert.equal(tokenInfoCalls, 2);

    // Wrong audience, unverified email, expired token or bad issuer are all rejected.
    for (const bad of [
      { ...validPayload(), aud: 'someone-elses-client-id' },
      { ...validPayload(), email_verified: 'false' },
      { ...validPayload(), exp: String(Math.floor(Date.now() / 1000) - 60) },
      { ...validPayload(), iss: 'https://evil.example.com' },
      { ...validPayload(), sub: '' },
    ]) {
      tokenInfo = bad;
      await assert.rejects(() => signInWithGoogle('fake-id-token'), (error) => error.status === 401);
    }
    assert.equal(tokenInfoCalls, 7);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.GOOGLE_CLIENT_ID;
  }
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(dataFile, { force: true });
});
