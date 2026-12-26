import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { createTask, getErrorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { DemoBanner } from '@/components/DemoBanner';
import { useApp } from '@/context/AppContext';
import { colors, softShadow } from '@/theme';
import type { Recurrence } from '@/types';
import {
  RECURRENCE_OPTIONS,
  describeRecurrence,
  recurrenceLabel,
} from '@/utils/recurrence';
import {
  addDays,
  daysFromToday,
  formatCompactDate,
  todayISO,
  weekdayLong,
} from '@/utils/date';
import {
  hapticError,
  hapticLight,
  hapticSelect,
  hapticSuccess,
} from '@/utils/haptics';

const DURATION_OPTIONS = [15, 30, 50, 90, 120] as const;
const DEFAULT_DURATION = 50;
const MAX_DURATION_MIN = 600;
const MAX_TITLE_LENGTH = 140;

/**
 * New tasks — light form that POSTs to the backend, then jumps back to the
 * Task management tab with the chosen day selected.
 */
export default function NewTaskScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    selectedDate,
    setSelectedDate,
    bumpDataVersion,
    showToast,
  } = useApp();

  const [title, setTitle] = useState('');
  const [selectedDuration, setSelectedDuration] = useState<number | null>(DEFAULT_DURATION);
  const [customDuration, setCustomDuration] = useState('');
  const [customFocused, setCustomFocused] = useState(false);
  const [important, setImportant] = useState(false);
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [date, setDate] = useState(selectedDate);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const titleRef = useRef(title);
  titleRef.current = title;
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;
  const customInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // When the user comes here from Calendar with a new selected day, use it as
  // the form's day as long as they haven't started writing a task yet.
  useFocusEffect(
    useCallback(() => {
      if (!titleRef.current.trim()) {
        setDate(selectedDateRef.current);
        setFormError(null);
      }
    }, []),
  );

  const customTrimmed = customDuration.trim();
  const isUsingCustom = customTrimmed.length > 0;
  const activeDuration = isUsingCustom ? Number(customTrimmed) : selectedDuration;

  const clearError = () => {
    if (formError) setFormError(null);
  };

  const selectChip = (value: number) => {
    hapticSelect();
    setSelectedDuration(value);
    setCustomDuration('');
    setCustomFocused(false);
    customInputRef.current?.blur();
    clearError();
  };

  const handleCustomChange = (text: string) => {
    const digits = text.replace(/[^0-9]/g, '').slice(0, 3);
    setCustomDuration(digits);
    if (digits.length > 0) {
      setSelectedDuration(null);
    } else {
      setSelectedDuration(DEFAULT_DURATION);
    }
    clearError();
  };

  const toggleImportant = () => {
    hapticLight();
    setImportant((value) => !value);
  };

  const selectRecurrence = (value: Recurrence) => {
    hapticSelect();
    setRecurrence(value);
    clearError();
  };

  const shiftDay = (delta: -1 | 1) => {
    hapticSelect();
    const next = addDays(date, delta);
    setDate(next);
    setSelectedDate(next);
    clearError();
  };

  const jumpToToday = () => {
    if (date === todayISO()) return;
    hapticSelect();
    const today = todayISO();
    setDate(today);
    setSelectedDate(today);
    clearError();
  };

  const handleSubmit = async () => {
    if (submitting) return;

    const cleanTitle = title.trim().replace(/\s+/g, ' ');
    if (!cleanTitle) {
      hapticError();
      setFormError('Give your task a name first.');
      return;
    }

    const duration = isUsingCustom ? Number(customTrimmed) : selectedDuration;
    if (
      duration === null ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > MAX_DURATION_MIN
    ) {
      hapticError();
      setFormError(`Duration must be a whole number between 1 and ${MAX_DURATION_MIN} minutes.`);
      return;
    }

    Keyboard.dismiss();
    setSubmitting(true);
    setFormError(null);

    try {
      await createTask({
        title: cleanTitle,
        durationMin: duration,
        important,
        date,
        recurrence,
      });

      hapticSuccess();
      bumpDataVersion();
      setSelectedDate(date);
      showToast(
        recurrence === 'none'
          ? 'Task added to your day'
          : `Repeating plan saved — ${recurrenceLabel(recurrence)}`,
      );

      // Reset the form for the next task and show the day it was saved to.
      setTitle('');
      setSelectedDuration(DEFAULT_DURATION);
      setCustomDuration('');
      setCustomFocused(false);
      setImportant(false);
      setRecurrence('none');
      setDate(date);

      router.navigate('/');
    } catch (caught) {
      hapticError();
      setFormError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  const diff = daysFromToday(date);
  const dayPrimary =
    diff === 0
      ? 'today'
      : diff === 1
        ? 'tomorrow'
        : diff === -1
          ? 'yesterday'
          : weekdayLong(date);
  const daySecondary = formatCompactDate(date);
  const canSubmit = title.trim().length > 0 && !submitting;

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="new-task-screen">
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: 136 + insets.bottom },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <AppText weight="semibold" style={styles.eyebrow}>
              capture it
            </AppText>
            <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
              new task
            </AppText>
            <AppText style={styles.subtitle}>
              A clear plan beats a busy mind. What are we making room for?
            </AppText>
          </View>

          <DemoBanner style={styles.demoBanner} />

          <View style={styles.card}>
            {/* Task name */}
            <View style={styles.field}>
              <AppText weight="semibold" style={styles.label}>
                what needs doing?
              </AppText>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  clearError();
                }}
                placeholder="e.g. Review project brief"
                placeholderTextColor="#ADADB4"
                style={styles.input}
                maxLength={MAX_TITLE_LENGTH}
                autoCapitalize="sentences"
                autoCorrect
                returnKeyType="done"
                onSubmitEditing={() => Keyboard.dismiss()}
                selectionColor={colors.green}
                accessibilityLabel="Task name"
              />
            </View>

            {/* Duration */}
            <View style={styles.field}>
              <AppText weight="semibold" style={styles.label}>
                how long?
              </AppText>
              <View style={styles.chipsWrap}>
                {DURATION_OPTIONS.map((value) => {
                  const active = !isUsingCustom && selectedDuration === value;
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`${value} minutes`}
                      onPress={() => selectChip(value)}
                      style={({ pressed }) => [
                        styles.chip,
                        active && styles.chipActive,
                        pressed && styles.chipPressed,
                      ]}
                    >
                      <AppText
                        weight="medium"
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {value} min
                      </AppText>
                    </Pressable>
                  );
                })}

                <View
                  style={[
                    styles.customWrap,
                    (customFocused || isUsingCustom) && styles.customWrapActive,
                  ]}
                >
                  <TextInput
                    ref={customInputRef}
                    value={customDuration}
                    onChangeText={handleCustomChange}
                    onFocus={() => setCustomFocused(true)}
                    onBlur={() => setCustomFocused(false)}
                    placeholder="other"
                    placeholderTextColor="#A9A9B0"
                    keyboardType="number-pad"
                    maxLength={3}
                    returnKeyType="done"
                    style={styles.customInput}
                    selectionColor={colors.green}
                    accessibilityLabel="Custom duration in minutes"
                  />
                  <AppText
                    weight="medium"
                    style={[
                      styles.customSuffix,
                      isUsingCustom && styles.customSuffixActive,
                    ]}
                  >
                    min
                  </AppText>
                </View>
              </View>
            </View>

            {/* Priority */}
            <View style={styles.field}>
              <AppText weight="semibold" style={styles.label}>
                priority
              </AppText>
              <View style={styles.priorityRow}>
                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: important }}
                  accessibilityLabel="Mark as very important"
                  onPress={toggleImportant}
                  style={({ pressed }) => [
                    styles.importantToggle,
                    important && styles.importantToggleOn,
                    pressed && styles.chipPressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="chevron-double-up"
                    size={18}
                    color={important ? colors.orangeText : colors.muted}
                  />
                  <AppText
                    weight="medium"
                    style={[
                      styles.importantLabel,
                      important && styles.importantLabelOn,
                    ]}
                  >
                    very important
                  </AppText>
                </Pressable>
                <AppText style={styles.hint}>
                  {important ? 'we’ll flag it' : 'optional'}
                </AppText>
              </View>
            </View>

            {/* Repeat */}
            <View style={styles.field}>
              <AppText weight="semibold" style={styles.label}>
                repeat?
              </AppText>
              <View style={styles.chipsWrap}>
                {RECURRENCE_OPTIONS.map((option) => {
                  const active = recurrence === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={`Repeat ${option.chip}`}
                      onPress={() => selectRecurrence(option.value)}
                      style={({ pressed }) => [
                        styles.chip,
                        active && styles.chipActive,
                        pressed && styles.chipPressed,
                      ]}
                    >
                      <AppText
                        weight="medium"
                        style={[styles.chipText, active && styles.chipTextActive]}
                      >
                        {option.chip}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.repeatNote}>
                <Ionicons name="repeat" size={15} color={colors.green} />
                <AppText style={styles.repeatNoteText}>
                  {describeRecurrence(recurrence, date)}
                </AppText>
              </View>
            </View>

            {/* Day */}
            <View style={[styles.field, styles.lastField]}>
              <AppText weight="semibold" style={styles.label}>
                {recurrence === 'none' ? 'which day?' : 'start day'}
              </AppText>
              <View style={styles.dayStepper}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous day"
                  hitSlop={6}
                  onPress={() => shiftDay(-1)}
                  style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
                >
                  <Ionicons name="chevron-back" size={20} color={colors.ink} />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${dayPrimary}, ${daySecondary}. Tap for today`}
                  onPress={jumpToToday}
                  style={({ pressed }) => [styles.dayCenter, pressed && styles.pressed]}
                >
                  <AppText weight="semibold" style={styles.dayPrimary}>
                    {dayPrimary}
                  </AppText>
                  <AppText style={styles.daySecondary}>{daySecondary}</AppText>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next day"
                  hitSlop={6}
                  onPress={() => shiftDay(1)}
                  style={({ pressed }) => [styles.stepButton, pressed && styles.pressed]}
                >
                  <Ionicons name="chevron-forward" size={20} color={colors.ink} />
                </Pressable>
              </View>
            </View>

            {formError ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
                <AppText style={styles.errorText}>{formError}</AppText>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add task"
              accessibilityState={{ disabled: submitting }}
              onPress={() => void handleSubmit()}
              disabled={submitting}
              style={({ pressed }) => [
                styles.submitButton,
                !canSubmit && styles.submitIdle,
                pressed && canSubmit && styles.submitPressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <AppText weight="semibold" style={styles.submitText}>
                    add task
                  </AppText>
                  <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
                </>
              )}
            </Pressable>
          </View>

          <AppText style={styles.footnote}>
            {recurrence === 'none' ? 'Saved to' : 'Starts'}{' '}
            {diff === 0 ? 'today' : diff === 1 ? 'tomorrow' : daySecondary} · {activeDuration ?? '—'} min ·{' '}
            {recurrence === 'none' ? 'once' : `repeats ${recurrenceLabel(recurrence)}`}
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  header: {
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  demoBanner: {
    marginBottom: 16,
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
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    marginTop: 6,
    maxWidth: 310,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
    ...softShadow,
  },
  field: {
    marginBottom: 22,
  },
  lastField: {
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    color: colors.muted,
    marginBottom: 10,
  },
  input: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 16,
    fontSize: 17,
    fontFamily: 'Inter_500Medium',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    height: 42,
    paddingHorizontal: 15,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.ink,
  },
  chipPressed: {
    opacity: 0.82,
  },
  chipText: {
    fontSize: 14,
    lineHeight: 18,
    color: '#55555C',
    letterSpacing: -0.1,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  customWrap: {
    height: 42,
    width: 116,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 12,
    paddingRight: 12,
  },
  customWrapActive: {
    borderColor: colors.ink,
    backgroundColor: '#FFFFFF',
  },
  customInput: {
    flex: 1,
    // Web inputs default to min-width:auto, which would push the "min" suffix out.
    minWidth: 0,
    height: 40,
    padding: 0,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: colors.ink,
    textAlign: 'center',
  },
  customSuffix: {
    fontSize: 12.5,
    color: colors.muted,
    marginLeft: 3,
  },
  customSuffixActive: {
    color: colors.inkSoft,
  },
  priorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  repeatNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: '#DDF2E8',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 11,
  },
  repeatNoteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: '#195744',
  },
  importantToggle: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  importantToggleOn: {
    backgroundColor: colors.orangeSoft,
  },
  importantLabel: {
    fontSize: 14.5,
    letterSpacing: -0.1,
    color: '#5C5C63',
  },
  importantLabelOn: {
    color: colors.orangeText,
  },
  hint: {
    fontSize: 12.5,
    color: colors.muted,
    marginLeft: 10,
  },
  dayStepper: {
    height: 62,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  stepButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  dayPrimary: {
    fontSize: 15.5,
    lineHeight: 20,
    letterSpacing: -0.15,
    color: colors.ink,
  },
  daySecondary: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
    marginTop: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 14,
    marginBottom: 2,
  },
  errorText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.danger,
  },
  submitButton: {
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  submitIdle: {
    opacity: 0.42,
  },
  submitPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  pressed: {
    opacity: 0.65,
  },
  footnote: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 14,
  },
});
