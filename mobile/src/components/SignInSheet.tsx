import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getErrorMessage } from '@/api/client';
import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors, softShadow } from '@/theme';

WebBrowser.maybeCompleteAuthSession();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getGoogleClientIds(serverClientId?: string | null) {
  const webClientId =
    process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ||
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID?.trim() ||
    serverClientId ||
    '';
  return {
    webClientId,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() || undefined,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() || undefined,
  };
}

type GooglePanelProps = {
  webClientId: string;
  iosClientId?: string;
  androidClientId?: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  onIdToken: (idToken: string) => void;
  onError: (message: string | null) => void;
};

/**
 * Real Google OAuth (ID token) via expo-auth-session. Works on web with a
 * Google "Web application" client ID, and in development/production builds
 * with the platform client IDs. Expo Go itself needs the local quick sign-in.
 */
function GoogleOAuthPanel({
  webClientId,
  iosClientId,
  androidClientId,
  busy,
  setBusy,
  onIdToken,
  onError,
}: GooglePanelProps) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
    webClientId,
    iosClientId,
    androidClientId,
  });

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = response.params?.id_token ?? response.authentication?.idToken ?? null;
      if (idToken) {
        onIdToken(idToken);
      } else {
        setBusy(false);
        onError('Google did not return an ID token. Check that the OAuth client is a Web application client.');
      }
    } else if (response.type === 'error') {
      setBusy(false);
      onError(response.error?.message ?? 'Google sign-in failed. Please try again.');
    } else if (response.type === 'cancel' || response.type === 'dismiss') {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [response]);

  const handlePress = useCallback(() => {
    onError(null);
    setBusy(true);
    promptAsync().catch((error: unknown) => {
      setBusy(false);
      onError(getErrorMessage(error));
    });
  }, [onError, promptAsync, setBusy]);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        accessibilityState={{ disabled: !request || busy }}
        disabled={!request || busy}
        onPress={handlePress}
        style={({ pressed }) => [
          styles.primaryButton,
          (!request || busy) && styles.buttonIdle,
          pressed && styles.buttonPressed,
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <>
            <View style={styles.googleDot}>
              <Ionicons name="logo-google" size={16} color="#4285F4" />
            </View>
            <AppText weight="semibold" style={styles.primaryText}>
              Continue with Google
            </AppText>
          </>
        )}
      </Pressable>
      <AppText style={styles.helperCenter}>
        Google asks which account to use, then you land in your own empty plan.
      </AppText>
    </>
  );
}

/**
 * Bottom sheet for signing in with Google. When a Google OAuth client ID is
 * configured it runs the real OAuth flow; otherwise (or in Expo Go) it uses
 * the backend's local quick-start sign-in so the account flow still works.
 */
