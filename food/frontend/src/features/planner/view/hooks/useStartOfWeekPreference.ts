import React from 'react';

import type { StartOfWeek } from '../../../../shared/utils/date.utils';

const STORAGE_KEY = 'food-assistant:planner:start-of-week';

const isStartOfWeek = (value: unknown): value is StartOfWeek => {
  return value === 'monday' || value === 'sunday';
};

const readPreference = (): StartOfWeek | null => {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return null;
    }
    return isStartOfWeek(stored) ? stored : null;
  } catch (error) {
    console.warn('Unable to read planner start-of-week preference', error);
    return null;
  }
};

const writePreference = (value: StartOfWeek): void => {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch (error) {
    console.warn('Unable to persist planner start-of-week preference', error);
  }
};

export const getStoredStartOfWeekPreference = (): StartOfWeek | null => {
  return readPreference();
};

export const useStartOfWeekPreference = (defaultValue: StartOfWeek = 'monday') => {
  const [startOfWeek, setStartOfWeek] = React.useState<StartOfWeek>(() => {
    return readPreference() ?? defaultValue;
  });

  const updatePreference = React.useCallback((value: StartOfWeek) => {
    setStartOfWeek(value);
    writePreference(value);
  }, []);

  return {
    startOfWeek,
    setStartOfWeek: updatePreference,
  } as const;
};
