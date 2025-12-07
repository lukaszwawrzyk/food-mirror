import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { enUS, pl as plLocale } from 'date-fns/locale';

import en from './locales/en';
import pl from './locales/pl';
import { getPreferredLanguage, storeLanguage } from './languageStorage';

type Translations = typeof en;

const resources = {
  en,
  pl,
} as const;

export type Language = keyof typeof resources;

const languageOrder: readonly Language[] = ['pl', 'en'];

type Primitive = string | number | boolean | null | undefined;

type TranslationPaths<T, Prefix extends string = ''> = {
  [Key in keyof T & string]: T[Key] extends Primitive
    ? `${Prefix}${Key}`
    : T[Key] extends Record<string, unknown>
      ? `${Prefix}${Key}` | TranslationPaths<T[Key], `${Prefix}${Key}.`>
      : `${Prefix}${Key}`;
}[keyof T & string];

export type TranslationKey = TranslationPaths<Translations>;

export type TranslateParams = Record<string, Primitive>;

export interface TranslationContextValue {
  language: Language;
  availableLanguages: readonly Language[];
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, params?: TranslateParams) => string;
  dateFnsLocale: typeof enUS;
}

export const TranslationContext = createContext<TranslationContextValue | undefined>(undefined);

const resolveKey = (language: Language, key: TranslationKey): string | undefined => {
  const segments = key.split('.');
  let current: unknown = resources[language];

  for (const segment of segments) {
    if (typeof current !== 'object' || current === null || !(segment in current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return typeof current === 'string' ? current : undefined;
};

const interpolate = (template: string, params?: TranslateParams): string => {
  if (!params) {
    return template;
  }

  return template.replace(/\{(.*?)\}/g, (match, group) => {
    if (!group) {
      return match;
    }
    const value = params[group.trim()];
    if (value === undefined || value === null) {
      return '';
    }
    return String(value);
  });
};

export const TranslationProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => getPreferredLanguage());

  useEffect(() => {
    storeLanguage(language);
  }, [language]);

  const translate = useCallback<TranslationContextValue['t']>((key, params) => {
    const template = resolveKey(language, key) ?? key;
    return interpolate(template, params);
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
  }, []);

  const dateFnsLocale = useMemo(() => (language === 'pl' ? plLocale : enUS), [language]);

  const value = useMemo<TranslationContextValue>(() => ({
    language,
    availableLanguages: languageOrder,
    setLanguage,
    t: translate,
    dateFnsLocale,
  }), [language, setLanguage, translate, dateFnsLocale]);

  return <TranslationContext.Provider value={value}>{children}</TranslationContext.Provider>;
};
