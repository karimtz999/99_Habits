import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

function SkeletonBlock({
  width,
  height,
  radius = 8,
  style,
}: {
  width: number | `${number}%`;
  height: number;
  radius?: number;
  style?: object;
}) {
  return (
    <View
      style={[
        { width, height, borderRadius: radius, backgroundColor: '#EDEDF0' },
        style,
      ]}
    />
  );
}

/** Pulsing placeholder rows shown while a day's tasks load for the first time. */
export function TaskSkeleton() {
  const pulse = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.55,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View style={{ opacity: pulse }} accessibilityLabel="Loading tasks">
      {[0, 1, 2].map((index) => (
        <React.Fragment key={index}>
          {index > 0 ? <View style={styles.divider} /> : null}
          <View style={styles.row}>
            <View style={styles.content}>
              <View style={styles.tags}>
                <SkeletonBlock width={94} height={30} radius={10} />
                <SkeletonBlock width={64} height={30} radius={10} />
              </View>
              <SkeletonBlock width="88%" height={21} style={{ marginTop: 2 }} />
              <SkeletonBlock width="58%" height={21} style={{ marginTop: 9 }} />
            </View>
            <SkeletonBlock width={72} height={72} radius={36} style={styles.circle} />
          </View>
        </React.Fragment>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  divider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 23,
  },
  content: {
    flex: 1,
    marginRight: 14,
  },
  tags: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  circle: {
    backgroundColor: '#F1F1F3',
  },
});
