import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { DEFAULT_THEME_ID, getTheme, isThemeId, type Scheme, type ThemeId } from './theme';

export type ColorMode = 'system' | 'light' | 'dark';

const THEME_KEY = 'kukta.theme';
const MODE_KEY = 'kukta.color_mode';

type AppearanceState = {
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  mode: ColorMode;
  setMode: (mode: ColorMode) => void;
  /** The scheme in effect: the chosen mode, or the device's when the mode is `system`. */
  scheme: Scheme;
};

const AppearanceContext = createContext<AppearanceState | null>(null);

export const isColorMode = (value: unknown): value is ColorMode =>
  value === 'system' || value === 'light' || value === 'dark';

/** Remembers the theme and light/dark choice on this device. */
export function AppearanceProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [mode, setModeState] = useState<ColorMode>('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([AsyncStorage.getItem(THEME_KEY), AsyncStorage.getItem(MODE_KEY)])
      .then(([storedTheme, storedMode]) => {
        if (cancelled) return;
        if (isThemeId(storedTheme)) setThemeIdState(storedTheme);
        if (isColorMode(storedMode)) setModeState(storedMode);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Let native chrome (dialogs, keyboard, status bar) follow the chosen mode too.
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  }, [mode]);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    AsyncStorage.setItem(THEME_KEY, id).catch(() => {});
  }, []);

  const setMode = useCallback((next: ColorMode) => {
    setModeState(next);
    AsyncStorage.setItem(MODE_KEY, next).catch(() => {});
  }, []);

  const scheme: Scheme = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const value = useMemo(
    () => ({ themeId, setThemeId, mode, setMode, scheme }),
    [themeId, setThemeId, mode, setMode, scheme],
  );

  // The splash screen is still up: wait for the saved choice so there is no flash of the wrong theme.
  if (!loaded) return null;

  return <AppearanceContext value={value}>{children}</AppearanceContext>;
}

export function useAppearance() {
  const context = use(AppearanceContext);
  if (!context) throw new Error('useAppearance must be used inside AppearanceProvider');
  return context;
}

export function useAppTheme() {
  const { themeId, scheme } = useAppearance();
  return useMemo(() => getTheme(themeId, scheme), [themeId, scheme]);
}
