import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { STREAK_COLORS } from '@/constants/streak';
import { colors, softShadow } from '@/theme';

type StreakHelpSheetProps = {
  visible: boolean;
  onClose: () => void;
};

type MarkerKind = 'done' | 'partial' | 'missed' | 'rest' | 'today';

const RULES: Array<{ marker: MarkerKind; title: string; body: string }> = [
  {
    marker: 'done',
    title: 'green day',
    body: 'Every task finished. A flame joins your week and the day counts toward your streak.',
  },
  {
    marker: 'partial',
    title: 'orange day',
    body: 'Today while it is still in progress, or any past day where at least one task got done. Orange days count toward your streak.',
  },
  {
    marker: 'missed',
    title: 'red day',
    body: 'Tasks were planned but none got done. A red × breaks the streak.',
  },
  {
    marker: 'rest',
    title: 'rest day',
    body: 'Nothing planned. It neither adds to nor breaks the streak.',
  },
  {
    marker: 'today',
    title: 'today',
    body: 'Counts as soon as you check something off. Until then, your streak runs up to yesterday.',
  },
];

function RuleMarker({ kind }: { kind: MarkerKind }) {
  if (kind === 'partial') {
    return (
      <View style={[styles.markerCircle, { backgroundColor: STREAK_COLORS.partial }]}>
        <AppText weight="bold" style={styles.markerBang} allowFontScaling={false}>
          !
        </AppText>
      </View>
    );
  }

  if (kind === 'missed') {
    return (
      <View style={[styles.markerCircle, { backgroundColor: STREAK_COLORS.missed }]}>
        <Ionicons name="close" size={17} color="#FFFFFF" />
      </View>
    );
  }

  if (kind === 'rest') {
    return (
      <Svg width={28} height={28} viewBox="0 0 28 28">
        <Circle
          cx={14}
          cy={14}
          r={11.5}
          fill="none"
          stroke={STREAK_COLORS.dashed}
          strokeWidth={1.6}
          strokeDasharray="3.5 3.5"
        />
      </Svg>
    );
  }

  if (kind === 'today') {
    return <View style={[styles.markerCircle, { backgroundColor: STREAK_COLORS.ink }]} />;
  }

  return <View style={[styles.markerCircle, { backgroundColor: STREAK_COLORS.done }]} />;
}

/** Light bottom sheet explaining how the streak is counted. */
export function StreakHelpSheet({ visible, onClose }: StreakHelpSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Dismiss streak guide"
        />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
          <View style={styles.grabber} />

          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <AppText weight="semibold" style={styles.eyebrow}>
                how it works
              </AppText>
              <AppText weight="semibold" style={styles.title}>
                your streak
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close streak guide"
              hitSlop={8}
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <AppText style={styles.subtitle}>
            Your streak is built from the tasks you finish each day.
          </AppText>

          <View style={styles.rules}>
            {RULES.map((rule) => (
              <View key={rule.marker} style={styles.ruleRow}>
                <View style={styles.markerSlot}>
                  <RuleMarker kind={rule.marker} />
                </View>
                <View style={styles.ruleCopy}>
                  <AppText weight="semibold" style={styles.ruleTitle}>
                    {rule.title}
                  </AppText>
                  <AppText style={styles.ruleBody}>{rule.body}</AppText>
                </View>
              </View>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Got it"
            onPress={onClose}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <AppText weight="semibold" style={styles.buttonText}>
              got it
            </AppText>
          </Pressable>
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
    backgroundColor: 'rgba(12, 12, 14, 0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 12,
    ...softShadow,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9D9DF',
    alignSelf: 'center',
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerCopy: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    color: colors.green,
    fontSize: 11.5,
    letterSpacing: 0.6,
  },
  title: {
    color: colors.ink,
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.6,
    marginTop: 3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  subtitle: {
    color: STREAK_COLORS.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  rules: {
    marginTop: 16,
    rowGap: 13,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  markerSlot: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 1,
  },
  markerCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerBang: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 19,
    marginTop: -1,
  },
  ruleCopy: {
    flex: 1,
  },
  ruleTitle: {
    color: colors.ink,
    fontSize: 14.5,
    letterSpacing: -0.1,
  },
  ruleBody: {
    color: STREAK_COLORS.muted,
    fontSize: 13.5,
    lineHeight: 19,
    marginTop: 2,
  },
  button: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  pressed: {
    opacity: 0.7,
  },
});
