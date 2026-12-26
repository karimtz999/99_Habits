import cors from 'cors';
import express from 'express';

import { isValidISODate, toISODate } from './dates.js';
import {
  RECURRENCES,
  createTask,
  deleteSeries,
  deleteTask,
  getAccountOverview,
  getAuthConfig,
  getDemoScope,
  getStreak,
  getTask,
  getUserByToken,
  getUserScope,
  isLocalLoginEnabled,
  listSeries,
  listTasks,
  publicUser,
  resetAccount,
  resetStore,
  signInLocal,
  signInWithGoogle,
  signOutWithToken,
  updateTask,
} from './store.js';

const TITLE_MAX_LENGTH = 140;
const DURATION_MIN = 1;
const DURATION_MAX = 600;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function summarize(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const minutesPlanned = tasks.reduce((sum, task) => sum + task.durationMin, 0);
  const minutesCompleted = tasks
    .filter((task) => task.completed)
    .reduce((sum, task) => sum + task.durationMin, 0);

  return {
    total,
    completed,
    remaining: total - completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    minutesPlanned,
    minutesCompleted,
  };
}

function cleanTitle(value) {
  return value.trim().replace(/\s+/g, ' ');
}

/**
 * Validates a create (partial=false) or update (partial=true) payload.
 * Returns the cleaned fields and a list of human-readable errors.
 */
function parseTaskPayload(body, { partial = false } = {}) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const output = {};
  const errors = [];
  let recognizedFields = 0;

  const wantsTitle = !partial || input.title !== undefined;
  if (wantsTitle) {
    if (partial) recognizedFields += 1;
    if (typeof input.title !== 'string' || cleanTitle(input.title).length === 0) {
      errors.push('title is required and must be a non-empty string');
    } else if (cleanTitle(input.title).length > TITLE_MAX_LENGTH) {
      errors.push(`title must be ${TITLE_MAX_LENGTH} characters or fewer`);
    } else {
      output.title = cleanTitle(input.title);
    }
  }

  if (input.durationMin !== undefined) {
    recognizedFields += 1;
    if (
      !Number.isInteger(input.durationMin) ||
      input.durationMin < DURATION_MIN ||
      input.durationMin > DURATION_MAX
    ) {
      errors.push(`durationMin must be a whole number between ${DURATION_MIN} and ${DURATION_MAX}`);
    } else {
      output.durationMin = input.durationMin;
    }
  } else if (!partial) {
    errors.push('durationMin is required');
  }

  if (input.important !== undefined) {
    recognizedFields += 1;
    if (typeof input.important !== 'boolean') {
      errors.push('important must be true or false');
    } else {
      output.important = input.important;
    }
  } else if (!partial) {
    output.important = false;
  }

  const wantsDate = !partial || input.date !== undefined;
  if (wantsDate) {
    if (partial) recognizedFields += 1;
    if (!isValidISODate(input.date)) {
      errors.push('date is required and must look like YYYY-MM-DD');
    } else {
      output.date = input.date;
    }
  }

  if (!partial && input.recurrence !== undefined) {
    if (!RECURRENCES.includes(input.recurrence)) {
      errors.push(`recurrence must be one of: ${RECURRENCES.join(', ')}`);
    } else {
      output.recurrence = input.recurrence;
    }
  } else if (!partial) {
    output.recurrence = 'none';
  }

  if (partial && input.recurrence !== undefined) {
    errors.push('recurrence cannot be changed on an existing task; stop the repeating plan and create a new one');
  }

  if (partial && input.completed !== undefined) {
    recognizedFields += 1;
    if (typeof input.completed !== 'boolean') {
      errors.push('completed must be true or false');
    } else {
      output.completed = input.completed;
    }
  }

  if (partial && recognizedFields === 0 && input.recurrence === undefined) {
    errors.push('no supported fields were provided (title, durationMin, important, completed, date)');
  }

  return { output, errors };
}

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Every task / streak request runs either for one signed-in account (valid
 * Bearer token) or for the shared tutorial data (no Authorization header).
 */
