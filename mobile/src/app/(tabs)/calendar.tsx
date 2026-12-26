import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchTasksInRange, getErrorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { DemoBanner } from '@/components/DemoBanner';
import { useApp } from '@/context/AppContext';
import { colors, softShadow } from '@/theme';
import {
  WEEKDAY_MIN,
  buildMonthGrid,
  daysInMonth,
  formatDayHeading,
  formatMonthYear,
  isTodayISO,
  parseISODate,
  shiftMonth,
  toISODate,
  todayISO,
} from '@/utils/date';
import { hapticSelect } from '@/utils/haptics';

type DayMarker = {
  pending: number;
  completed: number;
};

/**
 * Calendar — a six-week month grid with an activity dot on every day that has
 * tasks (orange = still open, green = done) plus a summary of the selected day.
 */
export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedDate,
    setSelectedDate,
    dataVersion,
  } = useApp();

  const selected = useMemo(() => parseISODate(selectedDate), [selectedDate]);
  const [cursor, setCursor] = useState(() => ({
    year: selected.getFullYear(),
    month: selected.getMonth(),
  }));
  const [markers, setMarkers] = useState<Record<string, DayMarker>>({});
  const [loadedRange, setLoadedRange] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const grid = useMemo(() => buildMonthGrid(cursor.year, cursor.month), [cursor]);
  const rangeKey = `${grid.from}_${grid.to}`;
  const selectedRef = useRef(selectedDate);
  selectedRef.current = selectedDate;
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;

  const loadMonth = useCallback(async (from: string, to: string, mode: 'initial' | 'refresh') => {
    const id = ++requestId.current;

    if (mode === 'refresh') {
      setRefreshing(true);
      setError(null);
    } else {
      setLoading(true);
      setError(null);
    }

    try {
      const tasks = await fetchTasksInRange(from, to);
      if (id !== requestId.current) return;

      const next: Record<string, DayMarker> = {};
      for (const task of tasks) {
        const marker = next[task.date] ?? { pending: 0, completed: 0 };
        if (task.completed) marker.completed += 1;
        else marker.pending += 1;
        next[task.date] = marker;
      }

      setMarkers(next);
      setLoadedRange(`${from}_${to}`);
      setError(null);
    } catch (caught) {
      if (id !== requestId.current) return;
      setError(getErrorMessage(caught));
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Refetch whenever the visible month, focus, or dataVersion changes, and
  // snap the month back to the shared selected date when arriving from a tab.
  useFocusEffect(
    useCallback(() => {
      const target = parseISODate(selectedRef.current);
      const currentCursor = cursorRef.current;
      const nextCursor =
        target.getFullYear() === currentCursor.year && target.getMonth() === currentCursor.month
          ? currentCursor
          : { year: target.getFullYear(), month: target.getMonth() };
      if (nextCursor !== currentCursor) setCursor(nextCursor);

      const activeGrid = buildMonthGrid(nextCursor.year, nextCursor.month);
      void loadMonth(activeGrid.from, activeGrid.to, 'initial');
    }, [dataVersion, loadMonth]),
  );

  const refresh = useCallback(() => {
    const current = buildMonthGrid(cursorRef.current.year, cursorRef.current.month);
    void loadMonth(current.from, current.to, 'refresh');
  }, [loadMonth]);

  const selectDay = useCallback(
    (iso: string) => {
      hapticSelect();
      setSelectedDate(iso);
      const date = parseISODate(iso);
      setCursor((previous) =>
        previous.year === date.getFullYear() && previous.month === date.getMonth()
          ? previous
          : { year: date.getFullYear(), month: date.getMonth() },
      );
    },
    [setSelectedDate],
  );

  const stepMonth = (delta: -1 | 1) => {
    hapticSelect();
    // Keep the selected day-of-month when possible, clamped to the shorter month.
    const originalDay = selected.getDate();
    const next = shiftMonth(cursor.year, cursor.month, delta);
    const day = Math.min(originalDay, daysInMonth(next.year, next.month));
    setSelectedDate(toISODate(new Date(next.year, next.month, day, 12)));
    setCursor(next);
  };

  const jumpToToday = () => {
    const today = todayISO();
    const parsedToday = parseISODate(today);
    if (selectedDate === today && cursor.year === parsedToday.getFullYear() && cursor.month === parsedToday.getMonth()) {
      return;
    }
    hapticSelect();
    selectDay(today);
  };

  const openNewTask = () => {
    hapticSelect();
    setSelectedDate(selectedDate);
    router.navigate('/new-task');
  };

  const openDayTasks = () => {
    hapticSelect();
    router.navigate('/');
  };

  const selectedMarker = markers[selectedDate] ?? { pending: 0, completed: 0 };
  const selectedTaskTotal = selectedMarker.pending + selectedMarker.completed;
  const selectedIsToday = isTodayISO(selectedDate);
  const monthReady = loadedRange === rangeKey && !loading;
  const percent =
    selectedTaskTotal === 0 ? 0 : Math.round((selectedMarker.completed / selectedTaskTotal) * 100);

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="calendar-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 128 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.ink}
            colors={[colors.ink]}
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        <View style={styles.topRow}>
          <View style={styles.headingBlock}>
            <AppText weight="semibold" style={styles.eyebrow}>
              your month
            </AppText>
            <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
              calendar
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Jump to today"
            onPress={jumpToToday}
            style={({ pressed }) => [styles.todayPill, pressed && styles.pressed]}
          >
            <Ionicons name="today-outline" size={15} color={colors.green} />
            <AppText weight="semibold" style={styles.todayPillText}>
              today
            </AppText>
          </Pressable>
        </View>

        <DemoBanner style={styles.demoBanner} />

        <View style={styles.monthCard}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              hitSlop={10}
              onPress={() => stepMonth(-1)}
              style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.ink} />
            </Pressable>

            <AppText weight="semibold" style={styles.monthTitle}>
              {formatMonthYear(cursor.year, cursor.month)}
            </AppText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              hitSlop={10}
              onPress={() => stepMonth(1)}
              style={({ pressed }) => [styles.monthButton, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-forward" size={22} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAY_MIN.map((label, index) => (
              <AppText key={`${label}-${index}`} weight="medium" style={styles.weekLabel}>
                {label}
              </AppText>
            ))}
          </View>

          <View style={styles.grid}>
            {grid.cells.map((cell) => {
              const active = cell.iso === selectedDate;
              const today = isTodayISO(cell.iso);
              const marker = markers[cell.iso];
              const dots: Array<'completed' | 'pending'> = [];
              if (loadedRange === rangeKey && marker) {
                // Up to three dots per day. When something is still open we keep
                // room for at least one orange dot so both states stay visible.
                const doneShown = marker.pending > 0
                  ? Math.min(marker.completed, 2)
                  : Math.min(marker.completed, 3);
                for (let index = 0; index < doneShown; index += 1) {
                  dots.push('completed');
                }
                for (
                  let index = 0;
                  index < Math.min(marker.pending, 3 - dots.length);
                  index += 1
                ) {
                  dots.push('pending');
                }
              }

              return (
                <Pressable
                  key={cell.iso}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${formatDayHeading(cell.iso)}${today ? ', today' : ''}`}
                  onPress={() => selectDay(cell.iso)}
                  style={({ pressed }) => [
                    styles.dayCell,
                    today && !active && styles.dayCellToday,
                    active && styles.dayCellActive,
                    pressed && !active && styles.dayCellPressed,
                  ]}
                >
                  <AppText
                    weight={active || today ? 'semibold' : 'medium'}
                    allowFontScaling={false}
                    style={[
                      styles.dayNumber,
                      !cell.inMonth && styles.dayNumberOutside,
                      today && !active && styles.dayNumberToday,
                      active && styles.dayNumberActive,
                    ]}
                  >
                    {cell.day}
                  </AppText>

                  <View style={styles.dotRow}>
                    {dots.map((kind, index) => (
                      <View
                        key={index}
                        style={[
                          styles.dot,
                          kind === 'completed' ? styles.dotDone : styles.dotPending,
                          active && styles.dotActive,
                        ]}
                      />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {loading && !monthReady ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={colors.muted} />
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
              <AppText style={styles.errorText}>{error}</AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading this month"
                hitSlop={8}
                onPress={refresh}
              >
                <AppText weight="semibold" style={styles.retryText}>
                  retry
                </AppText>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, styles.dotDone]} />
              <AppText style={styles.legendText}>done</AppText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, styles.dotPending]} />
              <AppText style={styles.legendText}>still open</AppText>
            </View>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryCopy}>
              <AppText weight="semibold" style={styles.summaryEyebrow}>
                {selectedIsToday ? 'today' : 'selected day'}
              </AppText>
              <AppText weight="semibold" style={styles.summaryTitle}>
                {formatDayHeading(selectedDate)}
              </AppText>
            </View>

            <View style={styles.summaryRing}>
              <AppText weight="semibold" style={styles.summaryPercent}>
                {selectedTaskTotal === 0 ? '—' : `${percent}%`}
              </AppText>
              <AppText style={styles.summaryRingLabel}>done</AppText>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <AppText weight="semibold" style={styles.statValue}>
                {selectedMarker.pending}
              </AppText>
              <AppText style={styles.statLabel}>open tasks</AppText>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <AppText weight="semibold" style={styles.statValue}>
                {selectedMarker.completed}
              </AppText>
              <AppText style={styles.statLabel}>completed</AppText>
            </View>
          </View>

          <View style={styles.summaryActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Add a task for ${formatDayHeading(selectedDate)}`}
              onPress={openNewTask}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Ionicons name="add" size={19} color="#FFFFFF" />
              <AppText weight="semibold" style={styles.primaryButtonText}>
                add a task
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View this day's tasks"
              onPress={openDayTasks}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <AppText weight="semibold" style={styles.secondaryButtonText}>
                {selectedTaskTotal === 0 ? 'open day' : `view ${selectedTaskTotal === 1 ? 'task' : `${selectedTaskTotal} tasks`}`}
              </AppText>
              <Ionicons name="arrow-forward" size={17} color={colors.ink} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  headingBlock: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    fontSize: 12.5,
    lineHeight: 17,
    letterSpacing: 0.6,
    color: colors.green,
  },
  title: {
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.5,
    color: colors.ink,
    marginTop: 4,
  },
  todayPill: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
    ...softShadow,
  },
  todayPillText: {
    fontSize: 13.5,
    color: colors.green,
    letterSpacing: -0.1,
  },
  pressed: {
    opacity: 0.7,
  },
  demoBanner: {
    marginTop: 14,
  },
  monthCard: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    marginTop: 18,
    ...softShadow,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 12,
  },
  monthButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  monthTitle: {
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: colors.ink,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11.5,
    lineHeight: 16,
    color: '#A0A0A7',
    letterSpacing: 0.2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellToday: {
    backgroundColor: colors.surfaceMuted,
  },
  dayCellActive: {
    backgroundColor: colors.ink,
  },
  dayCellPressed: {
    backgroundColor: '#F1F1F4',
  },
  dayNumber: {
    fontSize: 16.5,
    lineHeight: 21,
    color: colors.ink,
    letterSpacing: -0.2,
  },
  dayNumberOutside: {
    color: '#C5C5CB',
  },
  dayNumberToday: {
    color: colors.green,
  },
  dayNumberActive: {
    color: '#FFFFFF',
  },
  dotRow: {
    flexDirection: 'row',
    height: 7,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginTop: 3,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dotDone: {
    backgroundColor: colors.greenBright,
  },
  dotPending: {
    backgroundColor: colors.orangeDot,
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    opacity: 0.9,
  },
  loadingRow: {
    paddingTop: 6,
    alignItems: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.danger,
  },
  retryText: {
    fontSize: 12.5,
    color: colors.danger,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 20,
    marginTop: 14,
    ...softShadow,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryCopy: {
    flex: 1,
  },
  summaryEyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  summaryTitle: {
    fontSize: 23,
    lineHeight: 29,
    letterSpacing: -0.5,
    color: colors.ink,
    marginTop: 4,
  },
  summaryRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryPercent: {
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.3,
    color: colors.green,
  },
  summaryRingLabel: {
    fontSize: 10.5,
    lineHeight: 13,
    color: colors.muted,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    paddingVertical: 14,
    marginTop: 18,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  statLabel: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.divider,
  },
  summaryActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  primaryButton: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 17,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
  secondaryButton: {
    flex: 1,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryButtonText: {
    color: colors.ink,
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
});
