import { useMutation, useQueryClient, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';

import type { ProductAmountInput, ProductAmountOutput, ShoppingListViewOutput } from '../../../../api/gen/types.gen';
import { shoppingLatestListQueryKey } from '../../services/shopping.queries';
import {
  type ChangeItemAmountPayload,
  type ChangeUncataloguedItemNamePayload,
  type RemoveItemPayload,
  type ResetItemAmountPayload,
} from '../../services/shopping.api';
import { executeOrQueue } from '../../services/shopping.offline';
import { serializeShoppingItemId } from '../../shared/utils/id.utils';

type MutationResult<TData, TVariables> = UseMutationResult<TData, Error, TVariables>;

interface MutationContext {
  previous: ShoppingListViewOutput | null | undefined;
}

// Convert ProductAmountInput (from API request) to ProductAmountOutput (from API response)
const convertAmountInputToOutput = (input: ProductAmountInput | null | undefined): ProductAmountOutput | null => {
  if (!input) return null;
  return {
    quantity: input.quantity.toString(),
    unit: {
      unitTypeId: input.unit.unitTypeId ?? null,
      gramsPerUnit: input.unit.gramsPerUnit.toString(),
    },
  };
};

export const useChangeItemAmountMutation = (
  options?: UseMutationOptions<'executed' | 'queued', Error, ChangeItemAmountPayload, MutationContext>,
): MutationResult<'executed' | 'queued', ChangeItemAmountPayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: ChangeItemAmountPayload) => executeOrQueue('changeAmount', payload),
    onMutate: async (variables) => {
      const previous = queryClient.getQueryData<ShoppingListViewOutput | null | undefined>(
        shoppingLatestListQueryKey,
      );

      if (previous) {
        const targetSerializedId = serializeShoppingItemId(variables.id);
        const updated: ShoppingListViewOutput = {
          ...previous,
          categories: previous.categories?.map((category) => ({
            ...category,
            items: category.items?.map((item) => {
              const itemSerializedId = serializeShoppingItemId(item.id);
              if (itemSerializedId === targetSerializedId) {
                return {
                  ...item,
                  amount: convertAmountInputToOutput(variables.amount),
                  isOverridden: true,
                };
              }
              return item;
            }),
          })),
        };
        queryClient.setQueryData(shoppingLatestListQueryKey, updated);
      }

      return { previous };
    },
    onError: (error, variables, context, mutation) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(shoppingLatestListQueryKey, context.previous);
      }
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

export const useResetItemAmountMutation = (
  options?: UseMutationOptions<'executed' | 'queued', Error, ResetItemAmountPayload, MutationContext>,
): MutationResult<'executed' | 'queued', ResetItemAmountPayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: ResetItemAmountPayload) => executeOrQueue('resetAmount', payload),
    onMutate: async (variables) => {
      const previous = queryClient.getQueryData<ShoppingListViewOutput | null | undefined>(
        shoppingLatestListQueryKey,
      );

      if (previous) {
        const targetSerializedId = serializeShoppingItemId(variables.id);
        const updated: ShoppingListViewOutput = {
          ...previous,
          categories: previous.categories?.map((category) => ({
            ...category,
            items: category.items?.map((item) => {
              const itemSerializedId = serializeShoppingItemId(item.id);
              if (itemSerializedId === targetSerializedId) {
                return {
                  ...item,
                  amount: null,
                  isOverridden: false,
                };
              }
              return item;
            }),
          })),
        };
        queryClient.setQueryData(shoppingLatestListQueryKey, updated);
      }

      return { previous };
    },
    onError: (error, variables, context, mutation) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(shoppingLatestListQueryKey, context.previous);
      }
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

export const useRemoveItemMutation = (
  options?: UseMutationOptions<'executed' | 'queued', Error, RemoveItemPayload, MutationContext>,
): MutationResult<'executed' | 'queued', RemoveItemPayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: RemoveItemPayload) => executeOrQueue('removeItem', payload),
    onMutate: async (variables) => {
      const previous = queryClient.getQueryData<ShoppingListViewOutput | null | undefined>(
        shoppingLatestListQueryKey,
      );

      if (previous) {
        const targetSerializedId = serializeShoppingItemId(variables.id);
        const updated: ShoppingListViewOutput = {
          ...previous,
          categories: previous.categories?.map((category) => ({
            ...category,
            items: category.items?.filter((item) => {
              const itemSerializedId = serializeShoppingItemId(item.id);
              return itemSerializedId !== targetSerializedId;
            }),
          })),
        };
        queryClient.setQueryData(shoppingLatestListQueryKey, updated);
      }

      return { previous };
    },
    onError: (error, variables, context, mutation) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(shoppingLatestListQueryKey, context.previous);
      }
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

export const useChangeUncataloguedItemNameMutation = (
  options?: UseMutationOptions<'executed' | 'queued', Error, ChangeUncataloguedItemNamePayload, MutationContext>,
): MutationResult<'executed' | 'queued', ChangeUncataloguedItemNamePayload> => {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...restOptions } = options ?? {};

  return useMutation({
    ...restOptions,
    mutationFn: (payload: ChangeUncataloguedItemNamePayload) => executeOrQueue('renameItem', payload),
    onMutate: async (variables) => {
      const previous = queryClient.getQueryData<ShoppingListViewOutput | null | undefined>(
        shoppingLatestListQueryKey,
      );

      if (previous) {
        const updated: ShoppingListViewOutput = {
          ...previous,
          categories: previous.categories?.map((category) => ({
            ...category,
            items: category.items?.map((item) => {
              // Match uncatalogued items by name
              if (item.id.type === 'uncatalogued' && item.name === variables.oldName) {
                return {
                  ...item,
                  name: variables.newName,
                };
              }
              return item;
            }),
          })),
        };
        queryClient.setQueryData(shoppingLatestListQueryKey, updated);
      }

      return { previous };
    },
    onError: (error, variables, context, mutation) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(shoppingLatestListQueryKey, context.previous);
      }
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
