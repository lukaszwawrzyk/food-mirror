import type { UseMutationOptions, UseMutationResult } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';

import type { EatingPlanEntry, SwapTilesRequest } from '../../../../../api/gen/types.gen';
import { useApiMutation } from '../../../../../core/query/useApiMutation';
import * as plannerDndApi from '../../services/plannerDnd.api';

export const useSwapTiles = (
  options?: UseMutationOptions<
    { a: EatingPlanEntry[]; b: EatingPlanEntry[] },
    Error,
    SwapTilesRequest,
    SwapTilesRequest
  >,
): UseMutationResult<
  { a: EatingPlanEntry[]; b: EatingPlanEntry[] },
  Error,
  SwapTilesRequest,
  SwapTilesRequest
> => {
  const queryClient = useQueryClient();

  return useApiMutation(
    () => ({
      mutationFn: plannerDndApi.swapTiles,
      onSuccess: async () => {
        // Invalidate planner queries to refresh the view
        await queryClient.invalidateQueries({ queryKey: ['planner'] });
        // Invalidate eating plan recipe templates since lastEatenAt changes
        await queryClient.invalidateQueries({ queryKey: ['eating-plan-templates'] });
      },
    }),
    (variables) => variables,
    options,
  );
};
