import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/theme';

/**
 * Shown on every tab while the app is still in tutorial (sample) mode.
 * Signed-in users never see it — their data is their own.
 */
export function DemoBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const { user } = useAuth();
  const { openSignIn } = useApp();

  if (user) return null;

  return (
    <View style={[styles.banner, style]}>
      <View style={styles.iconWrap}>
        <Ionicons name="flask-outline" size={16} color={colors.green} />
      </View>
      <View style={styles.copy}>
        <AppText weight="semibold" style={styles.title}>
          sample tour data
        </AppText>
        <AppText style={styles.body} numberOfLines={1}>
          sign in to start your own plan from zero
        </AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign in to start your own plan"
        hitSlop={6}
        onPress={openSignIn}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <AppText weight="semibold" style={styles.buttonText}>
          sign in
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DDF2E8',
    borderRadius: 18,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 9,
    gap: 10,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 12.5,
    lineHeight: 16,
    color: '#0B5A43',
    letterSpacing: -0.05,
  },
  body: {
    fontSize: 11.5,
    lineHeight: 15,
    color: '#3E7A68',
  },
  button: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 12,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.75,
  },
});
