import { useMutation, useQueryClient, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';

import { executeOrQueue } from '../../services/shopping.offline';
import { shoppingLatestListQueryKey } from '../../services/shopping.queries';
import type { AddItemSubmitPayload } from '../shared/types';

export const useAddItem = (
  options?: UseMutationOptions<'executed' | 'queued', Error, AddItemSubmitPayload>,
): UseMutationResult<'executed' | 'queued', Error, AddItemSubmitPayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: AddItemSubmitPayload) => executeOrQueue('addItem', payload),
    onSuccess: async (result, variables, context, mutation) => {
      if (result === 'executed') {
        await queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
      }
      if (onSuccess) {
        await onSuccess(result, variables, context, mutation);
      }
    },
  });
};
