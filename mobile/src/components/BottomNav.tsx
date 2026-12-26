import React, { useCallback, useEffect, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors, strongShadow } from '@/theme';
import { hapticSelect } from '@/utils/haptics';

const TAB_TITLES: Record<string, string> = {
  index: 'Task management',
  'new-task': 'New tasks',
  calendar: 'Calendar',
  streak: 'Streak',
  account: 'Account',
};

/**
 * The dark, horizontally swipeable bottom bar from the reference:
 * the active tab is larger and gets a live subtitle, the others are quiet.
 */
export function BottomNav({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { taskDaySummary, streakCurrent } = useApp();
  const { user } = useAuth();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const layoutsRef = useRef<Record<string, { x: number; width: number }>>({});

  const activeRoute = state.routes[state.index];
  const activeName = activeRoute?.name ?? 'index';

  const subtitleFor = (name: string): string => {
    if (name === 'index') {
      if (!taskDaySummary) return 'loading your day…';
      const { total, isToday } = taskDaySummary;
      if (total === 0) return isToday ? 'no tasks today yet' : 'no tasks planned';
      const noun = total === 1 ? 'task' : 'tasks';
      return isToday ? `${total} ${noun} today` : `${total} ${noun} for this day`;
    }
    if (name === 'new-task') return 'plan something new';
    if (name === 'calendar') return 'pick any day';
    if (name === 'streak') {
      if (streakCurrent === null) return 'counting your days…';
      if (streakCurrent === 0) return 'no streak yet · start today';
      return streakCurrent === 1 ? '1 day streak' : `${streakCurrent} days streak`;
    }
    if (name === 'account') {
      if (!user) return 'sample tour · sign in';
      const firstName = user.name.trim().split(/\s+/)[0].toLowerCase();
      return firstName ? `${firstName}'s plan` : 'your account';
    }
    return '';
  };

  const scrollToActive = useCallback((name: string, animated = true) => {
    const layout = layoutsRef.current[name];
    if (!layout) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, layout.x - 14), animated });
  }, []);

  useEffect(() => {
    scrollToActive(activeName, true);
  }, [activeName, scrollToActive]);

  const handleLayout = (name: string, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    layoutsRef.current[name] = { x, width };
    if (name === activeName) {
      scrollToActive(name, false);
    }
  };

  const handlePress = (route: { key: string }, focused: boolean) => {
    hapticSelect();
    if (!focused) {
      navigateToTab(route.key);
    }
  };

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={styles.content}
      >
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const title = TAB_TITLES[route.name] ?? route.name;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={`${title} tab`}
              onPress={() => handlePress(route, focused)}
              onLayout={(event) => handleLayout(route.name, event)}
              style={({ pressed }) => [styles.item, pressed && !focused && styles.itemPressed]}
            >
              <AppText
                weight={focused ? 'semibold' : 'medium'}
                style={[styles.title, focused ? styles.titleActive : styles.titleIdle]}
                numberOfLines={1}
              >
                {title}
              </AppText>
              {focused ? (
                <AppText style={styles.subtitle} numberOfLines={1}>
                  {subtitleFor(route.name)}
                </AppText>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 0,
    backgroundColor: colors.nav,
    borderRadius: 30,
    paddingTop: 14,
    overflow: 'hidden',
    ...strongShadow,
  },
  content: {
    alignItems: 'center',
    paddingLeft: 24,
    paddingRight: 10,
  },
  item: {
    minHeight: 47,
    paddingRight: 28,
    paddingBottom: 6,
    justifyContent: 'center',
  },
  itemPressed: {
    opacity: 0.65,
  },
  title: {
    letterSpacing: -0.2,
  },
  titleActive: {
    fontSize: 21,
    lineHeight: 27,
    color: '#FFFFFF',
    letterSpacing: -0.45,
  },
  titleIdle: {
    fontSize: 18,
    lineHeight: 24,
    color: colors.navInactive,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.navSubtitle,
    marginTop: 1,
  },
});
