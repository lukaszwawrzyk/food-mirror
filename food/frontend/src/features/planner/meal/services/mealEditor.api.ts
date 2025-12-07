import { addMealsApiEatingPlanMealsPost } from '../../../../api/gen/sdk.gen';
import type { AddMealsRequest, EatingPlanEntry } from '../../../../api/gen/types.gen';

export const addMeals = async (payload: AddMealsRequest): Promise<EatingPlanEntry[]> => {
  const result = await addMealsApiEatingPlanMealsPost({
    body: payload,
    throwOnError: true,
  });

  return result.data;
};
