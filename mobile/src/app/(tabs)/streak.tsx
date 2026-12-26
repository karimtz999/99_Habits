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
import Svg, { Circle } from 'react-native-svg';

import { fetchStreak, getErrorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { BetaBanner } from '@/components/BetaBanner';
import { DemoBanner } from '@/components/DemoBanner';
import { FeedbackButton } from '@/components/FeedbackButton';
import { Flame, StreakFlame } from '@/components/Flame';
import { StreakHelpSheet } from '@/components/StreakHelpSheet';
import {
  STREAK_COLORS,
  STREAK_STATUS_COLOR,
  WEEKDAY_MON_FIRST_MIN,
  WEEKDAY_MON_FIRST_SHORT,
} from '@/constants/streak';
import { useApp } from '@/context/AppContext';
import { colors, softShadow } from '@/theme';
import type { StreakDay, StreakSummary } from '@/types';
import {
  MONTH_LONG,
  addDays,
  daysInMonth,
  formatDayHeading,
  parseISODate,
  shiftMonth,
  toISODate,
  todayISO,
} from '@/utils/date';
import { hapticSelect } from '@/utils/haptics';

type Cursor = { year: number; month: number };
type LoadMode = 'initial' | 'refresh' | 'silent';
type WeekVisual = 'flame' | 'partial' | 'missed' | 'dashed';
type MonthCell = { iso: string; day: number; inMonth: boolean };

/** Monday-first month grid, trimmed to the exact number of weeks (5 or 6 rows). */
function buildMonthCells(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1, 12);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const total = daysInMonth(year, month);
  const rows = Math.ceil((offset + total) / 7);
  const cells: MonthCell[] = [];

  for (let index = 0; index < rows * 7; index += 1) {
    const date = new Date(year, month, 1 - offset + index, 12);
    cells.push({
      iso: toISODate(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month && date.getFullYear() === year,
    });
  }

  return cells;
}

/**
 * Which icon a day gets in the Mon-Sun strip:
 *  - green day: flame
 *  - orange / in-progress day: orange "!" circle (today is always "in progress"
 *    until it is finished, so an unfinished today never shows a red ×)
 *  - red day: red "×" circle
 *  - future or rest day: dashed circle with the date number
 */
function weekVisualFor(iso: string, today: string, day: StreakDay | undefined): WeekVisual {
  if (iso > today) return 'dashed';
  if (!day || day.status === 'none') return 'dashed';
  if (day.status === 'done') return 'flame';
  if (day.status === 'partial') return 'partial';
  return iso === today ? 'partial' : 'missed';
}

function weekVisualLabel(visual: WeekVisual, isToday: boolean): string {
  if (visual === 'flame') return 'on plan';
  if (visual === 'missed') return 'missed';
  if (visual === 'partial') return isToday ? 'in progress today' : 'partly done';
  return isToday ? 'nothing planned today' : 'upcoming or rest day';
}

function DashedBadge({ day }: { day: number }) {
  return (
    <View style={styles.dashedBadge}>
      <Svg width={30} height={30} style={styles.dashedCircle}>
        <Circle
          cx={15}
          cy={15}
          r={13.5}
          fill="none"
          stroke={STREAK_COLORS.dashed}
          strokeWidth={1.5}
          strokeDasharray="3.5 3.5"
        />
      </Svg>
      <AppText weight="medium" style={styles.dashedDayText} allowFontScaling={false}>
        {day}
      </AppText>
    </View>
  );
}

type WeekBadgeProps = {
  iso: string;
  label: string;
  today: string;
  day: StreakDay | undefined;
};

function WeekBadge({ iso, label, today, day }: WeekBadgeProps) {
  const visual = weekVisualFor(iso, today, day);
  const isToday = iso === today;
  const dayNumber = parseISODate(iso).getDate();

  return (
    <View
      style={styles.weekCell}
      accessible
      accessibilityLabel={`${label}${isToday ? ' (today)' : ''}: ${weekVisualLabel(visual, isToday)}`}
    >
      <AppText
        weight={isToday ? 'semibold' : 'medium'}
        style={[styles.weekLabel, isToday && styles.weekLabelToday]}
        allowFontScaling={false}
      >
        {label}
      </AppText>

      <View style={styles.weekBadgeSlot}>
        {visual === 'flame' ? <Flame width={25} /> : null}

        {visual === 'missed' ? (
          <View style={[styles.weekCircle, { backgroundColor: STREAK_COLORS.missed }]}>
            <Ionicons name="close" size={18} color="#FFFFFF" />
          </View>
        ) : null}

        {visual === 'partial' ? (
          <View style={[styles.weekCircle, { backgroundColor: STREAK_COLORS.partial }]}>
            <AppText weight="bold" style={styles.weekBang} allowFontScaling={false}>
              !
            </AppText>
          </View>
        ) : null}

        {visual === 'dashed' ? <DashedBadge day={dayNumber} /> : null}
      </View>
    </View>
  );
}

/**
 * Streak — the calendar-streak reference screen. Everything is computed by the
 * backend from real task history: green days (all done), orange days (partly
 * done, they keep the streak), red days (missed, they break it) and rest days.
 */
export default function StreakScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { selectedDate, setSelectedDate, dataVersion, setStreakCurrent, openFeedback } = useApp();

  const [summary, setSummary] = useState<StreakSummary | null>(null);
  const [cursor, setCursor] = useState<Cursor>(() => {
    const date = parseISODate(selectedDate);
    return { year: date.getFullYear(), month: date.getMonth() };
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);

  const requestId = useRef(0);
  const selectedRef = useRef(selectedDate);
  selectedRef.current = selectedDate;
  const summaryRef = useRef<StreakSummary | null>(null);
  summaryRef.current = summary;

  const load = useCallback(
    async (mode: LoadMode) => {
      const id = ++requestId.current;

      if (mode === 'refresh') {
        setRefreshing(true);
        setError(null);
      } else if (mode === 'initial') {
        setLoading(true);
        setError(null);
      }

      try {
        const next = await fetchStreak();
        if (id !== requestId.current) return;
        setSummary(next);
        setStreakCurrent(next.currentStreak);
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
    },
    [setStreakCurrent],
  );

  // Refetch on focus and whenever tasks change elsewhere (new task, completion).
  // Arriving from another tab snaps the month back to the shared selected date.
  useFocusEffect(
    useCallback(() => {
      const target = parseISODate(selectedRef.current);
      setCursor((previous) =>
        previous.year === target.getFullYear() && previous.month === target.getMonth()
          ? previous
          : { year: target.getFullYear(), month: target.getMonth() },
      );
      void load(summaryRef.current ? 'silent' : 'initial');
    }, [dataVersion, load]),
  );

  const today = summary?.today ?? todayISO();
  const currentStreak = summary?.currentStreak ?? 0;
  const bestStreak = summary?.bestStreak ?? 0;
  /** First day the backend knows about (earlier calendar days are untracked). */
  const earliestTracked = summary?.days[0]?.date ?? today;

  const daysByDate = useMemo(() => {
    const map: Record<string, StreakDay> = {};
    for (const day of summary?.days ?? []) map[day.date] = day;
    return map;
  }, [summary]);

  const weekDays = useMemo(() => {
    const date = parseISODate(today);
    const mondayOffset = (date.getDay() + 6) % 7; // Monday = 0
    const monday = addDays(today, -mondayOffset);
    return WEEKDAY_MON_FIRST_SHORT.map((label, index) => ({
      iso: addDays(monday, index),
      label,
    }));
  }, [today]);

  const cells = useMemo(() => buildMonthCells(cursor.year, cursor.month), [cursor]);
  const currentYear = parseISODate(today).getFullYear();
  const monthTitle =
    cursor.year === currentYear
      ? MONTH_LONG[cursor.month]
      : `${MONTH_LONG[cursor.month]} ${cursor.year}`;

  const stepMonth = (delta: -1 | 1) => {
    hapticSelect();
    setCursor((previous) => shiftMonth(previous.year, previous.month, delta));
  };

  const selectDay = (iso: string) => {
    if (iso === selectedDate) return;
    hapticSelect();
    setSelectedDate(iso);
  };

  const goToTasks = () => {
    hapticSelect();
    router.navigate('/');
  };

  const openHelp = () => {
    hapticSelect();
    setHelpVisible(true);
  };

  const selectedDay = daysByDate[selectedDate];
  const selectedIsFuture = selectedDate > today;
  const selectedIsToday = selectedDate === today;
  const selectedDotColor =
    selectedIsFuture || !selectedDay
      ? STREAK_COLORS.dashed
      : STREAK_STATUS_COLOR[selectedDay.status] ?? STREAK_COLORS.dashed;
  const selectedSummaryText = selectedIsFuture
    ? 'upcoming · nothing planned yet'
    : !selectedDay || selectedDay.status === 'none'
      ? 'rest day · no tasks planned'
      : `${selectedDay.completed} of ${selectedDay.total} ${
          selectedDay.total === 1 ? 'task' : 'tasks'
        } done · ${selectedDay.percent}%`;

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="streak-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 128 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load('refresh')}
            tintColor={STREAK_COLORS.ink}
            colors={[STREAK_COLORS.ink]}
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to tasks"
            hitSlop={10}
            onPress={goToTasks}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-down" size={26} color={STREAK_COLORS.ink} />
          </Pressable>

          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Report a bug or send feedback"
              hitSlop={6}
              onPress={() => {
                hapticSelect();
                openFeedback();
              }}
              style={({ pressed }) => [styles.headerFeedback, pressed && styles.pressed]}
              testID="streak-feedback-button"
            >
              <Ionicons name="chatbubble-ellipses-outline" size={14} color={STREAK_COLORS.ink} />
              <AppText weight="semibold" style={styles.headerFeedbackText}>
                Feedback
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="How streaks work"
              hitSlop={8}
              onPress={openHelp}
              style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}
            >
              <AppText weight="semibold" style={styles.helpGlyph} allowFontScaling={false}>
                ?
              </AppText>
            </Pressable>
          </View>
        </View>

        <AppText weight="bold" style={styles.title} allowFontScaling={false}>
          Streak
        </AppText>

        <BetaBanner style={styles.betaBanner} />
        <DemoBanner style={styles.demoBanner} />

        {!summary && loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={STREAK_COLORS.muted} />
            <AppText style={styles.loadingText}>counting your days…</AppText>
          </View>
        ) : null}

        {!summary && !loading ? (
          <View style={styles.errorBox}>
            <Ionicons name="cloud-offline-outline" size={36} color={STREAK_COLORS.muted} />
            <AppText weight="semibold" style={styles.errorTitle}>
              couldn't load your streak
            </AppText>
            <AppText style={styles.errorText}>
              {error ?? 'Something went wrong. Please try again.'}
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading streak"
              onPress={() => void load('initial')}
              style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
            >
              <AppText weight="semibold" style={styles.retryButtonText}>
                try again
              </AppText>
            </Pressable>
          </View>
        ) : null}

        {summary ? (
          <>
            <View style={styles.weekRow}>
              {weekDays.map((item) => (
                <WeekBadge
                  key={item.iso}
                  iso={item.iso}
                  label={item.label}
                  today={today}
                  day={daysByDate[item.iso]}
                />
              ))}
            </View>

            <View
              style={styles.hero}
              accessible
              accessibilityLabel={`${currentStreak} ${
                currentStreak === 1 ? 'day' : 'days'
              } following your plan`}
            >
              <StreakFlame streak={currentStreak} />
              <AppText weight="medium" style={styles.heroCaption}>
                {currentStreak === 0
                  ? 'Finish a task to start your streak'
                  : `${currentStreak === 1 ? 'Day' : 'Days'} following your plan`}
              </AppText>
            </View>

            {error ? (
              <View style={styles.inlineError}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <AppText style={styles.inlineErrorText}>{error}</AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading streak"
                  hitSlop={8}
                  onPress={() => void load('refresh')}
                >
                  <AppText weight="semibold" style={styles.inlineRetry}>
                    retry
                  </AppText>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.calendarCard}>
              <View style={styles.calendarHeader}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month in streak calendar"
                  hitSlop={8}
                  onPress={() => stepMonth(-1)}
                  style={({ pressed }) => [styles.monthArrow, pressed && styles.arrowPressed]}
                >
                  <Ionicons name="arrow-back" size={20} color={STREAK_COLORS.ink} />
                </Pressable>

                <AppText weight="semibold" style={styles.monthTitle}>
                  {monthTitle}
                </AppText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month in streak calendar"
                  hitSlop={8}
                  onPress={() => stepMonth(1)}
                  style={({ pressed }) => [styles.monthArrow, pressed && styles.arrowPressed]}
                >
                  <Ionicons name="arrow-forward" size={20} color={STREAK_COLORS.ink} />
                </Pressable>
              </View>

              <View style={styles.weekdayRow}>
                {WEEKDAY_MON_FIRST_MIN.map((label) => (
                  <AppText key={label} weight="medium" style={styles.weekdayLabel}>
                    {label}
                  </AppText>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {cells.map((cell) => {
                  if (!cell.inMonth) {
                    return <View key={cell.iso} style={styles.dayCell} />;
                  }

                  const day = daysByDate[cell.iso];
                  const future = cell.iso > today;
                  const isToday = cell.iso === today;
                  const selected = cell.iso === selectedDate;
                  const dotColor = future ? null : day ? STREAK_STATUS_COLOR[day.status] : null;

                  const statusWord = future
                    ? 'upcoming'
                    : cell.iso < earliestTracked
                      ? 'before tracking started'
                      : !day || day.total === 0
                        ? 'rest day'
                        : day.status === 'done'
                          ? 'all tasks done'
                          : day.status === 'missed'
                            ? 'no tasks done'
                            : day.completed === 1
                              ? '1 task done'
                              : `${day.completed} of ${day.total} tasks done`;
                  const label = `${formatDayHeading(cell.iso)}${
                    isToday ? ', today' : ''
                  }, ${statusWord}`;

                  return (
                    <Pressable
                      key={cell.iso}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={label}
                      onPress={() => selectDay(cell.iso)}
                      style={({ pressed }) => [
                        styles.dayCell,
                        pressed && !selected && styles.dayCellPressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.dayPill,
                          isToday && !selected && styles.dayPillToday,
                          selected && styles.dayPillSelected,
                        ]}
                      >
                        <AppText
                          weight="semibold"
                          allowFontScaling={false}
                          style={[
                            styles.dayNumber,
                            selected && styles.dayNumberSelected,
                          ]}
                        >
                          {cell.day}
                        </AppText>
                        {dotColor ? (
                          <View style={[styles.dayDot, { backgroundColor: dotColor }]} />
                        ) : (
                          <View style={styles.dayDotPlaceholder} />
                        )}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open tasks for ${formatDayHeading(selectedDate)}${
                selectedIsToday ? ' (today)' : ''
              }`}
              onPress={goToTasks}
              style={({ pressed }) => [styles.selectedStrip, pressed && styles.pressed]}
            >
              <View style={[styles.selectedDot, { backgroundColor: selectedDotColor }]} />
              <View style={styles.selectedCopy}>
                <AppText weight="semibold" style={styles.selectedTitle} numberOfLines={1}>
                  {selectedIsToday
                    ? `today · ${formatDayHeading(selectedDate)}`
                    : formatDayHeading(selectedDate)}
                </AppText>
                <AppText style={styles.selectedText} numberOfLines={1}>
                  {selectedSummaryText}
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={16} color={STREAK_COLORS.muted} />
            </Pressable>

            <AppText style={styles.bestLine}>
              personal best · {bestStreak} {bestStreak === 1 ? 'day' : 'days'}
            </AppText>
          </>
        ) : null}

        <FeedbackButton style={styles.feedbackButton} />
      </ScrollView>

      <StreakHelpSheet visible={helpVisible} onClose={() => setHelpVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: STREAK_COLORS.page,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerFeedback: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    ...softShadow,
  },
  headerFeedbackText: {
    fontSize: 12.5,
    color: STREAK_COLORS.ink,
  },
  helpButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F0F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpGlyph: {
    fontSize: 16,
    lineHeight: 19,
    color: '#55555D',
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.1,
    color: STREAK_COLORS.ink,
    marginTop: 2,
    marginBottom: 16,
    paddingHorizontal: 2,
  },
  betaBanner: {
    marginBottom: 12,
  },
  demoBanner: {
    marginBottom: 14,
  },
  feedbackButton: {
    marginTop: 18,
  },
  loadingBox: {
    paddingVertical: 90,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: STREAK_COLORS.muted,
    marginTop: 12,
  },
  errorBox: {
    paddingVertical: 64,
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  errorTitle: {
    fontSize: 16.5,
    color: STREAK_COLORS.ink,
    marginTop: 14,
    letterSpacing: -0.2,
  },
  errorText: {
    fontSize: 13.5,
    lineHeight: 19.5,
    color: STREAK_COLORS.muted,
    textAlign: 'center',
    marginTop: 6,
  },
  retryButton: {
    marginTop: 18,
    height: 46,
    paddingHorizontal: 26,
    borderRadius: 16,
    backgroundColor: STREAK_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14.5,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
  },
  weekLabel: {
    fontSize: 11.5,
    lineHeight: 15,
    color: '#86868E',
    letterSpacing: 0.1,
  },
  weekLabelToday: {
    color: STREAK_COLORS.ink,
  },
  weekBadgeSlot: {
    width: 34,
    height: 34,
    marginTop: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBang: {
    color: '#FFFFFF',
    fontSize: 17,
    lineHeight: 20,
    marginTop: -1,
  },
  dashedBadge: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashedCircle: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  dashedDayText: {
    fontSize: 11.5,
    lineHeight: 14,
    color: STREAK_COLORS.faint,
  },
  hero: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  heroCaption: {
    fontSize: 15,
    lineHeight: 21,
    color: '#6E6E76',
    textAlign: 'center',
    maxWidth: 172,
    marginTop: -2,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  inlineErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 12.5,
    lineHeight: 17,
    marginLeft: 6,
    marginRight: 8,
  },
  inlineRetry: {
    color: colors.danger,
    fontSize: 12.5,
  },
  calendarCard: {
    backgroundColor: STREAK_COLORS.card,
    borderRadius: 26,
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 10,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    height: 34,
  },
  monthArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowPressed: {
    backgroundColor: 'rgba(29, 29, 31, 0.07)',
  },
  monthTitle: {
    fontSize: 14.5,
    letterSpacing: -0.1,
    color: STREAK_COLORS.ink,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11.5,
    color: '#7C7C84',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  dayCell: {
    width: '14.2857%',
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCellPressed: {
    opacity: 0.6,
  },
  dayPill: {
    width: 34,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPillToday: {
    backgroundColor: 'rgba(29, 29, 31, 0.07)',
  },
  dayPillSelected: {
    backgroundColor: STREAK_COLORS.ink,
    ...softShadow,
  },
  dayNumber: {
    fontSize: 15.5,
    lineHeight: 19,
    color: STREAK_COLORS.ink,
  },
  dayNumberSelected: {
    color: '#FFFFFF',
  },
  dayDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
    marginTop: 3,
  },
  dayDotPlaceholder: {
    width: 5.5,
    height: 5.5,
    marginTop: 3,
  },
  selectedStrip: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: STREAK_COLORS.card,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  selectedDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  selectedCopy: {
    flex: 1,
    paddingRight: 8,
  },
  selectedTitle: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.1,
    color: STREAK_COLORS.ink,
  },
  selectedText: {
    fontSize: 12.5,
    lineHeight: 17,
    color: STREAK_COLORS.muted,
    marginTop: 2,
  },
  bestLine: {
    textAlign: 'center',
    fontSize: 12.5,
    color: STREAK_COLORS.muted,
    marginTop: 12,
  },
  pressed: {
    opacity: 0.7,
  },
});
