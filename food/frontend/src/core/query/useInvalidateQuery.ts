import { useCallback } from 'react';
import {
  useQueryClient,
  type InvalidateQueryFilters,
  type QueryKey,
} from '@tanstack/react-query';

type QueryKeyFactory<TQueryKey extends QueryKey> = () => TQueryKey;

type InvalidateOptions = Omit<InvalidateQueryFilters, 'queryKey'>;

export const useInvalidateQuery = <TQueryKey extends QueryKey>(
  queryKeyFactory: QueryKeyFactory<TQueryKey>,
  filters?: InvalidateOptions,
) => {
  const queryClient = useQueryClient();

  return useCallback(() => {
    const queryKey = queryKeyFactory();

    return queryClient.invalidateQueries({
      ...filters,
      queryKey,
    });
  }, [queryClient, filters, queryKeyFactory]);
};
