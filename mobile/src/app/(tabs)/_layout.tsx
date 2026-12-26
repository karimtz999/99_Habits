import React from 'react';
import { Tabs } from 'expo-router/js-tabs';

import { BottomNav } from '@/components/BottomNav';
import { colors } from '@/theme';

const TABS = [
  { name: 'index', title: 'Task management' },
  { name: 'new-task', title: 'New tasks' },
  { name: 'calendar', title: 'Calendar' },
  { name: 'streak', title: 'Streak' },
  { name: 'account', title: 'Account' },
] as const;

/**
 * The five tabs share one custom, floating dark bottom bar.
 * File order sets the initial tab: Task management first, Account last.
 */
export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="history"
      tabBar={(props) => <BottomNav {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.bg },
        animation: 'fade',
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
