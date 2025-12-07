import { keepPreviousData, useQuery } from '@tanstack/react-query';

import type { EatingPlanView } from '../../../../api/gen/types.gen';
import { getPlanner } from './planner.api';

export interface PlannerQueryVariables {
  fromDate: string;
  toDate: string;
}

type PlannerQueryKey = ['planner', { fromDate: string; toDate: string }];

export const usePlannerQuery = ({ fromDate, toDate }: PlannerQueryVariables) =>
  useQuery<EatingPlanView, Error, EatingPlanView, PlannerQueryKey>({
    queryKey: [
      'planner',
      {
        fromDate,
        toDate,
      },
    ],
    queryFn: () => getPlanner({ fromDate, toDate }),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
