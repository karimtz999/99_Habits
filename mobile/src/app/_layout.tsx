import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';

import { FeedbackSheet } from '@/components/FeedbackSheet';
import { SignInSheet } from '@/components/SignInSheet';
import { TutorialModal } from '@/components/TutorialModal';
import { AppProvider } from '@/context/AppContext';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { colors } from '@/theme';

/**
 * Waits for the saved session restore before mounting the tabs, so a signed-in
 * account never briefly fetches the sample data with an empty token.
 */
function AppShell() {
  const { ready } = useAuth();

  return (
    <>
      <StatusBar style="dark" animated />
      {ready ? (
        <>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="(tabs)" />
          </Stack>
          {/* These sheets live above the tabs: the tour asks for sign-in, the
              sign-in sheet can be opened from the tour, the banner or Account,
              and feedback is reachable from the banner, Streak and Account. */}
          <SignInSheet />
          <FeedbackSheet />
          <TutorialModal />
        </>
      ) : (
        <View style={{ flex: 1, backgroundColor: colors.bg }} />
      )}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // Wait for the Inter faces so text doesn't flash in a fallback font.
  // If loading fails we still render with the platform fallback fonts.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
