import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { colors } from '@/theme';
import type { Task } from '@/types';
import { recurrenceLabel } from '@/utils/recurrence';

type TaskRowProps = {
  task: Task;
  onStart: (task: Task) => void;
  onToggle: (task: Task) => void;
};

/**
 * One row of the task list card:
 * status tags + title on the left, big circular action button on the right.
 */
export const TaskRow = React.memo(function TaskRow({ task, onStart, onToggle }: TaskRowProps) {
  const handleAction = () => {
    if (task.completed) {
      onToggle(task);
    } else {
      onStart(task);
    }
  };

  return (
    <View style={styles.row}>
      <View style={styles.content}>
        <View style={styles.tags}>
          {task.completed ? (
            <View style={[styles.pill, styles.donePill]}>
              <Ionicons name="checkmark" size={14} color={colors.greenSoftText} />
              <AppText weight="medium" style={[styles.pillText, styles.doneText]}>
                done
              </AppText>
            </View>
          ) : task.important ? (
            <View style={[styles.pill, styles.importantPill]}>
              <MaterialCommunityIcons
                name="chevron-double-up"
                size={15}
                color={colors.orangeText}
              />
              <AppText weight="medium" style={[styles.pillText, styles.importantText]}>
                very important
              </AppText>
            </View>
          ) : null}

          <View style={[styles.pill, styles.durationPill]}>
            <AppText weight="medium" style={[styles.pillText, styles.durationText]}>
              {task.durationMin} min
            </AppText>
          </View>

          {task.recurrence !== 'none' ? (
            <View style={[styles.pill, styles.repeatPill]}>
              <Ionicons name="repeat" size={13} color="#0B5A43" />
              <AppText weight="medium" style={[styles.pillText, styles.repeatText]}>
                {recurrenceLabel(task.recurrence)}
              </AppText>
            </View>
          ) : null}
        </View>

        <AppText
          weight="medium"
          style={[styles.title, task.completed && styles.titleDone]}
        >
          {task.title}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          task.completed
            ? `Mark ${task.title} as not done`
            : `Start focus timer for ${task.title}`
        }
        onPress={handleAction}
        style={({ pressed }) => [
          styles.action,
          task.completed ? styles.actionDone : styles.actionStart,
          pressed && styles.actionPressed,
        ]}
      >
        {task.completed ? (
          <Ionicons name="checkmark" size={26} color="#A0A0A6" />
        ) : (
          <AppText weight="medium" style={styles.actionText}>
            start
          </AppText>
        )}
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 23,
  },
  content: {
    flex: 1,
    marginRight: 14,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  pill: {
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pillText: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  importantPill: {
    backgroundColor: colors.orangeSoft,
    paddingLeft: 9,
  },
  importantText: {
    color: colors.orangeText,
  },
  durationPill: {
    backgroundColor: colors.surfaceMuted,
  },
  durationText: {
    color: '#2C2C30',
  },
  repeatPill: {
    backgroundColor: '#DDF2E8',
    paddingLeft: 9,
  },
  repeatText: {
    color: '#0B5A43',
  },
  donePill: {
    backgroundColor: colors.greenSoft,
    paddingLeft: 9,
  },
  doneText: {
    color: colors.greenSoftText,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.55,
    color: colors.ink,
  },
  titleDone: {
    color: '#9A9AA1',
    textDecorationLine: 'line-through',
    textDecorationColor: '#A3A3A9',
  },
  action: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionStart: {
    backgroundColor: '#1D1D1F',
  },
  actionDone: {
    backgroundColor: '#EFEFF1',
  },
  actionPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
});
