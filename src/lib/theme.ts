import { DarkTheme as NavigationDark, DefaultTheme as NavigationLight, type Theme as NavigationTheme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, useTheme } from 'react-native-paper';

/** Paper themes with extra semantic colours for money. */
export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#1F5FBF',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D8E2FF',
    onPrimaryContainer: '#001A41',
    secondaryContainer: '#DCE3F5',
    background: '#F6F7FB',
    surface: '#FFFFFF',
    surfaceVariant: '#E8EBF2',
    income: '#1B7A3D',
    expense: '#B3261E',
    transfer: '#5B5F97',
    warning: '#8A5300',
    success: '#1B7A3D',
    // Chart tokens (validated for CVD separation and 3:1 contrast on the card surface).
    chartSeries: '#257DE0',
    chartNegative: '#EC4647',
    chartBaseline: '#C2C2C2',
    chartTrack: '#D8E2FF',
  },
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#AFC6FF',
    onPrimary: '#002D6C',
    primaryContainer: '#174497',
    onPrimaryContainer: '#D8E2FF',
    secondaryContainer: '#2E3647',
    background: '#111318',
    surface: '#1A1C22',
    surfaceVariant: '#2A2E37',
    income: '#7BD88F',
    expense: '#FFB4AB',
    transfer: '#C1C4FF',
    warning: '#FFB95C',
    success: '#7BD88F',
    chartSeries: '#338CED',
    chartNegative: '#EB6263',
    chartBaseline: '#5A5F6B',
    chartTrack: '#2B3A5C',
  },
};

export type AppTheme = typeof lightTheme;

export const useAppTheme = () => useTheme<AppTheme>();

export function navigationTheme(theme: AppTheme, dark: boolean): NavigationTheme {
  const base = dark ? NavigationDark : NavigationLight;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.onSurface,
      border: theme.colors.outlineVariant,
      notification: theme.colors.error,
    },
  };
}
