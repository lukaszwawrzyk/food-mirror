import { getEatingPlanApiEatingPlanGet } from '../../../../api/gen/sdk.gen';
import type { EatingPlanView } from '../../../../api/gen/types.gen';

interface GetPlannerParams {
  fromDate: string;
  toDate: string;
}

export const getPlanner = async ({ fromDate, toDate }: GetPlannerParams): Promise<EatingPlanView> => {
  const result = await getEatingPlanApiEatingPlanGet({
    throwOnError: true,
    query: {
      from_date: fromDate,
      to_date: toDate,
    },
  });

  return result.data;
};
