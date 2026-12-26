import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { hapticSelect } from '@/utils/haptics';

/**
 * One-time beta notice shown after the first-run tour is done:
 * "You're on the beta! Tap Feedback anytime to report a bug or share an idea."
 * It stays until the user closes it or opens Feedback, then never returns.
 */
export function BetaBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const { tutorialSeen, betaBannerSeen, dismissBetaBanner } = useAuth();
  const { openFeedback } = useApp();

  if (!tutorialSeen || betaBannerSeen) return null;

  const dismiss = () => {
    hapticSelect();
    void dismissBetaBanner();
  };

  return (
    <View style={[styles.banner, style]} testID="beta-banner">
      <View style={styles.iconWrap}>
        <Ionicons name="megaphone-outline" size={17} color="#FFFFFF" />
      </View>

      <View style={styles.copy}>
        <AppText weight="semibold" style={styles.title}>
          You&apos;re on the beta!
        </AppText>
        <AppText style={styles.body}>
          Tap Feedback anytime to report a bug or share an idea.
        </AppText>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open feedback from beta banner"
          onPress={() => {
            hapticSelect();
            openFeedback();
            void dismissBetaBanner();
          }}
          style={({ pressed }) => [styles.feedbackButton, pressed && styles.pressed]}
          testID="beta-banner-feedback"
        >
          <AppText weight="semibold" style={styles.feedbackButtonText}>
            Feedback
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss beta banner"
          hitSlop={8}
          onPress={dismiss}
          style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          testID="beta-banner-close"
        >
          <Ionicons name="close" size={15} color="#C9C9D1" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#1D1D1F',
    borderRadius: 20,
    paddingLeft: 12,
    paddingRight: 10,
    paddingVertical: 11,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 13.5,
    lineHeight: 17,
    color: '#FFFFFF',
    letterSpacing: -0.05,
  },
  body: {
    fontSize: 12,
    lineHeight: 16,
    color: '#C9C9D1',
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  feedbackButton: {
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackButtonText: {
    fontSize: 12.5,
    color: '#1D1D1F',
  },
  closeButton: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
