import React from 'react';
import { Text, type TextProps } from 'react-native';

import { fonts, type FontWeightName } from '@/theme';

type AppTextProps = TextProps & {
  /** Which Inter weight to use. */
  weight?: FontWeightName;
};

/**
 * Every piece of text in the app goes through AppText so the Inter fonts
 * are applied consistently on both iOS and Android.
 */
export function AppText({ weight = 'regular', style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[{ fontFamily: fonts[weight] }, style]} />;
}
