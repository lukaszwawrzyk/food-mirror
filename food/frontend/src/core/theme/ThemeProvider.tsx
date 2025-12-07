import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ThemeContext, type Mode, type Theme } from './ThemeContext';

const MODES: readonly Mode[] = ['light', 'dark', 'system'];
const THEMES: readonly Theme[] = ['zinc', 'emerald', 'violet', 'rose', 'amber', 'sky'];

const MODE_STORAGE_KEY = 'ui.mode';
const THEME_STORAGE_KEY = 'ui.theme';

const isMode = (value: unknown): value is Mode =>
  typeof value === 'string' && MODES.includes(value as Mode);

const isTheme = (value: unknown): value is Theme =>
  typeof value === 'string' && THEMES.includes(value as Theme);

const getStoredMode = (): Mode => {
  if (typeof window === 'undefined') {
    return 'system';
  }

  try {
    const stored = window.localStorage.getItem(MODE_STORAGE_KEY);
    return isMode(stored) ? stored : 'system';
  } catch (error) {
    console.warn('Unable to read mode from storage', error);
    return 'system';
  }
};

const getStoredTheme = (): Theme => {
  if (typeof window === 'undefined') {
    return 'zinc';
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : 'zinc';
  } catch (error) {
    console.warn('Unable to read theme from storage', error);
    return 'zinc';
  }
};

const getSystemPrefersDark = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export const ThemeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [mode, setModeState] = useState<Mode>(() => getStoredMode());
  const [theme, setThemeState] = useState<Theme>(() => getStoredTheme());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => getSystemPrefersDark());

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches);
    };

    setSystemPrefersDark(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedMode: 'light' | 'dark' = mode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : mode;

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    root.classList.toggle('dark', resolvedMode === 'dark');
    root.dataset.theme = theme;
  }, [resolvedMode, theme]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch (error) {
      console.warn('Unable to persist mode', error);
    }
  }, [mode]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.warn('Unable to persist theme', error);
    }
  }, [theme]);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
  }, []);

  const value = useMemo(
    () => ({
      mode,
      resolvedMode,
      theme,
      setMode,
      setTheme,
    }),
    [mode, resolvedMode, theme, setMode, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};
