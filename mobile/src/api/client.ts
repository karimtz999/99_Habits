import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type {
  CreateTaskInput,
  StreakSummary,
  Task,
  TaskSummary,
  UpdateTaskInput,
} from '@/types';

/**
 * How the phone finds the backend:
 *  1. EXPO_PUBLIC_API_URL wins when you set it (needed for tunnel mode or a deployed API).
 *  2. Otherwise we read the computer's LAN IP from the Expo dev server (hostUri,
 *     e.g. "192.168.1.85:8081") and call port 4000 on that same computer.
 *  3. Emulators fall back to 10.0.2.2 (Android) or localhost (iOS simulator / web).
 */
function extractHost(hostUri?: string | null): string | null {
  if (!hostUri) return null;

  const withoutScheme = hostUri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const hostPort = withoutScheme.split('/')[0];
  if (!hostPort) return null;

  if (hostPort.startsWith('[')) {
    const closingBracket = hostPort.indexOf(']');
    return closingBracket > 0 ? hostPort.slice(1, closingBracket) : null;
  }

  const colon = hostPort.lastIndexOf(':');
  return colon === -1 ? hostPort : hostPort.slice(0, colon);
}

function readExpoHost(): string | null {
  const manifest = Constants as unknown as {
    expoConfig?: { hostUri?: string } | null;
    expoGoConfig?: { debuggerHost?: string } | null;
    manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } | null;
  };

  const candidates = [
    manifest.expoConfig?.hostUri,
    manifest.expoGoConfig?.debuggerHost,
    manifest.manifest2?.extra?.expoGo?.debuggerHost,
  ];

  for (const candidate of candidates) {
    const host = extractHost(candidate);
    if (host) return host;
  }
  return null;
}

function resolveApiBaseUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const port = process.env.EXPO_PUBLIC_API_PORT?.trim() || '4000';
  let host = readExpoHost();

  if (!host || host === 'localhost' || host === '127.0.0.1') {
    if (Platform.OS === 'android') {
      host = '10.0.2.2';
    } else if (Platform.OS === 'web' && typeof window !== 'undefined') {
      host = window.location.hostname || 'localhost';
    } else {
      host = 'localhost';
    }
  }

  const formattedHost = host.includes(':') ? `[${host}]` : host;
  return `http://${formattedHost}:${port}`;
}

export const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  const hasBody = options.body !== undefined;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      },
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: unknown = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const serverMessage =
        payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        typeof (payload as { error?: unknown }).error === 'string'
          ? (payload as { error: string }).error
          : null;

      throw new ApiError(
        serverMessage ?? `The server answered with status ${response.status}.`,
        response.status,
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if ((error as { name?: string } | null)?.name === 'AbortError') {
      throw new ApiError(
        'The server took too long to respond. Is the backend still running?',
        0,
      );
    }

    throw new ApiError(
      "Can't reach the server. Make sure the backend is running and your phone is on the same Wi-Fi.",
      0,
    );
  } finally {
    clearTimeout(timeout);
  }
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export type TasksForDateResponse = {
  date: string;
  tasks: Task[];
  summary: TaskSummary;
};

export function fetchTasksByDate(date: string): Promise<TasksForDateResponse> {
  return request<TasksForDateResponse>(`/api/tasks?date=${encodeURIComponent(date)}`);
}

export async function fetchTasksInRange(from: string, to: string): Promise<Task[]> {
  const response = await request<{ from: string; to: string; tasks: Task[] }>(
    `/api/tasks?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
  );
  return response.tasks;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const response = await request<{ task: Task }>('/api/tasks', {
    method: 'POST',
    body: input,
  });
  return response.task;
}

export async function updateTask(id: string, patch: UpdateTaskInput): Promise<Task> {
  const response = await request<{ task: Task }>(`/api/tasks/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patch,
  });
  return response.task;
}

export async function deleteTask(id: string): Promise<void> {
  await request<undefined>(`/api/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// Streak
// ---------------------------------------------------------------------------

export function fetchStreak(): Promise<StreakSummary> {
  return request<StreakSummary>('/api/streak');
}