export function SignInSheet() {
  const insets = useSafeAreaInsets();
  const { signInVisible, closeSignIn } = useApp();
  const { config, refreshConfig, signInLocal, signInWithGoogle } = useAuth();

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useLocalInstead, setUseLocalInstead] = useState(false);

  useEffect(() => {
    if (!signInVisible) return;
    setError(null);
    setBusy(false);
    setUseLocalInstead(false);
    void refreshConfig();
  }, [signInVisible, refreshConfig]);

  const ids = getGoogleClientIds(config?.googleClientId);
  const googleReady = !!config?.googleEnabled && !!ids.webClientId;
  const localReady = !!config?.localLoginEnabled;
  const showGoogle = googleReady && !useLocalInstead;
  const showLocal = !showGoogle && (localReady || config === null);
  const noOptions = !showGoogle && !localReady;

  const handleGoogleToken = useCallback(
    async (idToken: string) => {
      setBusy(true);
      setError(null);
      try {
        await signInWithGoogle(idToken);
        closeSignIn();
      } catch (caught) {
        setError(getErrorMessage(caught));
        setBusy(false);
      }
    },
    [closeSignIn, signInWithGoogle],
  );

  const handleLocalSubmit = useCallback(async () => {
    if (busy) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Enter the email address of your Google account (for example you@gmail.com).');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await signInLocal({ email: cleanEmail, name: name.trim() || undefined });
      closeSignIn();
      setEmail('');
      setName('');
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }, [busy, closeSignIn, email, name, signInLocal]);

  return (
    <Modal visible={signInVisible} transparent animationType="slide" onRequestClose={closeSignIn}>
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityLabel="Dismiss sign in"
          onPress={closeSignIn}
        />

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) + 8 }]}>
          <View style={styles.handle} />

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            <View style={styles.headRow}>
              <View style={styles.headCopy}>
                <AppText weight="semibold" style={styles.eyebrow}>
                  your own plan
                </AppText>
                <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
                  sign in
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close sign in sheet"
                hitSlop={8}
                onPress={closeSignIn}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={20} color={colors.ink} />
              </Pressable>
            </View>

            <AppText style={styles.intro}>
              The sample plan stays here as a tour. When you sign in you get a real account of your own —
              starting from zero tasks and a zero-day streak.
            </AppText>

            <View style={styles.perks}>
              <View style={styles.perk}>
                <Ionicons name="sparkles-outline" size={15} color={colors.green} />
                <AppText style={styles.perkText}>empty plan, ready for your real days</AppText>
              </View>
              <View style={styles.perk}>
                <Ionicons name="repeat-outline" size={15} color={colors.green} />
                <AppText style={styles.perkText}>daily, weekly, monthly and yearly tasks</AppText>
              </View>
              <View style={styles.perk}>
                <Ionicons name="refresh-outline" size={15} color={colors.green} />
                <AppText style={styles.perkText}>reset everything to zero whenever you want</AppText>
              </View>
            </View>

            {showGoogle ? (
              <>
                <GoogleOAuthPanel
                  webClientId={ids.webClientId}
                  iosClientId={ids.iosClientId}
                  androidClientId={ids.androidClientId}
                  busy={busy}
                  setBusy={setBusy}
                  onIdToken={(idToken) => void handleGoogleToken(idToken)}
                  onError={setError}
                />
                {localReady ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Use local quick sign-in instead"
                    onPress={() => {
                      setError(null);
                      setUseLocalInstead(true);
                    }}
                    style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
                  >
                    <AppText weight="medium" style={styles.linkText}>
                      Use local quick sign-in instead
                    </AppText>
                  </Pressable>
                ) : null}
              </>
            ) : null}

            {showLocal ? (
              <View style={styles.localForm}>
                {googleReady ? null : (
                  <View style={styles.noteBox}>
                    <Ionicons name="information-circle-outline" size={17} color="#0B5A43" />
                    <AppText style={styles.noteText}>
                      Quick-start mode: no Google OAuth client ID is set yet, so enter the Google email you
                      want to use. Your account still starts completely empty.
                    </AppText>
                  </View>
                )}

                <AppText weight="semibold" style={styles.label}>
                  google email
                </AppText>
                <TextInput
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (error) setError(null);
                  }}
                  placeholder="you@gmail.com"
                  placeholderTextColor="#ADADB4"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  editable={!busy}
                  selectionColor={colors.green}
                  style={styles.input}
                  accessibilityLabel="Google email"
                />

                <AppText weight="semibold" style={styles.label}>
                  your name <AppText style={styles.optional}>· optional</AppText>
                </AppText>
                <TextInput
                  value={name}
                  onChangeText={(text) => setName(text)}
                  placeholder="e.g. Sara"
                  placeholderTextColor="#ADADB4"
                  autoCapitalize="words"
                  returnKeyType="done"
                  editable={!busy}
                  maxLength={80}
                  selectionColor={colors.green}
                  style={styles.input}
                  accessibilityLabel="Your name"
                  onSubmitEditing={() => void handleLocalSubmit()}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Continue with Google"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={() => void handleLocalSubmit()}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    busy && styles.buttonIdle,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  {busy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <View style={styles.googleDot}>
                        <Ionicons name="logo-google" size={16} color="#4285F4" />
                      </View>
                      <AppText weight="semibold" style={styles.primaryText}>
                        Continue with Google
                      </AppText>
                    </>
                  )}
                </Pressable>
              </View>
            ) : null}

            {noOptions && !showLocal ? (
              <View style={styles.noteBox}>
                <Ionicons name="warning-outline" size={17} color="#0B5A43" />
                <AppText style={styles.noteText}>
                  Sign-in is not configured on the server. Set GOOGLE_CLIENT_ID in the backend environment,
                  then try again.
                </AppText>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
                <AppText style={styles.errorText}>{error}</AppText>
              </View>
            ) : null}

            {noOptions && !showLocal ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Check sign-in options again"
                onPress={() => {
                  setError(null);
                  void refreshConfig();
                }}
                style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              >
                <AppText weight="semibold" style={styles.secondaryText}>
                  check again
                </AppText>
              </Pressable>
            ) : null}

            <AppText style={styles.footnote}>
              Not ready yet? Close this sheet to keep exploring the sample tour.
            </AppText>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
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
    backgroundColor: 'rgba(17, 17, 20, 0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 10,
    paddingHorizontal: 22,
    maxHeight: '90%',
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DADAE0',
    marginBottom: 12,
  },
  sheetContent: {
    paddingBottom: 8,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headCopy: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 12.5,
    lineHeight: 17,
    letterSpacing: 0.6,
    color: colors.green,
  },
  title: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -1.3,
    color: colors.ink,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  intro: {
    fontSize: 14.5,
    lineHeight: 21,
    color: '#5B5B62',
    marginTop: 8,
  },
  perks: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    marginTop: 14,
    marginBottom: 18,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  perkText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: '#44444A',
  },
  localForm: {
    gap: 0,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#DDF2E8',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 16,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#195744',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    color: colors.muted,
    marginBottom: 7,
    marginTop: 2,
  },
  optional: {
    fontSize: 11.5,
    color: '#A2A2A8',
  },
  input: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 15,
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: colors.ink,
    marginBottom: 14,
  },
  primaryButton: {
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  buttonIdle: {
    opacity: 0.5,
  },
  buttonPressed: {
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
    fontSize: 16,
    letterSpacing: -0.1,
  },
  helperCenter: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 10,
  },
  linkButton: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  linkText: {
    fontSize: 13,
    color: colors.green,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 14,
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.danger,
  },
  secondaryButton: {
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  secondaryText: {
    fontSize: 14,
    color: colors.ink,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 14,
  },
  pressed: {
    opacity: 0.7,
  },
});
