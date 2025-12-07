import {
  differenceInDays,
  formatIsoDate,
  getEndOfWeek,
  getStartOfWeek,
  getTodayUtc,
  parseIsoDate,
  type StartOfWeek,
} from '../../../../shared/utils/date.utils';
import type { PlannerSearchState } from './searchParams';

export interface PlannerRangeSync {
  from: string;
  to: string;
  needsSync: boolean;
}

export const ensurePlannerRange = (
  search: PlannerSearchState,
  startOfWeek: StartOfWeek,
): PlannerRangeSync => {
  const fromDate = search.from_date ? parseIsoDate(search.from_date) : null;
  const toDate = search.to_date ? parseIsoDate(search.to_date) : null;

  if (fromDate && toDate && toDate.getTime() >= fromDate.getTime()) {
    const span = differenceInDays(fromDate, toDate);
    if (span === 6) {
      return {
        from: formatIsoDate(fromDate),
        to: formatIsoDate(toDate),
        needsSync: false,
      };
    }
  }

  const today = getTodayUtc();
  const start = getStartOfWeek(today, startOfWeek);
  const end = getEndOfWeek(start);

  return {
    from: formatIsoDate(start),
    to: formatIsoDate(end),
    needsSync: true,
  };
};
