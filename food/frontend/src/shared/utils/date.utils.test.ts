import { describe, expect, it } from 'vitest';

import {
  differenceInDays,
  formatIsoDate,
  getEndOfWeek,
  getStartOfWeek,
  getTodayUtc,
  parseIsoDate,
  shiftDateByDays,
} from './date.utils';

describe('date.utils', () => {
  it('parses valid ISO dates and rejects invalid values', () => {
    expect(parseIsoDate('2024-04-08')).toEqual(new Date(Date.UTC(2024, 3, 8)));
    expect(parseIsoDate('2024-13-01')).toBeNull();
    expect(parseIsoDate('invalid')).toBeNull();
  });

  it('formats dates back to ISO format', () => {
    const date = new Date(Date.UTC(2024, 3, 8));
    expect(formatIsoDate(date)).toBe('2024-04-08');
  });

  it('computes start and end of week for different preferences', () => {
    const reference = new Date(Date.UTC(2024, 3, 10)); // Wednesday
    const mondayStart = getStartOfWeek(reference, 'monday');
    const sundayStart = getStartOfWeek(reference, 'sunday');

    expect(formatIsoDate(mondayStart)).toBe('2024-04-08');
    expect(formatIsoDate(sundayStart)).toBe('2024-04-07');
    expect(formatIsoDate(getEndOfWeek(mondayStart))).toBe('2024-04-14');
  });

  it('shifts dates and compares day differences', () => {
    const base = new Date(Date.UTC(2024, 3, 8));
    const shifted = shiftDateByDays(base, 3);

    expect(formatIsoDate(shifted)).toBe('2024-04-11');
    expect(differenceInDays(base, shifted)).toBe(3);
  });

  it('normalises today to midnight UTC', () => {
    const today = getTodayUtc();
    expect(today.getUTCHours()).toBe(0);
    expect(today.getUTCMinutes()).toBe(0);
    expect(today.getUTCSeconds()).toBe(0);
  });
});
