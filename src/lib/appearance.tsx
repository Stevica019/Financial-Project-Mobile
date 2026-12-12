import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

/** Appearance is a device preference, not a server setting. */
export type Appearance = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'finance.appearance';

interface AppearanceContextValue {
  appearance: Appearance;
  setAppearance: (value: Appearance) => void;
  isDark: boolean;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<Appearance>('system');

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'light' || stored === 'dark' || stored === 'system') setAppearanceState(stored);
      })
      .catch(() => undefined);
  }, []);

  const setAppearance = (value: Appearance) => {
    setAppearanceState(value);
    SecureStore.setItemAsync(STORAGE_KEY, value).catch(() => undefined);
  };

  const isDark = appearance === 'system' ? systemScheme === 'dark' : appearance === 'dark';

  return (
    <AppearanceContext.Provider value={{ appearance, setAppearance, isDark }}>
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const value = useContext(AppearanceContext);
  if (!value) throw new Error('useAppearance must be used inside AppearanceProvider');
  return value;
}
