import { createContext } from 'react';

export type Mode = 'light' | 'dark' | 'system';
export type Theme = 'zinc' | 'emerald' | 'violet' | 'rose' | 'amber' | 'sky';

export interface ThemeContextValue {
  mode: Mode;
  resolvedMode: 'light' | 'dark';
  theme: Theme;
  setMode: (mode: Mode) => void;
  setTheme: (theme: Theme) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
