import { useQueryClient } from "@tanstack/react-query";
import type {
  UseMutationOptions,
  UseMutationResult,
} from "@tanstack/react-query";

import type {
  EatingPlanEntry,
  MoveTileRequest,
} from "../../../../../api/gen/types.gen";
import { useApiMutation } from "../../../../../core/query/useApiMutation";
import * as plannerDndApi from "../../services/plannerDnd.api";

export const useMoveTile = (
  options?: UseMutationOptions<
    EatingPlanEntry[],
    Error,
    MoveTileRequest,
    MoveTileRequest
  >
): UseMutationResult<
  EatingPlanEntry[],
  Error,
  MoveTileRequest,
  MoveTileRequest
> => {
  const queryClient = useQueryClient();

  return useApiMutation(
    () => ({
      mutationFn: plannerDndApi.moveTile,
      onSuccess: async () => {
        // Invalidate planner queries to refresh the view
        await queryClient.invalidateQueries({ queryKey: ["planner"] });
        // Invalidate eating plan recipe templates since lastEatenAt changes
        await queryClient.invalidateQueries({ queryKey: ["eating-plan-templates"] });
      },
    }),
    (variables) => variables,
    options
  );
};
