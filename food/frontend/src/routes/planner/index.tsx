import { createFileRoute, redirect } from '@tanstack/react-router';

import { PlannerPage } from '../../features/planner';
import { getStoredStartOfWeekPreference } from '../../features/planner/view/hooks/useStartOfWeekPreference';
import { ensurePlannerRange } from '../../features/planner/shared/utils/range.utils';
import {
  mergePlannerSearch,
  parsePlannerSearch,
  type PlannerSearchState,
} from '../../features/planner/shared/utils/searchParams';
import type { StartOfWeek } from '../../shared/utils/date.utils';

export const Route = createFileRoute('/planner/')({
  beforeLoad: ({ location }) => {
    const rawSearch = (location.search ?? {}) as Record<string, unknown>;
    const search = parsePlannerSearch(rawSearch);
    const startOfWeek: StartOfWeek = getStoredStartOfWeekPreference() ?? 'monday';
    const range = ensurePlannerRange(search, startOfWeek);

    if (range.needsSync) {
      const nextSearch: PlannerSearchState = mergePlannerSearch(search, {
        from_date: range.from,
        to_date: range.to,
      });

      throw redirect({
        to: '/planner',
        search: nextSearch,
        replace: true,
      });
    }
  },
  component: PlannerPage,
});
