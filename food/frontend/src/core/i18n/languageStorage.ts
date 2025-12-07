import { Language } from './TranslationProvider';

const STORAGE_KEY = 'food-assistant:language';

type StoredLanguage = Language | null;

const isLanguage = (value: unknown): value is Language => {
  return value === 'pl' || value === 'en';
};

const readFromStorage = (): StoredLanguage => {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) {
      return null;
    }
    return isLanguage(value) ? value : null;
  } catch (error) {
    console.warn('Unable to read language from storage', error);
    return null;
  }
};

export const getStoredLanguage = (): StoredLanguage => {
  return readFromStorage();
};

const readFromNavigator = (): StoredLanguage => {
  if (typeof navigator === 'undefined') {
    return null;
  }

  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : navigator.language
      ? [navigator.language]
      : [];

  for (const candidate of candidates) {
    const normalized = candidate?.toLowerCase();
    if (!normalized) {
      continue;
    }
    if (normalized.startsWith('pl')) {
      return 'pl';
    }
    if (normalized.startsWith('en')) {
      return 'en';
    }
  }

  return null;
};

export const getPreferredLanguage = (): Language => {
  return getStoredLanguage() ?? readFromNavigator() ?? 'pl';
};

export const storeLanguage = (language: Language): void => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch (error) {
    console.warn('Unable to persist language selection', error);
  }
};
