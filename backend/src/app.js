import cors from 'cors';
import express from 'express';

import { isValidISODate, toISODate } from './dates.js';
import {
  createTask,
  deleteTask,
  getStreak,
  getTask,
  listTasks,
  resetStore,
  updateTask,
} from './store.js';

const TITLE_MAX_LENGTH = 140;
const DURATION_MIN = 1;
const DURATION_MAX = 600;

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

  if (partial && input.completed !== undefined) {
    recognizedFields += 1;
    if (typeof input.completed !== 'boolean') {
      errors.push('completed must be true or false');
    } else {
      output.completed = input.completed;
    }
  }

  if (partial && recognizedFields === 0) {
    errors.push('no supported fields were provided (title, durationMin, important, completed, date)');
  }

  return { output, errors };
}

function firstQueryValue(value) {
  return Array.isArray(value) ? value[0] : value;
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
        'GET /api/tasks?date=YYYY-MM-DD',
        'GET /api/tasks?from=YYYY-MM-DD&to=YYYY-MM-DD',
        'POST /api/tasks',
        'PATCH /api/tasks/:id',
        'DELETE /api/tasks/:id',
        'GET /api/streak',
      ],
    });
  });

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, today: toISODate(), time: new Date().toISOString() });
  });

  // ---------------------------------------------------------------------------
  // Tasks
  // ---------------------------------------------------------------------------

  app.get('/api/tasks', (req, res) => {
    const date = firstQueryValue(req.query.date);
    const from = firstQueryValue(req.query.from);
    const to = firstQueryValue(req.query.to);

    if (date !== undefined) {
      if (!isValidISODate(date)) {
        return res.status(400).json({ error: 'date must be a valid YYYY-MM-DD date' });
      }
      const tasks = listTasks({ date });
      return res.json({ date, tasks, summary: summarize(tasks) });
    }

    if (from !== undefined || to !== undefined) {
      if (!isValidISODate(from) || !isValidISODate(to)) {
        return res.status(400).json({ error: 'from and to must both be valid YYYY-MM-DD dates' });
      }
      if (from > to) {
        return res.status(400).json({ error: 'from must be on or before to' });
      }
      const tasks = listTasks({ from, to });
      return res.json({ from, to, tasks });
    }

    const tasks = listTasks();
    return res.json({ tasks, summary: summarize(tasks) });
  });

  app.post('/api/tasks', (req, res) => {
    const { output, errors } = parseTaskPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    const task = createTask(output);
    return res.status(201).json({ task });
  });

  app.get('/api/tasks/:id', (req, res) => {
    const task = getTask(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.json({ task });
  });

  app.patch('/api/tasks/:id', (req, res) => {
    const existing = getTask(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const { output, errors } = parseTaskPayload(req.body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    const task = updateTask(req.params.id, output);
    return res.json({ task });
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const removed = deleteTask(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: 'Task not found' });
    }
    return res.status(204).end();
  });

  // ---------------------------------------------------------------------------
  // Streak calendar
  // ---------------------------------------------------------------------------

  app.get('/api/streak', (req, res) => {
    res.json(getStreak());
  });

  // ---------------------------------------------------------------------------
  // Development helpers
  // ---------------------------------------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    app.post('/api/dev/reset', (req, res) => {
      resetStore();
      const { today, currentStreak, bestStreak } = getStreak();
      return res.json({
        ok: true,
        message: 'Demo data restored',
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
