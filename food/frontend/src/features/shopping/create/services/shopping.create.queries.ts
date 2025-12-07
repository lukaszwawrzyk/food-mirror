import { useQueryClient, useQuery, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query';

import type { CreateShoppingListRequest } from '../../../../api/gen/types.gen';
import { useApiMutation } from '../../../../core/query/useApiMutation';
import { shoppingLatestListQueryKey } from '../../services/shopping.queries';
import { collectProductIds, mapToUnpurchasedItemsVM, type UnpurchasedItemVM } from '../shared';
import { createShoppingList, fetchProductsByIds, fetchUnpurchasedItems } from './shopping.create.api';

export type ShoppingUnpurchasedItemsQueryKey = ['shopping', 'latest', 'unpurchased'];

export const shoppingUnpurchasedItemsQueryKey: ShoppingUnpurchasedItemsQueryKey = [
  'shopping',
  'latest',
  'unpurchased',
];

export const useUnpurchasedItemsQuery = () =>
  useQuery({
    queryKey: shoppingUnpurchasedItemsQueryKey,
    queryFn: async (): Promise<UnpurchasedItemVM[]> => {
      const response = await fetchUnpurchasedItems();
      const items = response.items ?? [];
      const productIds = collectProductIds(items);
      const products = await fetchProductsByIds(productIds);
      const productNameMap = new Map(products.map((product) => [product.id, product.name ?? '']));
      return mapToUnpurchasedItemsVM(items, productNameMap);
    },
    staleTime: 30_000,
  });

export const useCreateShoppingListMutation = (
  options?: UseMutationOptions<void, Error, CreateShoppingListRequest, unknown>,
): UseMutationResult<void, Error, CreateShoppingListRequest, unknown> => {
  const queryClient = useQueryClient();

  return useApiMutation(
    () => ({
      mutationFn: createShoppingList,
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: shoppingLatestListQueryKey }),
          queryClient.invalidateQueries({ queryKey: shoppingUnpurchasedItemsQueryKey }),
        ]);
      },
    }),
    (payload) => payload,
    options,
  );
};
