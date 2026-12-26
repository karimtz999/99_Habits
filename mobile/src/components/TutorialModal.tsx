import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors, softShadow } from '@/theme';
import { hapticLight, hapticSelect } from '@/utils/haptics';

type Slide = {
  eyebrow: string;
  title: string;
  body: string;
  icon: React.ReactNode;
  preview: Array<{ icon: React.ReactNode; label: string }>;
};

const SLIDES: Slide[] = [
  {
    eyebrow: 'welcome · sample tour',
    title: 'Task Streak',
    body:
      'Everything you see right now is a sample plan made for learning the app. Ten small tasks today, a 35-day streak and a full calendar of history — all here for you to poke around.',
    icon: <Ionicons name="sparkles-outline" size={34} color={colors.green} />,
    preview: [
      { icon: <Ionicons name="list-outline" size={17} color={colors.green} />, label: '10 sample tasks today' },
      { icon: <Ionicons name="flame-outline" size={17} color={colors.orangeDot} />, label: '35-day demo streak' },
      { icon: <Ionicons name="calendar-outline" size={17} color={colors.ink} />, label: '50 days of history' },
    ],
  },
  {
    eyebrow: 'step 1 · plan your day',
    title: 'your tasks, your day',
    body:
      'The Task management tab holds the selected day. Swipe the week strip, tap a day in Calendar, start a focus timer or check things off. Everything you change here only touches the sample plan until you sign in.',
    icon: <MaterialCommunityIcons name="checkbox-marked-circle-outline" size={36} color={colors.green} />,
    preview: [
      { icon: <Ionicons name="play-circle-outline" size={17} color={colors.ink} />, label: 'focus timer on every task' },
      { icon: <Ionicons name="checkmark-circle-outline" size={17} color={colors.green} />, label: 'check tasks off as you go' },
    ],
  },
  {
    eyebrow: 'step 2 · repeat on autopilot',
    title: 'habits that repeat',
    body:
      'In New tasks you can make something repeat: every day, every week, every month or every year. Perfect for a daily routine, a weekly review or a bill that comes once a month.',
    icon: <Ionicons name="repeat-outline" size={34} color={colors.green} />,
    preview: [
      { icon: <Ionicons name="sunny-outline" size={17} color={colors.orangeDot} />, label: 'every day' },
      { icon: <Ionicons name="calendar-number-outline" size={17} color={colors.ink} />, label: 'every week · month · year' },
    ],
  },
  {
    eyebrow: 'step 3 · keep the flame',
    title: 'one day at a time',
    body:
      'Finish at least one task on a planned day and your streak grows. Green means all done, orange means partly done, red means missed, and rest days never break the chain.',
    icon: <Ionicons name="flame-outline" size={34} color={colors.orangeDot} />,
    preview: [
      { icon: <Ionicons name="ellipse" size={12} color={colors.greenBright} />, label: 'all done' },
      { icon: <Ionicons name="ellipse" size={12} color={colors.orangeDot} />, label: 'partly done' },
      { icon: <Ionicons name="ellipse" size={12} color={colors.danger} />, label: 'missed' },
    ],
  },
  {
    eyebrow: 'your turn',
    title: 'start from zero',
    body:
      'The sample tour stays available as a demo. When you continue with Google you get your own account — empty, private and ready for real life. You can reset it back to zero whenever you want from the Account tab.',
    icon: <Ionicons name="person-circle-outline" size={36} color={colors.green} />,
    preview: [
      { icon: <Ionicons name="person-outline" size={17} color={colors.green} />, label: 'sign in with your Google account' },
      { icon: <Ionicons name="file-tray-outline" size={17} color={colors.ink} />, label: 'your plan starts completely empty' },
      { icon: <Ionicons name="refresh-outline" size={17} color={colors.green} />, label: 'reset everything to zero anytime' },
    ],
  },
];

/**
 * First-run tour over the sample data. Shown once per device; the last slide
 * asks the visitor to sign in, and signing in switches to their own empty plan.
 */
