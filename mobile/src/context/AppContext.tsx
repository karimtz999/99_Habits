import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { colors, softShadow } from '@/theme';
import { todayISO } from '@/utils/date';

export type TaskDaySummary = {
  total: number;
  isToday: boolean;
} | null;

type AppContextValue = {
  /** The calendar day currently being planned / viewed (YYYY-MM-DD). */
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  /** Bumped after a task is created elsewhere so mounted screens refetch. */
  dataVersion: number;
  bumpDataVersion: () => void;
  /** Powers the active subtitle in the bottom nav ("10 tasks today"). */
  taskDaySummary: TaskDaySummary;
  setTaskDaySummary: (summary: TaskDaySummary) => void;
  /** Powers the Streak tab subtitle ("35 days streak"). */
  streakCurrent: number | null;
  setStreakCurrent: (current: number | null) => void;
  /** Global sign-in bottom sheet (opened from the tutorial, banner or Account tab). */
  signInVisible: boolean;
  openSignIn: () => void;
  closeSignIn: () => void;
  /** Global feedback bottom sheet (opened from the beta banner, Streak or Account). */
  feedbackVisible: boolean;
  openFeedback: () => void;
  closeFeedback: () => void;
  showToast: (message: string) => void;
};

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used inside <AppProvider>');
  }
  return context;
}

type ToastState = { id: number; message: string } | null;

export function AppProvider({ children }: { children: ReactNode }) {
  const [selectedDate, setSelectedDateState] = useState<string>(() => todayISO());
  const [dataVersion, setDataVersion] = useState(0);
  const [taskDaySummary, setTaskDaySummary] = useState<TaskDaySummary>(null);
  const [streakCurrent, setStreakCurrent] = useState<number | null>(null);
  const [signInVisible, setSignInVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const setSelectedDate = useCallback((date: string) => {
    setSelectedDateState(date);
  }, []);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((version) => version + 1);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const openSignIn = useCallback(() => setSignInVisible(true), []);
  const closeSignIn = useCallback(() => setSignInVisible(false), []);
  const openFeedback = useCallback(() => setFeedbackVisible(true), []);
  const closeFeedback = useCallback(() => setFeedbackVisible(false), []);

  const value = useMemo<AppContextValue>(
    () => ({
      selectedDate,
      setSelectedDate,
      dataVersion,
      bumpDataVersion,
      taskDaySummary,
      setTaskDaySummary,
      streakCurrent,
      setStreakCurrent,
      signInVisible,
      openSignIn,
      closeSignIn,
      feedbackVisible,
      openFeedback,
      closeFeedback,
      showToast,
    }),
    [
      selectedDate,
      setSelectedDate,
      dataVersion,
      bumpDataVersion,
      taskDaySummary,
      streakCurrent,
      signInVisible,
      feedbackVisible,
      openSignIn,
      closeSignIn,
      openFeedback,
      closeFeedback,
      showToast,
    ],
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastHost toast={toast} />
    </AppContext.Provider>
  );
}

function ToastHost({ toast }: { toast: ToastState }) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      useNativeDriver: true,
      speed: 22,
      bounciness: 6,
    }).start();
  }, [toast, progress]);

  if (!toast) return null;

  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + 8 }]}>
      <Animated.View
        style={[
          styles.toast,
          {
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-16, 0],
                }),
              },
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.dot} />
        <AppText weight="medium" style={styles.text} numberOfLines={2}>
          {toast.message}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1000,
    elevation: 1000,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...softShadow,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green,
    marginRight: 10,
  },
  text: {
    color: colors.ink,
    fontSize: 14,
    lineHeight: 19,
    flexShrink: 1,
  },
});
