import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { colors, softShadow } from '@/theme';
import { hapticSelect } from '@/utils/haptics';

type FeedbackButtonProps = {
  style?: StyleProp<ViewStyle>;
  label?: string;
  /** Icon-only pill for tight headers. */
  compact?: boolean;
};

/** Clear "Report a bug / Send feedback" button that opens the feedback sheet. */
export function FeedbackButton({
  style,
  label = 'Report a bug / Send feedback',
  compact = false,
}: FeedbackButtonProps) {
  const { openFeedback } = useApp();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        hapticSelect();
        openFeedback();
      }}
      style={({ pressed }) => [styles.button, compact && styles.compact, pressed && styles.pressed, style]}
      testID="feedback-button"
    >
      <Ionicons name="chatbubble-ellipses-outline" size={compact ? 15 : 17} color={colors.ink} />
      <AppText weight="semibold" style={[styles.text, compact && styles.compactText]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 50,
    borderRadius: 18,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    ...softShadow,
  },
  compact: {
    height: 36,
    borderRadius: 13,
    paddingHorizontal: 12,
    gap: 6,
    ...softShadow,
  },
  text: {
    fontSize: 14,
    letterSpacing: -0.1,
    color: colors.ink,
  },
  compactText: {
    fontSize: 12.5,
  },
  pressed: {
    opacity: 0.75,
  },
});
