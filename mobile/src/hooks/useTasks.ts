import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { fetchTasksByDate, getErrorMessage, updateTask } from '@/api/client';
import type { Task, TaskSummary } from '@/types';

const EMPTY_TASKS: Task[] = [];

export const EMPTY_SUMMARY: TaskSummary = {
  total: 0,
  completed: 0,
  remaining: 0,
  percent: 0,
  minutesPlanned: 0,
  minutesCompleted: 0,
};

export function computeSummary(tasks: Task[]): TaskSummary {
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

/** Unfinished tasks first, then completed ones — each group in creation order. */
function sortForDisplay(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const byCompletion = Number(a.completed) - Number(b.completed);
    if (byCompletion !== 0) return byCompletion;
    const byCreation = a.createdAt.localeCompare(b.createdAt);
    return byCreation !== 0 ? byCreation : a.id.localeCompare(b.id);
  });
}

type LoadMode = 'initial' | 'refresh' | 'silent';

/**
 * Loads tasks for one calendar day and supports optimistic completion toggles.
 * Stale responses from a previous day are ignored via a request counter.
 */
export function useTasks(date: string, version: number) {
  const [data, setData] = useState<{ date: string; tasks: Task[] }>({ date: '', tasks: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(
    async (mode: LoadMode) => {
      const id = ++requestId.current;

      if (mode === 'initial') {
        setLoading(true);
        setError(null);
      } else if (mode === 'refresh') {
        setRefreshing(true);
        setError(null);
      }

      try {
        const response = await fetchTasksByDate(date);
        if (id !== requestId.current) return;
        setData({ date, tasks: response.tasks });
        setError(null);
      } catch (caught) {
        if (id !== requestId.current) return;
        setError(getErrorMessage(caught));
        // Opening a new day that fails should show the error state, not old data.
        setData((previous) => (previous.date === date ? previous : { date, tasks: [] }));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [date],
  );

  useEffect(() => {
    void load('initial');
  }, [load, version]);

  const tasks = data.date === date ? data.tasks : EMPTY_TASKS;
  const sortedTasks = useMemo(() => sortForDisplay(tasks), [tasks]);
  const summary = useMemo(() => computeSummary(tasks), [tasks]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  /** Optimistically toggle a task, rolling back the row if the request fails. */
  const setCompleted = useCallback(
    async (task: Task, completed: boolean) => {
      const targetDate = date;

      setData((previous) =>
        previous.date === targetDate
          ? {
              date: targetDate,
              tasks: previous.tasks.map((item) =>
                item.id === task.id
                  ? {
                      ...item,
                      completed,
                      completedAt: completed ? new Date().toISOString() : null,
                    }
                  : item,
              ),
            }
          : previous,
      );

      try {
        const updated = await updateTask(task.id, { completed });
        setData((previous) =>
          previous.date === targetDate
            ? {
                date: targetDate,
                tasks: previous.tasks.map((item) => (item.id === task.id ? updated : item)),
              }
            : previous,
        );
        return updated;
      } catch (caught) {
        setData((previous) =>
          previous.date === targetDate
            ? {
                date: targetDate,
                tasks: previous.tasks.map((item) => (item.id === task.id ? task : item)),
              }
            : previous,
        );
        throw caught;
      }
    },
    [date],
  );

  return {
    tasks: sortedTasks,
    summary,
    /** True only while there is no data for the requested day yet. */
    loading: loading && data.date !== date,
    error,
    refreshing,
    refresh,
    retry,
    setCompleted,
  };
}
