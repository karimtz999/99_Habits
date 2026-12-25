import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { getErrorMessage } from '@/api/client';
import { colors, softShadow } from '@/theme';
import type { Task } from '@/types';
import { formatClock } from '@/utils/date';
import { hapticError, hapticLight, hapticSuccess } from '@/utils/haptics';

type TimerSheetProps = {
  task: Task;
  onClose: () => void;
  onComplete: (task: Task) => Promise<void>;
};

/**
 * Focus-session bottom sheet. Opens when "start" is tapped, counts down the
 * task's duration and marks the task done when the timer ends (or when the
 * user taps complete).
 */
export function TimerSheet({ task, onClose, onComplete }: TimerSheetProps) {
  const insets = useSafeAreaInsets();
  const totalSeconds = task.durationMin * 60;

  const [remaining, setRemaining] = useState(totalSeconds);
  const [running, setRunning] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busyRef = useRef(false);
  const finishedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onCloseRef = useRef(onClose);
  onCompleteRef.current = onComplete;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!running) return undefined;
    const interval = setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  const finish = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);

    try {
      await onCompleteRef.current(task);
      hapticSuccess();
      onCloseRef.current();
    } catch (caught) {
      busyRef.current = false;
      setBusy(false);
      setError(getErrorMessage(caught));
      hapticError();
    }
  }, [task]);

  useEffect(() => {
    if (remaining <= 0 && !finishedRef.current) {
      finishedRef.current = true;
      setRunning(false);
      void finish();
    }
  }, [remaining, finish]);

  const handleClose = () => {
    if (busyRef.current) return;
    hapticLight();
    onCloseRef.current();
  };

  const toggleRunning = () => {
    if (busy || remaining <= 0) return;
    hapticLight();
    setRunning((value) => !value);
  };

  const progress = totalSeconds === 0 ? 0 : (totalSeconds - remaining) / totalSeconds;
  const progressWidth = `${Math.min(100, Math.max(0, progress * 100))}%` as `${number}%`;
  const statusLabel =
    remaining <= 0 ? "time's up" : running ? 'focusing…' : 'paused';

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessibilityLabel="Dismiss focus session"
        />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
          <View style={styles.grabber} />

          <View style={styles.topRow}>
            <View style={styles.sessionPill}>
              <View style={[styles.statusDot, !running && styles.statusDotPaused]} />
              <AppText weight="medium" style={styles.sessionText}>
                focus session
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close focus session"
              onPress={handleClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={colors.nightMuted} />
            </Pressable>
          </View>

          <AppText weight="semibold" style={styles.title}>
            {task.title}
          </AppText>

          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <Ionicons name="time-outline" size={14} color={colors.nightMuted} />
              <AppText style={styles.metaText}>{task.durationMin} min planned</AppText>
            </View>
            {task.important ? (
              <View style={[styles.metaPill, styles.importantPill]}>
                <MaterialCommunityIcons
                  name="chevron-double-up"
                  size={15}
                  color="#F1B877"
                />
                <AppText style={[styles.metaText, styles.importantText]}>
                  very important
                </AppText>
              </View>
            ) : null}
          </View>

          <View style={styles.timerBlock}>
            <AppText
              weight="semibold"
              allowFontScaling={false}
              style={styles.timer}
            >
              {formatClock(remaining)}
            </AppText>
            <AppText style={styles.statusText}>{statusLabel}</AppText>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={16} color={colors.nightDanger} />
              <AppText style={styles.errorText}>{error}</AppText>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={running ? 'Pause timer' : 'Resume timer'}
              onPress={toggleRunning}
              disabled={busy || remaining <= 0}
              style={({ pressed }) => [
                styles.secondaryButton,
                (busy || remaining <= 0) && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={running ? 'pause' : 'play'}
                size={17}
                color={colors.nightInk}
              />
              <AppText weight="semibold" style={styles.secondaryButtonText}>
                {running ? 'pause' : 'resume'}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Complete task now"
              onPress={() => void finish()}
              disabled={busy}
              style={({ pressed }) => [
                styles.primaryButton,
                busy && styles.disabled,
                pressed && styles.pressed,
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="checkmark" size={19} color="#FFFFFF" />
              )}
              <AppText weight="semibold" style={styles.primaryButtonText}>
                complete
              </AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 10, 0.62)',
  },
  sheet: {
    backgroundColor: colors.nightSheet,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 12,
    ...softShadow,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#3C3C43',
    alignSelf: 'center',
    marginBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sessionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(68, 194, 151, 0.14)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#66D7B0',
  },
  statusDotPaused: {
    backgroundColor: '#E0A04B',
  },
  sessionText: {
    color: '#7ADBB9',
    fontSize: 13,
    letterSpacing: 0.1,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2A2A2F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.nightInk,
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.6,
    marginTop: 16,
    paddingRight: 8,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  metaPill: {
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#2A2A2F',
  },
  metaText: {
    color: colors.nightMuted,
    fontSize: 12.5,
  },
  importantPill: {
    backgroundColor: 'rgba(241, 184, 119, 0.12)',
  },
  importantText: {
    color: '#F1B877',
  },
  timerBlock: {
    alignItems: 'center',
    marginTop: 22,
  },
  timer: {
    color: colors.nightInk,
    fontSize: 66,
    lineHeight: 74,
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
  statusText: {
    color: colors.nightMuted,
    fontSize: 13.5,
    marginTop: 2,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#303036',
    overflow: 'hidden',
    marginTop: 20,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#45C297',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 14,
  },
  errorText: {
    color: colors.nightDanger,
    fontSize: 13.5,
    lineHeight: 19,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  secondaryButton: {
    flex: 1,
    height: 56,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#3E3E45',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 7,
  },
  secondaryButtonText: {
    color: colors.nightInk,
    fontSize: 15.5,
  },
  primaryButton: {
    flex: 1,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#1F9773',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
