import { useQuery } from '@tanstack/react-query';

import { searchProducts } from '../../services/templateDetail.api';
import type { ProductOutput } from '../../../../../api/gen/types.gen';

interface UseProductSearchOptions {
  query: string;
  enabled?: boolean;
  limit?: number;
}

export const useProductSearch = ({
  query,
  enabled = true,
  limit = 20,
}: UseProductSearchOptions) =>
  useQuery<ProductOutput[]>({
    queryKey: ['product-search', query, limit],
    queryFn: () => searchProducts({ query, limit }),
    enabled,
    staleTime: 30_000,
    gcTime: 5 * 60 * 1000,
  });
