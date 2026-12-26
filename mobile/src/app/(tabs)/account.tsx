import React, { useCallback, useRef, useState } from 'react';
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

import {
  deleteSeriesById,
  fetchAccountOverview,
  fetchSeries,
  getErrorMessage,
} from '@/api/client';
import { AppText } from '@/components/AppText';
import { BetaBanner } from '@/components/BetaBanner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FEEDBACK_EMAIL } from '@/constants/feedback';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors, softShadow } from '@/theme';
import type { AccountOverview, SeriesWithCounts } from '@/types';
import { hapticSelect, hapticSuccess } from '@/utils/haptics';
import { describeRecurrence, recurrenceSummary } from '@/utils/recurrence';

type LoadMode = 'initial' | 'refresh' | 'silent';

/**
 * Account — where the sample tour ends and a real, empty plan begins.
 * Signed-out visitors see how the tutorial works and can sign in or replay it.
 * Signed-in users see their profile, stats, repeating plans, reset-to-zero and
 * sign out.
 */
export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openSignIn, openFeedback, showToast, dataVersion, bumpDataVersion } = useApp();
  const { user, config, signOut, resetAccount, replayTutorial, refreshConfig } = useAuth();

  const [overview, setOverview] = useState<AccountOverview | null>(null);
  const [series, setSeries] = useState<SeriesWithCounts[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [stopTarget, setStopTarget] = useState<SeriesWithCounts | null>(null);
  const [stopBusy, setStopBusy] = useState(false);
  const [stopError, setStopError] = useState<string | null>(null);

  const requestId = useRef(0);
  const userId = user?.id ?? null;

  const load = useCallback(
    async (mode: LoadMode) => {
      if (!userId) {
        requestId.current += 1;
        setOverview(null);
        setSeries([]);
        setError(null);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const id = ++requestId.current;
      if (mode === 'initial') {
        setLoading(true);
        setError(null);
      } else if (mode === 'refresh') {
        setRefreshing(true);
        setError(null);
      }

      try {
        const [nextOverview, nextSeries] = await Promise.all([
          fetchAccountOverview(),
          fetchSeries(),
        ]);
        if (id !== requestId.current) return;
        setOverview(nextOverview);
        setSeries(nextSeries);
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
    [userId],
  );

  useFocusEffect(
    useCallback(() => {
      void load('initial');
      if (!userId) void refreshConfig();
    }, [dataVersion, load, refreshConfig, userId]),
  );

  const refresh = useCallback(() => {
    if (!userId) {
      void refreshConfig();
      return;
    }
    void load('refresh');
  }, [load, refreshConfig, userId]);

  const handleReset = useCallback(async () => {
    if (resetBusy) return;
    setResetBusy(true);
    setResetError(null);
    try {
      const nextOverview = await resetAccount();
      requestId.current += 1;
      setOverview(nextOverview);
      setSeries([]);
      setResetOpen(false);
      hapticSuccess();
    } catch (caught) {
      setResetError(getErrorMessage(caught));
    } finally {
      setResetBusy(false);
    }
  }, [resetAccount, resetBusy]);

  const handleStopSeries = useCallback(async () => {
    if (!stopTarget || stopBusy) return;
    setStopBusy(true);
    setStopError(null);
    try {
      await deleteSeriesById(stopTarget.id);
      setStopTarget(null);
      setSeries((previous) => previous.filter((item) => item.id !== stopTarget.id));
      hapticSuccess();
      bumpDataVersion();
      showToast('Repeating plan stopped');
    } catch (caught) {
      setStopError(getErrorMessage(caught));
    } finally {
      setStopBusy(false);
    }
  }, [bumpDataVersion, showToast, stopBusy, stopTarget]);

  const handleSignOut = useCallback(() => {
    hapticSelect();
    void signOut();
  }, [signOut]);

  const handleReplay = useCallback(() => {
    hapticSelect();
    void replayTutorial();
  }, [replayTutorial]);

  const handleOpenSignIn = useCallback(() => {
    hapticSelect();
    void refreshConfig();
    openSignIn();
  }, [openSignIn, refreshConfig]);

  const handleOpenFeedback = useCallback(() => {
    hapticSelect();
    openFeedback();
  }, [openFeedback]);

  const stats = overview?.stats;
  const displayName = user?.name?.trim() || 'Friend';
  const initials =
    displayName
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'T';
  const joinedLabel = user
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']} testID="account-screen">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: 128 + insets.bottom }]}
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
        <View style={styles.headerRow}>
          <View style={styles.header}>
            <AppText weight="semibold" style={styles.eyebrow}>
              your space
            </AppText>
            <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
              account
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Report a bug or send feedback"
            hitSlop={6}
            onPress={handleOpenFeedback}
            style={({ pressed }) => [styles.headerFeedback, pressed && styles.pressed]}
            testID="account-header-feedback"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={15} color={colors.green} />
            <AppText weight="semibold" style={styles.headerFeedbackText}>
              Feedback
            </AppText>
          </Pressable>
        </View>

        <BetaBanner style={styles.betaBanner} />

        {!user ? (
          <>
            <View style={styles.heroCard}>
              <View style={styles.heroIcon}>
                <Ionicons name="flask-outline" size={26} color={colors.green} />
              </View>
              <AppText weight="semibold" style={styles.heroTitle}>
                you&apos;re exploring the sample tour
              </AppText>
              <AppText style={styles.heroBody}>
                The 10 tasks, the history and the 35-day streak you see are demo data kept here so you
                can learn the app. Nothing you change in the tour touches a real account.
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sign in from account"
                onPress={handleOpenSignIn}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}
              >
                <View style={styles.googleDot}>
                  <Ionicons name="logo-google" size={16} color="#4285F4" />
                </View>
                <AppText weight="semibold" style={styles.primaryText}>
                  sign in with Google
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Replay tutorial"
                onPress={handleReplay}
                style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}
              >
                <Ionicons name="play-circle-outline" size={18} color={colors.ink} />
                <AppText weight="semibold" style={styles.ghostText}>
                  replay the tutorial
                </AppText>
              </Pressable>
            </View>

            <View style={styles.card}>
              <AppText weight="semibold" style={styles.cardLabel}>
                what you get with your own account
              </AppText>
              <View style={styles.perk}>
                <View style={styles.perkIcon}>
                  <Ionicons name="file-tray-outline" size={17} color={colors.green} />
                </View>
                <View style={styles.perkCopy}>
                  <AppText weight="semibold" style={styles.perkTitle}>
                    a clean plan from zero
                  </AppText>
                  <AppText style={styles.perkBody}>
                    Your tasks, calendar and streak start completely empty.
                  </AppText>
                </View>
              </View>
              <View style={styles.perk}>
                <View style={styles.perkIcon}>
                  <Ionicons name="repeat-outline" size={17} color={colors.green} />
                </View>
                <View style={styles.perkCopy}>
                  <AppText weight="semibold" style={styles.perkTitle}>
                    repeating tasks
                  </AppText>
                  <AppText style={styles.perkBody}>
                    Every day, every week, every month or every year — set it once.
                  </AppText>
                </View>
              </View>
              <View style={styles.perk}>
                <View style={styles.perkIcon}>
                  <Ionicons name="refresh-outline" size={17} color={colors.green} />
                </View>
                <View style={styles.perkCopy}>
                  <AppText weight="semibold" style={styles.perkTitle}>
                    reset whenever you need
                  </AppText>
                  <AppText style={styles.perkBody}>
                    Wipe your tasks and start over from zero on your account page.
                  </AppText>
                </View>
              </View>
            </View>

            <View style={styles.modeNote}>
              <Ionicons
                name={config?.googleEnabled ? 'shield-checkmark-outline' : 'information-circle-outline'}
                size={17}
                color="#0B5A43"
              />
              <AppText style={styles.modeNoteText}>
                {config?.googleEnabled
                  ? 'Google sign-in is connected. You will pick your Google account next.'
                  : config?.localLoginEnabled === false
                    ? 'Sign-in is not configured on the server yet. Set GOOGLE_CLIENT_ID to enable Google.'
                    : 'Quick sign-in is on: enter the Google email you want to use. Add GOOGLE_CLIENT_ID on the server to switch to the full Google popup.'}
              </AppText>
            </View>

            <FeedbackCard onOpen={handleOpenFeedback} />
          </>
        ) : (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <AppText weight="semibold" style={styles.avatarText} allowFontScaling={false}>
                  {initials}
                </AppText>
              </View>
              <View style={styles.profileCopy}>
                <AppText weight="semibold" style={styles.profileName} numberOfLines={1}>
                  {displayName}
                </AppText>
                <AppText style={styles.profileEmail} numberOfLines={1}>
                  {user.email}
                </AppText>
                <View style={styles.badges}>
                  <View style={styles.badge}>
                    <Ionicons
                      name={user.provider === 'google' ? 'logo-google' : 'flash-outline'}
                      size={11}
                      color={colors.green}
                    />
                    <AppText weight="medium" style={styles.badgeText}>
                      {user.provider === 'google' ? 'google account' : 'quick sign-in'}
                    </AppText>
                  </View>
                  {joinedLabel ? (
                    <AppText style={styles.joinedText}>since {joinedLabel}</AppText>
                  ) : null}
                </View>
              </View>
            </View>

            {error && !overview ? (
              <View style={styles.card}>
                <View style={styles.errorBox}>
                  <Ionicons name="cloud-offline-outline" size={20} color={colors.danger} />
                  <AppText style={styles.errorText}>{error}</AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading account"
                  onPress={() => void load('initial')}
                  style={({ pressed }) => [styles.primaryButton, pressed && styles.primaryPressed]}
                >
                  <AppText weight="semibold" style={styles.primaryText}>
                    try again
                  </AppText>
                </Pressable>
              </View>
            ) : (
              <View style={styles.statsCard}>
                <View style={styles.statsHeader}>
                  <AppText weight="semibold" style={styles.cardLabel}>
                    your numbers
                  </AppText>
                  {loading && !overview ? (
                    <ActivityIndicator size="small" color={colors.muted} />
                  ) : null}
                </View>
                <View style={styles.statsGrid}>
                  <StatBox label="tasks" value={stats?.totalTasks ?? 0} />
                  <StatBox label="completed" value={stats?.completedTasks ?? 0} />
                  <StatBox label="still open" value={stats?.openTasks ?? 0} />
                  <StatBox label="current streak" value={stats?.currentStreak ?? 0} />
                  <StatBox label="best streak" value={stats?.bestStreak ?? 0} />
                  <StatBox label="repeating plans" value={stats?.seriesCount ?? 0} />
                </View>
                {error && overview ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Retry refreshing account"
                    onPress={() => void load('refresh')}
                    style={styles.inlineError}
                  >
                    <Ionicons name="alert-circle-outline" size={15} color={colors.danger} />
                    <AppText style={styles.inlineErrorText} numberOfLines={2}>
                      {error} · tap to retry
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            )}

            <View style={styles.card}>
              <View style={styles.sectionHead}>
                <View style={styles.sectionHeadCopy}>
                  <AppText weight="semibold" style={styles.cardLabel}>
                    repeating plans
                  </AppText>
                  <AppText style={styles.cardSub}>
                    Set once, and it lands on every matching day.
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add a repeating task"
                  onPress={() => {
                    hapticSelect();
                    router.navigate('/new-task');
                  }}
                  style={({ pressed }) => [styles.miniButton, pressed && styles.pressed]}
                >
                  <Ionicons name="add" size={17} color={colors.ink} />
                  <AppText weight="semibold" style={styles.miniButtonText}>
                    new
                  </AppText>
                </Pressable>
              </View>

              {series.length === 0 ? (
                <View style={styles.emptyPlans}>
                  <View style={styles.emptyPlansIcon}>
                    <Ionicons name="repeat-outline" size={20} color={colors.muted} />
                  </View>
                  <AppText style={styles.emptyPlansText}>
                    No repeating plans yet. Create one in New tasks and choose every day, week, month
                    or year.
                  </AppText>
                </View>
              ) : (
                <View style={styles.seriesList}>
                  {series.map((item, index) => (
                    <View
                      key={item.id}
                      style={[styles.seriesRow, index > 0 && styles.seriesRowBorder]}
                    >
                      <View style={styles.seriesIcon}>
                        <Ionicons name="repeat" size={16} color={colors.green} />
                      </View>
                      <View style={styles.seriesCopy}>
                        <AppText weight="semibold" style={styles.seriesTitle} numberOfLines={1}>
                          {item.title}
                        </AppText>
                        <AppText style={styles.seriesMeta} numberOfLines={1}>
                          {recurrenceSummary(item.recurrence, item.startDate)}
                        </AppText>
                        <AppText style={styles.seriesCounts}>
                          {item.completedCount} of {item.plannedCount} done
                        </AppText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Stop repeating plan ${item.title}`}
                        hitSlop={6}
                        onPress={() => {
                          hapticSelect();
                          setStopError(null);
                          setStopTarget(item);
                        }}
                        style={({ pressed }) => [styles.stopButton, pressed && styles.pressed]}
                      >
                        <AppText weight="semibold" style={styles.stopText}>
                          stop
                        </AppText>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <FeedbackCard onOpen={handleOpenFeedback} />

            <View style={styles.dangerCard}>
              <AppText weight="semibold" style={styles.cardLabel}>
                start over
              </AppText>
              <AppText style={styles.dangerBody}>
                Reset your account back to zero: every task, completed day, streak and repeating plan
                is deleted. Your sign-in and account stay, so you can begin again fresh.
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Reset account to zero"
                onPress={() => {
                  hapticSelect();
                  setResetError(null);
                  setResetOpen(true);
                }}
                style={({ pressed }) => [styles.dangerButton, pressed && styles.pressed]}
              >
                <Ionicons name="refresh-outline" size={17} color={colors.danger} />
                <AppText weight="semibold" style={styles.dangerButtonText}>
                  reset everything to zero
                </AppText>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              onPress={handleSignOut}
              style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.ink} />
              <AppText weight="semibold" style={styles.signOutText}>
                sign out
              </AppText>
            </Pressable>
            <AppText style={styles.signOutHint}>
              Signing out brings back the sample tour. Your account data stays saved for next time.
            </AppText>
          </>
        )}
      </ScrollView>

      <ConfirmDialog
        visible={resetOpen}
        eyebrow="start from zero"
        title="reset your account?"
        message="This deletes all of your tasks, history and repeating plans. Your streak goes back to 0 and your account stays the same."
        confirmLabel={resetBusy ? 'resetting…' : 'reset to zero'}
        cancelLabel="keep my data"
        destructive
        busy={resetBusy}
        error={resetError}
        onConfirm={() => void handleReset()}
        onCancel={() => {
          if (resetBusy) return;
          setResetOpen(false);
          setResetError(null);
        }}
      />

      <ConfirmDialog
        visible={stopTarget !== null}
        eyebrow="repeating plan"
        title="stop this repeating task?"
        message={
          stopTarget
            ? `"${stopTarget.title}" (${describeRecurrence(stopTarget.recurrence, stopTarget.startDate)}) will be removed from every day, including the days already completed.`
            : ''
        }
        confirmLabel={stopBusy ? 'stopping…' : 'stop repeating'}
        cancelLabel="keep repeating"
        destructive
        busy={stopBusy}
        error={stopError}
        onConfirm={() => void handleStopSeries()}
        onCancel={() => {
          if (stopBusy) return;
          setStopTarget(null);
          setStopError(null);
        }}
      />
    </SafeAreaView>
  );
}

/**
 * Account feedback card: shows the developer's Gmail address and opens the
 * feedback sheet, which hands the message straight to Gmail.
 */
function FeedbackCard({ onOpen }: { onOpen: () => void }) {
  return (
    <View style={styles.feedbackCard} testID="account-feedback-card">
      <View style={styles.feedbackTop}>
        <View style={styles.feedbackIcon}>
          <Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.green} />
        </View>
        <View style={styles.feedbackCopy}>
          <AppText weight="semibold" style={styles.cardLabel}>
            feedback
          </AppText>
          <AppText weight="semibold" style={styles.feedbackTitle}>
            Report a bug / Send feedback
          </AppText>
        </View>
      </View>

      <AppText style={styles.feedbackBody}>
        Found a bug, or have an idea to make Task Streak better? Send it straight to my Gmail inbox —
        I read every message.
      </AppText>

      <View
        style={styles.feedbackMail}
        accessible
        accessibilityLabel={`Feedback email: ${FEEDBACK_EMAIL}`}
      >
        <Ionicons name="mail-outline" size={17} color={colors.green} />
        <AppText weight="semibold" selectable style={styles.feedbackEmail}>
          {FEEDBACK_EMAIL}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Report a bug or send feedback by Gmail"
        onPress={onOpen}
        style={({ pressed }) => [styles.feedbackButton, pressed && styles.primaryPressed]}
        testID="account-feedback-card-button"
      >
        <Ionicons name="paper-plane-outline" size={17} color="#FFFFFF" />
        <AppText weight="semibold" style={styles.feedbackButtonText}>
          Send feedback by Gmail
        </AppText>
      </Pressable>
    </View>
  );
}

function StatBox({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statBox}>
      <AppText weight="semibold" style={styles.statValue} allowFontScaling={false}>
        {value}
      </AppText>
      <AppText style={styles.statLabel} numberOfLines={1}>
        {label}
      </AppText>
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
    paddingHorizontal: 20,
    paddingTop: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  header: {
    flex: 1,
    paddingHorizontal: 4,
  },
  headerFeedback: {
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 5,
    ...softShadow,
  },
  headerFeedbackText: {
    fontSize: 12.5,
    color: colors.green,
  },
  betaBanner: {
    marginBottom: 14,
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
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    ...softShadow,
  },
  heroIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#DDF2E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.45,
    color: colors.ink,
  },
  heroBody: {
    fontSize: 14.5,
    lineHeight: 21,
    color: '#5B5B62',
    marginTop: 8,
    marginBottom: 18,
  },
  primaryButton: {
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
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
    fontSize: 15.5,
    letterSpacing: -0.1,
  },
  ghostButton: {
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 10,
  },
  ghostText: {
    fontSize: 14,
    color: colors.ink,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    marginTop: 14,
    ...softShadow,
  },
  cardLabel: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: colors.muted,
  },
  cardSub: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    marginTop: 4,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    marginTop: 14,
  },
  perkIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DDF2E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkCopy: {
    flex: 1,
  },
  perkTitle: {
    fontSize: 14.5,
    lineHeight: 19,
    color: colors.ink,
    letterSpacing: -0.1,
  },
  perkBody: {
    fontSize: 13,
    lineHeight: 18.5,
    color: '#65656C',
    marginTop: 2,
  },
  modeNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#DDF2E8',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
  },
  modeNoteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#195744',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingVertical: 18,
    ...softShadow,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 19,
    letterSpacing: -0.3,
  },
  profileCopy: {
    flex: 1,
    minWidth: 0,
  },
  profileName: {
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.4,
    color: colors.ink,
  },
  profileEmail: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    marginTop: 1,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 7,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DDF2E8',
    paddingHorizontal: 9,
    height: 24,
    borderRadius: 9,
  },
  badgeText: {
    fontSize: 11.5,
    color: '#0B5A43',
  },
  joinedText: {
    fontSize: 11.5,
    color: '#A3A3A9',
  },
  statsCard: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    marginTop: 14,
    ...softShadow,
  },
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    width: '31.5%',
    flexGrow: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.6,
    color: colors.ink,
  },
  statLabel: {
    fontSize: 11,
    lineHeight: 15,
    color: colors.muted,
    marginTop: 1,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.dangerSoft,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    color: colors.danger,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.danger,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionHeadCopy: {
    flex: 1,
  },
  miniButton: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceMuted,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  miniButtonText: {
    fontSize: 13,
    color: colors.ink,
  },
  emptyPlans: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  emptyPlansIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPlansText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18.5,
    color: '#65656C',
  },
  seriesList: {
    gap: 0,
  },
  seriesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
  },
  seriesRowBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  seriesIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DDF2E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seriesCopy: {
    flex: 1,
    minWidth: 0,
  },
  seriesTitle: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
    color: colors.ink,
  },
  seriesMeta: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 1,
  },
  seriesCounts: {
    fontSize: 12,
    lineHeight: 16,
    color: '#0B7354',
    marginTop: 2,
  },
  stopButton: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopText: {
    fontSize: 12.5,
    color: colors.danger,
  },
  feedbackCard: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    marginTop: 14,
    ...softShadow,
  },
  feedbackTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  feedbackIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DDF2E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedbackCopy: {
    flex: 1,
    minWidth: 0,
  },
  feedbackTitle: {
    fontSize: 16.5,
    lineHeight: 22,
    letterSpacing: -0.25,
    color: colors.ink,
    marginTop: 2,
  },
  feedbackBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#65656C',
    marginTop: 11,
  },
  feedbackMail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DDF2E8',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  feedbackEmail: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 18,
    color: '#0B5A43',
  },
  feedbackButton: {
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  feedbackButtonText: {
    fontSize: 14.5,
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  dangerCard: {
    backgroundColor: colors.surface,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    marginTop: 14,
    ...softShadow,
  },
  dangerBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#65656C',
    marginTop: 8,
  },
  dangerButton: {
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.dangerSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
  },
  dangerButtonText: {
    fontSize: 14.5,
    color: colors.danger,
  },
  signOutButton: {
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
    ...softShadow,
  },
  signOutText: {
    fontSize: 14.5,
    color: colors.ink,
  },
  signOutHint: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 14,
  },
  pressed: {
    opacity: 0.7,
  },
});
