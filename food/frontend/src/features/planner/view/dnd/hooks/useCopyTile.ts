import type {
  UseMutationOptions,
  UseMutationResult,
} from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";

import type {
  CopyTileRequest,
  EatingPlanEntry,
} from "../../../../../api/gen/types.gen";
import { useApiMutation } from "../../../../../core/query/useApiMutation";
import * as plannerDndApi from "../../services/plannerDnd.api";

export const useCopyTile = (
  options?: UseMutationOptions<
    EatingPlanEntry[],
    Error,
    CopyTileRequest,
    CopyTileRequest
  >
): UseMutationResult<
  EatingPlanEntry[],
  Error,
  CopyTileRequest,
  CopyTileRequest
> => {
  const queryClient = useQueryClient();

  return useApiMutation(
    () => ({
      mutationFn: plannerDndApi.copyTile,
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
