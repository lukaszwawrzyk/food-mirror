import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  formatRelative,
  parseISO,
  startOfWeek as startOfWeekDfns,
  type Locale,
} from "date-fns";

export type StartOfWeek = "monday" | "sunday";

export const parseIsoDate = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  try {
    const date = parseISO(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    // Validate that the parsed date matches the input
    if (format(date, "yyyy-MM-dd") !== value) {
      return null;
    }
    return date;
  } catch {
    return null;
  }
};

export const formatIsoDate = (date: Date): string => {
  return format(date, "yyyy-MM-dd");
};

export const getTodayUtc = (): Date => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
};

export const shiftDateByDays = (date: Date, days: number): Date => {
  return addDays(date, days);
};

export const getStartOfWeek = (date: Date, startOfWeek: StartOfWeek): Date => {
  const weekStart = startOfWeek === "monday" ? 1 : 0;
  return startOfWeekDfns(date, { weekStartsOn: weekStart });
};

export const getEndOfWeek = (start: Date): Date => {
  return endOfWeek(start, { weekStartsOn: 1 });
};

export const differenceInDays = (start: Date, end: Date): number => {
  return differenceInCalendarDays(end, start);
};

export const formatRelativeTime = (
  date: Date | string | null | undefined,
  locale?: Locale
): string => {
  if (!date) {
    return "";
  }

  // parseISO properly handles ISO 8601 date strings (e.g., "2025-11-03")
  const targetDate = typeof date === "string" ? parseISO(date) : date;

  // formatRelative handles today, yesterday, day before yesterday automatically
  // and adds appropriate suffixes for other dates
  let result = formatRelative(targetDate, new Date(), {
    locale,
    weekStartsOn: 1,
  });

  // Remove time patterns like "0:00", "at" that appear when formatting date-only values
  // Works for both English and Polish formats
  result = result
    .replace(/\s+(at|o)\s+/g, " ") // Remove " at " (English) or " o " (Polish)
    .replace(/\s+\d{1,2}:\d{2}\s*/g, "") // Remove any time like "0:00", "23:59", etc.
    .trim();

  return result;
};
