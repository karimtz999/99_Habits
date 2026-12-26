import React, {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { API_BASE_URL, getErrorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { BetaBanner } from '@/components/BetaBanner';
import { DemoBanner } from '@/components/DemoBanner';
import { GoalCard } from '@/components/GoalCard';
import { TaskRow } from '@/components/TaskRow';
import { TaskSkeleton } from '@/components/TaskSkeleton';
import { TimerSheet } from '@/components/TimerSheet';
import { useApp } from '@/context/AppContext';
import { useTasks } from '@/hooks/useTasks';
import { colors, softShadow } from '@/theme';
import type { Task } from '@/types';
import {
  addDays,
  buildWeekStrip,
  isTodayISO,
  monthLong,
  weekdayLong,
} from '@/utils/date';
import {
  hapticError,
  hapticLight,
  hapticSelect,
  hapticSuccess,
} from '@/utils/haptics';

/**
 * Task management — the light "today" screen from the reference:
 * month header with week chevrons, 7-day strip, goal card (dots + percent),
 * task list with start buttons, and a focus timer bottom sheet.
 */
export default function TaskManagementScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedDate,
    setSelectedDate,
    dataVersion,
    setTaskDaySummary,
    showToast,
  } = useApp();

  // The strip shows 7 days with the anchor in the middle. On focus (e.g. after
  // choosing a day in Calendar) we recenter it around the selected date.
  const [weekAnchor, setWeekAnchor] = useState(selectedDate);
  const selectedRef = useRef(selectedDate);
  selectedRef.current = selectedDate;

  useFocusEffect(
    useCallback(() => {
      setWeekAnchor(selectedRef.current);
    }, []),
  );

  const weekDays = useMemo(() => buildWeekStrip(weekAnchor), [weekAnchor]);
  const {
    tasks,
    summary,
    loading,
    error,
    refreshing,
    refresh,
    retry,
    setCompleted,
  } = useTasks(selectedDate, dataVersion);

  const [timerTask, setTimerTask] = useState<Task | null>(null);
  const isToday = isTodayISO(selectedDate);

  // Feed the active subtitle in the bottom nav: "10 tasks today".
  useEffect(() => {
    if (loading) return;
    setTaskDaySummary({ total: summary.total, isToday });
  }, [loading, summary.total, isToday, setTaskDaySummary]);

  const handleSelectDay = (iso: string) => {
    if (iso === selectedDate) return;
    hapticSelect();
    setSelectedDate(iso);
  };

  const shiftWeek = (direction: -1 | 1) => {
    hapticSelect();
    setWeekAnchor((anchor) => addDays(anchor, direction * 7));
    setSelectedDate(addDays(selectedDate, direction * 7));
  };

  const handleStart = useCallback((task: Task) => {
    hapticLight();
    setTimerTask(task);
  }, []);

  const handleToggle = useCallback(
    async (task: Task) => {
      hapticLight();
      try {
        const updated = await setCompleted(task, !task.completed);
        if (updated.completed) {
          hapticSuccess();
          showToast('Task completed — way to go');
        } else {
          showToast('Task moved back to your list');
        }
      } catch (caught) {
        hapticError();
        showToast(getErrorMessage(caught));
      }
    },
    [setCompleted, showToast],
  );

  const handleTimerComplete = useCallback(
    async (task: Task) => {
      await setCompleted(task, true);
      showToast('Task completed — way to go');
    },
    [setCompleted, showToast],
  );

  const monthLabel = monthLong(selectedDate);

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="tasks-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 128 + insets.bottom },
        ]}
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
        <BetaBanner style={styles.betaBanner} />
        <DemoBanner style={styles.demoBanner} />

        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous week"
            hitSlop={8}
            onPress={() => shiftWeek(-1)}
            style={({ pressed }) => [styles.headerButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <AppText weight="medium" style={styles.monthLabel}>
            {monthLabel}
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next week"
            hitSlop={8}
            onPress={() => shiftWeek(1)}
            style={({ pressed }) => [styles.headerButton, styles.headerButtonNext, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={24} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.weekRow}>
          {weekDays.map((day) => {
            const active = day.iso === selectedDate;
            const today = isTodayISO(day.iso);

            return (
              <Pressable
                key={day.iso}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${weekdayLong(day.iso)} ${day.day}${today ? ', today' : ''}`}
                onPress={() => handleSelectDay(day.iso)}
                style={({ pressed }) => [
                  styles.dayCell,
                  active && styles.dayCellActive,
                  pressed && !active && styles.dayCellPressed,
                ]}
              >
                <AppText
                  weight="medium"
                  allowFontScaling={false}
                  style={[styles.weekdayText, active && styles.weekdayTextActive]}
                >
                  {day.weekday}
                </AppText>
                <AppText
                  weight={active ? 'medium' : 'regular'}
                  allowFontScaling={false}
                  style={[styles.dayNumber, active && styles.dayNumberActive]}
                >
                  {day.day}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.section}>
          <GoalCard summary={summary} isToday={isToday} />
        </View>

        <View style={[styles.section, styles.listCard]}>
          {loading ? (
            <TaskSkeleton />
          ) : error && tasks.length === 0 ? (
            <ErrorState message={error} onRetry={retry} />
          ) : tasks.length === 0 ? (
            <EmptyState isToday={isToday} onAdd={() => router.navigate('/new-task')} />
          ) : (
            tasks.map((task, index) => (
              <Fragment key={task.id}>
                {index > 0 ? <View style={styles.divider} /> : null}
                <TaskRow task={task} onStart={handleStart} onToggle={handleToggle} />
              </Fragment>
            ))
          )}
        </View>

        {error && tasks.length > 0 ? (
          <InlineError message={error} onRetry={refresh} />
        ) : null}
      </ScrollView>

      {timerTask ? (
        <TimerSheet
          task={timerTask}
          onClose={() => setTimerTask(null)}
          onComplete={handleTimerComplete}
        />
      ) : null}
    </SafeAreaView>
  );
}

function EmptyState({ isToday, onAdd }: { isToday: boolean; onAdd: () => void }) {
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Ionicons name="calendar-outline" size={26} color={colors.muted} />
      </View>
      <AppText weight="semibold" style={styles.stateTitle}>
        nothing planned yet
      </AppText>
      <AppText style={styles.stateBody}>
        {isToday
          ? 'Your day is wide open. Add one small thing to get moving.'
          : 'This day is wide open. Add something worth doing.'}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a task for this day"
        onPress={onAdd}
        style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}
      >
        <Ionicons name="add" size={19} color="#FFFFFF" />
        <AppText weight="semibold" style={styles.stateButtonText}>
          add a task
        </AppText>
      </Pressable>
    </View>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Ionicons name="cloud-offline-outline" size={26} color={colors.muted} />
      </View>
      <AppText weight="semibold" style={styles.stateTitle}>
        can&apos;t reach the server
      </AppText>
      <AppText style={styles.stateBody}>{message}</AppText>
      <AppText style={styles.apiUrl} selectable>
        API: {API_BASE_URL}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try loading tasks again"
        onPress={onRetry}
        style={({ pressed }) => [styles.stateButton, pressed && styles.pressed]}
      >
        <Ionicons name="refresh" size={17} color="#FFFFFF" />
        <AppText weight="semibold" style={styles.stateButtonText}>
          try again
        </AppText>
      </Pressable>
    </View>
  );
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.inlineError}>
      <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
      <AppText style={styles.inlineErrorText} numberOfLines={2}>
        {message}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retry refreshing tasks"
        hitSlop={8}
        onPress={onRetry}
      >
        <AppText weight="semibold" style={styles.inlineRetry}>
          retry
        </AppText>
      </Pressable>
    </View>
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
    paddingTop: 4,
  },
  betaBanner: {
    marginHorizontal: 20,
    marginTop: 6,
    marginBottom: 10,
  },
  demoBanner: {
    marginHorizontal: 20,
    marginTop: 6,
    marginBottom: 4,
  },
  header: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonNext: {
    alignItems: 'flex-end',
  },
  monthLabel: {
    fontSize: 17.5,
    lineHeight: 22,
    color: colors.ink,
    letterSpacing: -0.25,
  },
  pressed: {
    opacity: 0.6,
  },
  weekRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  dayCell: {
    flex: 1,
    height: 84,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
  },
  dayCellActive: {
    backgroundColor: '#FFFFFF',
    ...softShadow,
  },
  dayCellPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
  },
  weekdayText: {
    fontSize: 12.5,
    lineHeight: 16,
    color: '#A4A4AB',
    letterSpacing: -0.1,
  },
  weekdayTextActive: {
    color: '#68686F',
  },
  dayNumber: {
    fontSize: 25,
    lineHeight: 31,
    color: '#A7A7AE',
    letterSpacing: -0.7,
    marginTop: 4,
  },
  dayNumberActive: {
    color: colors.ink,
  },
  section: {
    marginTop: 14,
    marginHorizontal: 20,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    overflow: 'hidden',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  state: {
    alignItems: 'center',
    paddingHorizontal: 26,
    paddingVertical: 34,
  },
  stateIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    marginBottom: 14,
  },
  stateTitle: {
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: colors.ink,
    textAlign: 'center',
  },
  stateBody: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 6,
  },
  apiUrl: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#A3A3AA',
    marginTop: 10,
    textAlign: 'center',
  },
  stateButton: {
    height: 48,
    borderRadius: 16,
    paddingHorizontal: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  stateButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.danger,
  },
  inlineRetry: {
    fontSize: 12.5,
    color: colors.danger,
  },
});
