import React from 'react';

import type { PlannerViewModel } from '../types';
import type { PlannerQueryVariables } from '../services/planner.queries';
import { usePlannerQuery } from '../services/planner.queries';
import { useMealSlotsQuery, useUsersQuery } from '../../../recipes/shared/services/referenceData.queries';
import { buildPlannerViewModel } from '../utils/viewModel';

interface UsePlannerDataOptions extends PlannerQueryVariables {
  language: string;
  unknownParticipantLabel: string;
}

export const usePlannerData = ({
  fromDate,
  toDate,
  language,
  unknownParticipantLabel,
}: UsePlannerDataOptions) => {
  const plannerQuery = usePlannerQuery({ fromDate, toDate });
  const mealSlotsQuery = useMealSlotsQuery();
  const usersQuery = useUsersQuery();

  const viewModel = React.useMemo<PlannerViewModel | null>(() => {
    if (!plannerQuery.data) {
      return null;
    }
    return buildPlannerViewModel({
      plan: plannerQuery.data,
      mealSlots: mealSlotsQuery.data ?? [],
      users: usersQuery.data ?? [],
      unknownLabel: unknownParticipantLabel,
      language,
    });
  }, [
    plannerQuery.data,
    mealSlotsQuery.data,
    usersQuery.data,
    unknownParticipantLabel,
    language,
  ]);

  return {
    viewModel,
    plannerQuery,
    mealSlotsQuery,
    usersQuery,
  } as const;
};
