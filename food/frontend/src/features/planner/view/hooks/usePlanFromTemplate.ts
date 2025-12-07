import { useQueryClient } from "@tanstack/react-query";
import type {
  UseMutationOptions,
  UseMutationResult,
} from "@tanstack/react-query";

import type {
  AddMealsRequest,
  EatingPlanEntry,
} from "../../../../api/gen/types.gen";
import { useApiMutation } from "../../../../core/query/useApiMutation";
import { addMeals } from "../../meal/services/mealEditor.api";

export const usePlanFromTemplate = (
  options?: UseMutationOptions<
    EatingPlanEntry[],
    Error,
    AddMealsRequest,
    AddMealsRequest
  >
): UseMutationResult<
  EatingPlanEntry[],
  Error,
  AddMealsRequest,
  AddMealsRequest
> => {
  const queryClient = useQueryClient();

  return useApiMutation(
    () => ({
      mutationFn: addMeals,
      onSuccess: async () => {
        // Invalidate planner queries to refresh the view after planning from template
        await queryClient.invalidateQueries({ queryKey: ["planner"] });
      },
    }),
    (variables) => variables,
    options
  );
};
