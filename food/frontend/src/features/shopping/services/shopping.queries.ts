import { useMutation, useQuery, useQueryClient, keepPreviousData, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';

import type { ShoppingListViewOutput } from '../../../api/gen/types.gen';
import {
  createLatestShoppingList,
  deleteLatestShoppingList,
  getLatestShoppingList,
  resetLatestShoppingList,
  type ChangeItemBoughtStatusPayload,
  type CreateShoppingListPayload,
} from './shopping.api';
import { executeOrQueue } from './shopping.offline';
import { serializeShoppingItemId } from '../shared/utils/id.utils';

export type ShoppingLatestListQueryKey = ['shopping', 'latest'];

export const shoppingLatestListQueryKey: ShoppingLatestListQueryKey = ['shopping', 'latest'];

// Note: shopId is stored in query options, not in key (for simpler cache management)

interface MutationContext {
  previous: ShoppingListViewOutput | null | undefined;
}

export const useShoppingLatestListQuery = (shopId?: string) =>
  useQuery({
    // Note: shopId triggers refetch but data is shared across all shop views
    queryKey: [...shoppingLatestListQueryKey, shopId] as const,
    queryFn: async () => {
      const shoppingList = await getLatestShoppingList(shopId);
      return shoppingList ?? null;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,
  });

export const useChangeItemBoughtStatusMutation = (
  options?: UseMutationOptions<'executed' | 'queued', Error, ChangeItemBoughtStatusPayload, MutationContext>,
): UseMutationResult<'executed' | 'queued', Error, ChangeItemBoughtStatusPayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: ChangeItemBoughtStatusPayload) => executeOrQueue('changeBought', payload),
    onMutate: async (variables) => {
      // Get all shopping list queries and update them optimistically
      const queries = queryClient.getQueriesData<ShoppingListViewOutput | null>({
        queryKey: shoppingLatestListQueryKey,
      });

      const previousMap = new Map<readonly unknown[], ShoppingListViewOutput | null | undefined>();
      
      for (const [key, data] of queries) {
        previousMap.set(key, data);
        if (data) {
          const targetSerializedId = serializeShoppingItemId(variables.id);
          const updated: ShoppingListViewOutput = {
            ...data,
            categories: data.categories?.map((category) => ({
              ...category,
              items: category.items?.map((item) => {
                const itemSerializedId = serializeShoppingItemId(item.id);
                if (itemSerializedId === targetSerializedId) {
                  return {
                    ...item,
                    isBought: variables.isBought,
                  };
                }
                return item;
              }),
            })),
          };
          queryClient.setQueryData(key, updated);
        }
      }

      return { previous: previousMap.values().next().value };
    },
    onError: (error, variables, context, mutation) => {
      // Invalidate all to restore correct state
      queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
      if (onError) {
        onError(error, variables, context, mutation);
      }
    },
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

export const useResetLatestListMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => resetLatestShoppingList(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
    },
  });
};

export const useDeleteLatestListMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteLatestShoppingList(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
    },
  });
};

export const useCreateLatestListMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateShoppingListPayload) => createLatestShoppingList(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey });
    },
  });
};