function attachScope(req, res, next) {
  const header = req.headers.authorization;
  if (!header) {
    req.scope = getDemoScope();
    req.user = null;
    req.token = null;
    return next();
  }

  const match = /^Bearer\s+(.+)$/i.exec(String(header).trim());
  if (!match) {
    return res.status(401).json({ error: 'Invalid Authorization header' });
  }

  const user = getUserByToken(match[1]);
  if (!user) {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }

  req.user = user;
  req.token = match[1];
  req.scope = getUserScope(user);
  return next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Sign in to use your account.' });
  }
  return next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));

  if (process.env.LOG_REQUESTS !== 'false') {
    app.use((req, res, next) => {
      const startedAt = Date.now();
      res.on('finish', () => {
        const ms = Date.now() - startedAt;
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
      });
      next();
    });
  }

  app.get('/', (req, res) => {
    res.json({
      name: 'task-management-api',
      status: 'ok',
      today: toISODate(),
      endpoints: [
        'GET /api/health',
        'GET /api/auth/config',
        'POST /api/auth/google',
        'POST /api/auth/local',
        'GET /api/auth/me',
        'POST /api/auth/logout',
        'GET /api/account/overview',
        'POST /api/account/reset',
        'GET /api/tasks?date=YYYY-MM-DD',
        'GET /api/tasks?from=YYYY-MM-DD&to=YYYY-MM-DD',
        'POST /api/tasks',
        'PATCH /api/tasks/:id',
        'DELETE /api/tasks/:id',
        'GET /api/series',
        'DELETE /api/series/:id',
        'GET /api/streak',
      ],
    });
  });

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, today: toISODate(), time: new Date().toISOString() });
  });

  // ---------------------------------------------------------------------------
  // Auth + account
  // ---------------------------------------------------------------------------

  app.get('/api/auth/config', (req, res) => {
    res.json(getAuthConfig());
  });

  app.post('/api/auth/google', async (req, res, next) => {
    try {
      const idToken = req.body?.idToken;
      if (typeof idToken !== 'string' || idToken.trim().length === 0) {
        return res.status(400).json({ error: 'idToken is required' });
      }
      const { token, user, created } = await signInWithGoogle(idToken.trim());
      return res.json({ token, user: publicUser(user), created });
    } catch (error) {
      if (error.status) return res.status(error.status).json({ error: error.message });
      return next(error);
    }
  });

  app.post('/api/auth/local', (req, res) => {
    if (!isLocalLoginEnabled()) {
      return res.status(403).json({ error: 'Local sign-in is disabled. Sign in with Google instead.' });
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Enter a valid email address' });
    }
    if (name.length > 80) {
      return res.status(400).json({ error: 'name must be 80 characters or fewer' });
    }

    const { token, user, created } = signInLocal({ email, name });
    return res.json({ token, user: publicUser(user), created });
  });

  app.get('/api/auth/me', attachScope, requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  app.post('/api/auth/logout', attachScope, requireAuth, (req, res) => {
    signOutWithToken(req.token);
    res.json({ ok: true });
  });

  app.get('/api/account/overview', attachScope, requireAuth, (req, res) => {
    res.json(getAccountOverview(req.user));
  });

  app.post('/api/account/reset', attachScope, requireAuth, (req, res) => {
    const removed = resetAccount(req.scope);
    const overview = getAccountOverview(req.user);
    res.json({
      ok: true,
      message: 'Account reset — you are starting from zero',
      removed,
      overview,
    });
  });

  // ---------------------------------------------------------------------------
  // Tasks
  // ---------------------------------------------------------------------------

  app.get('/api/tasks', attachScope, (req, res) => {
    const date = firstQueryValue(req.query.date);
    const from = firstQueryValue(req.query.from);
    const to = firstQueryValue(req.query.to);

    if (date !== undefined) {
      if (!isValidISODate(date)) {
        return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
      }
      const tasks = listTasks(req.scope, { date });
      return res.json({ date, tasks, summary: summarize(tasks), scope: req.user ? 'account' : 'tutorial' });
    }

    if (from !== undefined || to !== undefined) {
      if (!isValidISODate(from) || !isValidISODate(to)) {
        return res.status(400).json({ error: 'from and to must both be valid YYYY-MM-DD dates' });
      }
      if (from > to) {
        return res.status(400).json({ error: 'from must be on or before to' });
      }
      const tasks = listTasks(req.scope, { from, to });
      return res.json({ from, to, tasks, scope: req.user ? 'account' : 'tutorial' });
    }

    const tasks = listTasks(req.scope);
    return res.json({ tasks, summary: summarize(tasks), scope: req.user ? 'account' : 'tutorial' });
  });

  app.post('/api/tasks', attachScope, (req, res) => {
    const { output, errors } = parseTaskPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    const { task, series } = createTask(req.scope, output);
    return res.status(201).json({ task, ...(series ? { series } : {}) });
  });

  app.get('/api/tasks/:id', attachScope, (req, res) => {
    const task = getTask(req.scope, req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.json({ task });
  });

  app.patch('/api/tasks/:id', attachScope, (req, res) => {
    const existing = getTask(req.scope, req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const { output, errors } = parseTaskPayload(req.body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    if (existing.seriesId && output.date && output.date !== existing.date) {
      return res.status(400).json({
        error: "A repeating task can't be moved to another day. Stop the repeating plan or edit this day's copy.",
      });
    }

    const task = updateTask(req.scope, req.params.id, output);
    return res.json({ task });
  });

  app.delete('/api/tasks/:id', attachScope, (req, res) => {
    const removed = deleteTask(req.scope, req.params.id);
    if (!removed) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.status(204).end();
  });

  // ---------------------------------------------------------------------------
  // Repeating plans
  // ---------------------------------------------------------------------------

  app.get('/api/series', attachScope, (req, res) => {
    res.json({ series: listSeries(req.scope) });
  });

  app.delete('/api/series/:id', attachScope, (req, res) => {
    const removed = deleteSeries(req.scope, req.params.id);
    if (!removed) {
      return res.status(404).json({ error: 'Repeating plan not found' });
    }
    return res.status(204).end();
  });

  // ---------------------------------------------------------------------------
  // Streak calendar
  // ---------------------------------------------------------------------------

  app.get('/api/streak', attachScope, (req, res) => {
    res.json(getStreak(req.scope));
  });

  // ---------------------------------------------------------------------------
  // Development helpers
  // ---------------------------------------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    app.post('/api/dev/reset', (req, res) => {
      const all = req.body?.all === true;
      resetStore({ all });
      const { today, currentStreak, bestStreak } = getStreak(getDemoScope());
      return res.json({
        ok: true,
        message: all ? 'Tutorial data restored and all accounts cleared' : 'Demo data restored',
        streak: { today, currentStreak, bestStreak },
      });
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
  });

  // Express 5 error handler (4 arguments are required).
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => {
    if (error?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON' });
    }
    if (error?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request body is too large' });
    }

    console.error('Unhandled API error:', error);
    return res.status(500).json({ error: 'Something went wrong on the server' });
  });

  return app;
}
