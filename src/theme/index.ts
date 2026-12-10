import { StyleSheet } from 'react-native';

export const colors = {
  primary: '#1E4E8C',
  primaryPressed: '#163B6B',
  primarySubtle: '#E6EEF8',
  ink: '#14202E',
  inkMuted: '#556171',
  background: '#F4F6F9',
  surface: '#FFFFFF',
  border: '#DCE1E8',
  borderInput: '#8693A3',
  success: '#1E7046',
  warning: '#8A5300',
  danger: '#B3261E',
  onPrimary: '#FFFFFF',
  chartMuted: '#C9D7EB',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const touchMin = 48;

export const radius = {
  sm: 8,
  md: 12,
  full: 999,
} as const;

export const chart = {
  height: 176,
  barMaxHeight: 140,
  barMaxWidth: 36,
  barRadius: 6,
  emptyBarHeight: 2,
} as const;

export const fabShadow = {
  elevation: 4,
  shadowColor: colors.ink,
  shadowOpacity: 0.2,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
} as const;

export const typography = StyleSheet.create({
  titleLg: { fontSize: 24, lineHeight: 32, fontWeight: '600', color: colors.ink },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '600', color: colors.ink },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.ink },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', color: colors.ink },
  button: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', color: colors.inkMuted },
  chartValue: { fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.inkMuted },
});
