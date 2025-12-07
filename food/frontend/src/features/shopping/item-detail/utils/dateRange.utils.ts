import { format, differenceInDays, type Locale } from 'date-fns';

interface DateRangeGroup {
  startDate: Date;
  endDate: Date;
}

/**
 * Groups continuous dates into ranges
 * @param dates Array of ISO date strings (YYYY-MM-DD format)
 * @returns Array of date range groups
 */
export const groupContinuousDates = (dates: string[]): DateRangeGroup[] => {
  if (dates.length === 0) {
    return [];
  }

  // Sort date strings directly (YYYY-MM-DD format sorts correctly as strings)
  const sortedDates = [...dates].sort();
  
  // Parse to Date objects for date arithmetic
  const parsedDates = sortedDates.map(d => {
    // Parse as UTC to avoid timezone issues with date-only strings
    const [year, month, day] = d.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  });

  const groups: DateRangeGroup[] = [];
  let currentGroup: DateRangeGroup = {
    startDate: parsedDates[0],
    endDate: parsedDates[0],
  };

  for (let i = 1; i < parsedDates.length; i++) {
    const prevDate = parsedDates[i - 1];
    const currentDate = parsedDates[i];
    const daysDiff = differenceInDays(currentDate, prevDate);

    // If dates are continuous (1 day apart), extend the current group
    if (daysDiff === 1) {
      currentGroup.endDate = currentDate;
    } else {
      // Otherwise, save the current group and start a new one
      groups.push(currentGroup);
      currentGroup = {
        startDate: currentDate,
        endDate: currentDate,
      };
    }
  }

  // Don't forget the last group
  groups.push(currentGroup);

  return groups;
};

/**
 * Formats a date range in Polish localized format
 * Examples:
 * - Single date: "21 paź (wt)"
 * - Same month: "18-19 paź (wt-śr)"
 * - Different months: "31 lis - 2 gru (pt-nd)"
 */
export const formatDateRange = (startDate: Date, endDate: Date, locale: Locale): string => {
  const isSingleDay = startDate.getTime() === endDate.getTime();
  const sameMonth = startDate.getMonth() === endDate.getMonth() && 
                    startDate.getFullYear() === endDate.getFullYear();

  if (isSingleDay) {
    // Format: "21 paź (wt)"
    const day = format(startDate, 'd', { locale });
    const month = format(startDate, 'MMM', { locale });
    const weekday = format(startDate, 'EEE', { locale }).toLowerCase().replace(/\.$/, '');
    return `${day} ${month} (${weekday})`;
  }

  if (sameMonth) {
    // Format: "18-19 paź (wt-śr)"
    const startDay = format(startDate, 'd', { locale });
    const endDay = format(endDate, 'd', { locale });
    const month = format(startDate, 'MMM', { locale });
    const startWeekday = format(startDate, 'EEE', { locale }).toLowerCase().replace(/\.$/, '');
    const endWeekday = format(endDate, 'EEE', { locale }).toLowerCase().replace(/\.$/, '');
    return `${startDay}-${endDay} ${month} (${startWeekday}-${endWeekday})`;
  }

  // Format: "31 lis - 2 gru (pt-nd)"
  const startDay = format(startDate, 'd', { locale });
  const startMonth = format(startDate, 'MMM', { locale });
  const endDay = format(endDate, 'd', { locale });
  const endMonth = format(endDate, 'MMM', { locale });
  const startWeekday = format(startDate, 'EEE', { locale }).toLowerCase().replace(/\.$/, '');
  const endWeekday = format(endDate, 'EEE', { locale }).toLowerCase().replace(/\.$/, '');
  return `${startDay} ${startMonth} - ${endDay} ${endMonth} (${startWeekday}-${endWeekday})`;
};

/**
 * Formats multiple date range groups into strings
 */
export const formatDateRanges = (groups: DateRangeGroup[], locale: Locale): string[] => {
  return groups.map(group => formatDateRange(group.startDate, group.endDate, locale));
};

