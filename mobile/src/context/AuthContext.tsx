import AsyncStorage from '@react-native-async-storage/async-storage';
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

import {
  fetchAuthConfig,
  fetchMe,
  logoutAccount,
  resetMyAccount,
  setAuthToken,
  signInLocalAccount,
  signInWithGoogleIdToken,
} from '@/api/client';
import { useApp } from '@/context/AppContext';
import type { AccountOverview, AuthConfig, AuthSessionResponse, AuthUser } from '@/types';
import { todayISO } from '@/utils/date';

/** AsyncStorage keys (plain localStorage keys on web) — also used by the E2E scripts. */
export const AUTH_TOKEN_KEY = 'taskstreak.auth-token';
export const TUTORIAL_SEEN_KEY = 'taskstreak.tutorial-seen';
export const BETA_BANNER_SEEN_KEY = 'taskstreak.beta-banner-seen';

type SignInResult = { created: boolean; user: AuthUser };

type AuthContextValue = {
  /** False until the stored session + auth config have been checked. */
  ready: boolean;
  user: AuthUser | null;
  config: AuthConfig | null;
  /** True once the guided tour has been finished or skipped on this device. */
  tutorialSeen: boolean;
  completeTutorial: () => Promise<void>;
  replayTutorial: () => Promise<void>;
  /** True once the one-time beta feedback banner was dismissed or used. */
  betaBannerSeen: boolean;
  dismissBetaBanner: () => Promise<void>;
  refreshConfig: () => Promise<AuthConfig | null>;
  signInLocal: (input: { email: string; name?: string }) => Promise<SignInResult>;
  signInWithGoogle: (idToken: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  resetAccount: () => Promise<AccountOverview>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    setSelectedDate,
    setStreakCurrent,
    bumpDataVersion,
    showToast,
  } = useApp();

  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [tutorialSeen, setTutorialSeen] = useState(false);
  const [betaBannerSeen, setBetaBannerSeen] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshConfig = useCallback(async () => {
    try {
      const next = await fetchAuthConfig();
      if (mountedRef.current) setConfig(next);
      return next;
    } catch {
      return null;
    }
  }, []);

  // Restore the saved session and tutorial flag on launch.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      let storedToken: string | null = null;
      let storedTutorial: string | null = null;
      let storedBetaBanner: string | null = null;
      try {
        [storedToken, storedTutorial, storedBetaBanner] = await Promise.all([
          AsyncStorage.getItem(AUTH_TOKEN_KEY),
          AsyncStorage.getItem(TUTORIAL_SEEN_KEY),
          AsyncStorage.getItem(BETA_BANNER_SEEN_KEY),
        ]);
      } catch {
        // Storage unavailable — behave like a fresh install.
      }

      let restoredUser: AuthUser | null = null;
      if (storedToken) {
        setAuthToken(storedToken);
        try {
          restoredUser = await fetchMe();
        } catch {
          setAuthToken(null);
          try {
            await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
          } catch {
            // ignore
          }
        }
      }

      if (cancelled) return;
      // Screens must not mount (and fetch with the wrong scope) before a stored
      // session is restored, so `ready` flips right after the token is applied.
      setUser(restoredUser);
      setTutorialSeen(storedTutorial === '1' || restoredUser !== null);
      setBetaBannerSeen(storedBetaBanner === '1');
      setReady(true);

      // Auth config only decides how the sign-in sheet looks; load it in the
      // background so a slow server never holds up the first screen.
      void refreshConfig();
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshConfig]);

  const completeTutorial = useCallback(async () => {
    setTutorialSeen(true);
    try {
      await AsyncStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // The in-memory flag still hides the tour for this session.
    }
  }, []);

  const dismissBetaBanner = useCallback(async () => {
    setBetaBannerSeen(true);
    try {
      await AsyncStorage.setItem(BETA_BANNER_SEEN_KEY, '1');
    } catch {
      // The in-memory flag still hides the banner for this session.
    }
  }, []);

  const replayTutorial = useCallback(async () => {
    setTutorialSeen(false);
    try {
      await AsyncStorage.removeItem(TUTORIAL_SEEN_KEY);
    } catch {
      // The in-memory flag still shows the tour for this session.
    }
  }, []);

  const applySession = useCallback(
    async (session: AuthSessionResponse) => {
      setAuthToken(session.token);
      setUser(session.user);
      setTutorialSeen(true);
      try {
        await Promise.all([
          AsyncStorage.setItem(AUTH_TOKEN_KEY, session.token),
          AsyncStorage.setItem(TUTORIAL_SEEN_KEY, '1'),
        ]);
      } catch {
        // Session still works for this app run.
      }

      // Landing on a clean slate: today, refetch every screen, new streak count.
      setSelectedDate(todayISO());
      setStreakCurrent(null);
      bumpDataVersion();

      const firstName = session.user.name.trim().split(/\s+/)[0];
      showToast(
        session.created
          ? `Welcome, ${firstName} — your account starts from zero`
          : `Welcome back, ${firstName}`,
      );
    },
    [bumpDataVersion, setSelectedDate, setStreakCurrent, showToast],
  );

  const signInLocal = useCallback(
    async (input: { email: string; name?: string }) => {
      const session = await signInLocalAccount(input);
      await applySession(session);
      return { created: session.created, user: session.user };
    },
    [applySession],
  );

  const signInWithGoogle = useCallback(
    async (idToken: string) => {
      const session = await signInWithGoogleIdToken(idToken);
      await applySession(session);
      return { created: session.created, user: session.user };
    },
    [applySession],
  );

  const signOut = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Even if the network call fails, forget the token on this device.
    }
    setAuthToken(null);
    setUser(null);
    try {
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // ignore
    }
    setSelectedDate(todayISO());
    setStreakCurrent(null);
    bumpDataVersion();
    showToast('Signed out — you are viewing the sample tour again');
  }, [bumpDataVersion, setSelectedDate, setStreakCurrent, showToast]);

  const resetAccount = useCallback(async () => {
    const overview = await resetMyAccount();
    setSelectedDate(todayISO());
    setStreakCurrent(overview.stats.currentStreak);
    bumpDataVersion();
    showToast('Account reset — starting again from zero');
    return overview;
  }, [bumpDataVersion, setSelectedDate, setStreakCurrent, showToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      user,
      config,
      tutorialSeen,
      completeTutorial,
      replayTutorial,
      betaBannerSeen,
      dismissBetaBanner,
      refreshConfig,
      signInLocal,
      signInWithGoogle,
      signOut,
      resetAccount,
    }),
    [
      ready,
      user,
      config,
      tutorialSeen,
      completeTutorial,
      replayTutorial,
      betaBannerSeen,
      dismissBetaBanner,
      refreshConfig,
      signInLocal,
      signInWithGoogle,
      signOut,
      resetAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