export function TutorialModal() {
  const insets = useSafeAreaInsets();
  const { ready, user, tutorialSeen, completeTutorial, config } = useAuth();
  const { openSignIn } = useApp();
  const [index, setIndex] = useState(0);

  const visible = ready && !tutorialSeen && !user;

  useEffect(() => {
    if (visible) setIndex(0);
  }, [visible]);

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  const finish = useCallback(() => {
    hapticSelect();
    void completeTutorial();
  }, [completeTutorial]);

  const next = useCallback(() => {
    if (isLast) return;
    hapticSelect();
    setIndex((value) => Math.min(SLIDES.length - 1, value + 1));
  }, [isLast]);

  const back = useCallback(() => {
    if (index === 0) return;
    hapticLight();
    setIndex((value) => Math.max(0, value - 1));
  }, [index]);

  const signInAfterTour = useCallback(() => {
    hapticSelect();
    void completeTutorial();
    openSignIn();
  }, [completeTutorial, openSignIn]);

  const signInLabel =
    config?.googleEnabled
      ? 'Continue with Google'
      : config?.localLoginEnabled || config === null
        ? 'Sign in with Google account'
        : 'Set up sign in';

  return (
    <Modal visible={visible} animationType="fade" transparent={false} onRequestClose={finish}>
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.topRow}>
          <View style={styles.tourPill}>
            <Ionicons name="flask-outline" size={14} color={colors.green} />
            <AppText weight="semibold" style={styles.tourPillText}>
              sample tour
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip tutorial"
            hitSlop={8}
            onPress={finish}
            style={({ pressed }) => [styles.skipButton, pressed && styles.pressed]}
          >
            <AppText weight="medium" style={styles.skipText}>
              skip
            </AppText>
          </Pressable>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.slideWrap}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View style={styles.iconCircle}>{slide.icon}</View>
            <AppText weight="semibold" style={styles.eyebrow}>
              {slide.eyebrow}
            </AppText>
            <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
              {slide.title}
            </AppText>
            <AppText style={styles.body}>{slide.body}</AppText>

            <View style={styles.previewBox}>
              {slide.preview.map((item) => (
                <View key={item.label} style={styles.previewRow}>
                  <View style={styles.previewIcon}>{item.icon}</View>
                  <AppText style={styles.previewText}>{item.label}</AppText>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.dotsRow}>
          {SLIDES.map((item, dotIndex) => (
            <View
              key={item.title}
              style={[styles.dot, dotIndex === index && styles.dotActive]}
            />
          ))}
        </View>

        {isLast ? (
          <View style={styles.lastActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign in after tutorial"
              onPress={signInAfterTour}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}
            >
              <View style={styles.googleDot}>
                <Ionicons name="logo-google" size={16} color="#4285F4" />
              </View>
              <AppText weight="semibold" style={styles.primaryText}>
                {signInLabel}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Finish tutorial and explore the sample"
              onPress={finish}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <AppText weight="semibold" style={styles.secondaryText}>
                explore the sample first
              </AppText>
            </Pressable>
          </View>
        ) : (
          <View style={styles.navRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous tutorial step"
              disabled={index === 0}
              onPress={back}
              style={({ pressed }) => [
                styles.backButton,
                index === 0 && styles.backHidden,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="arrow-back" size={19} color={colors.ink} />
              <AppText weight="semibold" style={styles.backText}>
                back
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next tutorial step"
              onPress={next}
              style={({ pressed }) => [styles.nextButton, pressed && styles.primaryPressed]}
            >
              <AppText weight="semibold" style={styles.primaryText}>
                next
              </AppText>
              <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
  },
  flex: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    height: 44,
  },
  tourPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DDF2E8',
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 12,
  },
  tourPillText: {
    fontSize: 12.5,
    color: '#0B5A43',
    letterSpacing: 0.1,
  },
  skipButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    color: colors.muted,
  },
  slideWrap: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 16,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    ...softShadow,
  },
  iconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  eyebrow: {
    fontSize: 12.5,
    lineHeight: 17,
    letterSpacing: 0.5,
    color: colors.green,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
    color: colors.ink,
    marginTop: 4,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    color: '#5B5B62',
    marginTop: 10,
  },
  previewBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
    marginTop: 20,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  previewIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    color: '#3B3B40',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 26,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D5D5DB',
  },
  dotActive: {
    width: 22,
    backgroundColor: colors.ink,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  backButton: {
    height: 56,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...softShadow,
  },
  backHidden: {
    opacity: 0,
  },
  backText: {
    fontSize: 15,
    color: colors.ink,
  },
  nextButton: {
    flex: 1,
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  lastActions: {
    gap: 10,
    marginTop: 4,
  },
  primaryButton: {
    height: 58,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16.5,
    letterSpacing: -0.15,
  },
  primaryPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  secondaryButton: {
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontSize: 14.5,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
