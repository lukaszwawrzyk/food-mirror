import type { QueryClient } from '@tanstack/react-query';

export interface InvalidateProductQueriesOptions {
  productId?: string;
}

/**
 * Centralized utility for invalidating product-related queries
 */
export const invalidateProductQueries = async (
  queryClient: QueryClient,
  options?: InvalidateProductQueriesOptions,
): Promise<void> => {
  const queries = [
    queryClient.invalidateQueries({ queryKey: ['products'] }),
  ];

  if (options?.productId) {
    queries.push(
      queryClient.invalidateQueries({ queryKey: ['product', options.productId] }),
    );
  }

  await Promise.all(queries);
};

/**
 * Remove a specific product from the cache
 */
export const removeProductQuery = (
  queryClient: QueryClient,
  productId: string,
): void => {
  void queryClient.removeQueries({ queryKey: ['product', productId] });
};
