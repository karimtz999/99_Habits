import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, softShadow } from '@/theme';
import type { TaskSummary } from '@/types';

type GoalCardProps = {
  summary: TaskSummary;
  isToday: boolean;
};

const TOTAL_DOTS = 10;

/**
 * "today's tasks goal" card — big percentage on the left and a 5 × 2 dot grid
 * on the right (7 green + 3 grey for 7/10 = 70%).
 */
export function GoalCard({ summary, isToday }: GoalCardProps) {
  const { width } = useWindowDimensions();

  const veryCompact = width < 350;
  const compact = width < 390;
  const percentFont = veryCompact ? 48 : compact ? 56 : 62;
  const dotSize = veryCompact ? 15 : compact ? 16 : 18;
  const dotGap = compact ? 5 : 6;

  let filled: number;
  if (summary.total === 0) {
    filled = 0;
  } else if (summary.total <= TOTAL_DOTS) {
    filled = Math.min(summary.completed, TOTAL_DOTS);
  } else {
    filled = Math.round((summary.completed / summary.total) * TOTAL_DOTS);
  }

  const gridWidth = 5 * dotSize + 4 * dotGap;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <AppText style={styles.label}>
          {isToday ? "today's tasks\ngoal" : 'daily tasks\ngoal'}
        </AppText>
        <AppText weight="medium" style={styles.count} numberOfLines={1}>
          {summary.completed}/{summary.total} completed
        </AppText>
      </View>

      <View style={styles.mainRow}>
        <AppText
          weight="medium"
          allowFontScaling={false}
          numberOfLines={1}
          style={[
            styles.percent,
            {
              fontSize: percentFont,
              lineHeight: percentFont + 8,
              letterSpacing: -percentFont * 0.05,
            },
          ]}
        >
          {summary.percent}%
        </AppText>

        <View
          style={[
            styles.dots,
            { width: gridWidth, rowGap: dotGap, columnGap: dotGap },
          ]}
        >
          {Array.from({ length: TOTAL_DOTS }, (_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  width: dotSize,
                  height: dotSize,
                  borderRadius: dotSize / 2,
                },
                index < filled ? styles.dotOn : styles.dotOff,
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 20,
    ...softShadow,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 15,
    lineHeight: 19,
    color: colors.muted,
    letterSpacing: -0.1,
  },
  count: {
    fontSize: 14.5,
    lineHeight: 19,
    color: colors.ink,
    letterSpacing: -0.15,
    marginLeft: 12,
    flexShrink: 1,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  percent: {
    color: '#1F1F21',
    includeFontPadding: false,
  },
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  dot: {},
  dotOn: {
    backgroundColor: colors.green,
  },
  dotOff: {
    backgroundColor: '#E8E8EB',
  },
});
