import { Platform, type ViewStyle } from 'react-native';

/**
 * Design tokens shared by every screen.
 * Light tokens power the task, calendar and streak screens;
 * night tokens power the dark focus-timer bottom sheet.
 */
export const colors = {
  // Light side
  bg: '#EFEFF1',
  surface: '#FFFFFF',
  surfaceMuted: '#F5F5F6',
  surfacePressed: '#ECECEF',
  ink: '#1D1D1F',
  inkSoft: '#3B3B40',
  muted: '#929298',
  faint: '#C3C3C9',
  line: '#ECECEF',
  divider: '#E9E9EC',

  green: '#0C6B4F',
  greenBright: '#1E9C76',
  greenSoft: '#D5F1E3',
  greenSoftText: '#0B7354',
  orangeSoft: '#F8D7AB',
  orangeText: '#90530E',
  orangeDot: '#DE8D2F',
  danger: '#BC473C',
  dangerSoft: '#FBE7E3',

  // Dark floating nav + dark timer sheet
  nav: '#1B1B1E',
  navInactive: '#67676E',
  navSubtitle: '#AAAAB1',
  nightSheet: '#1B1B1E',
  nightInk: '#F5F2F8',
  nightMuted: '#A5A1AD',
  nightDanger: '#F0A198',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export type FontWeightName = keyof typeof fonts;

export const layout = {
  gutter: 20,
  cardRadius: 28,
  chipRadius: 14,
} as const;

export const softShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 3 },
  default: {},
}) as ViewStyle;

export const tinyShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  android: { elevation: 2 },
  default: {},
}) as ViewStyle;

export const strongShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  android: { elevation: 18 },
  default: {},
}) as ViewStyle;
