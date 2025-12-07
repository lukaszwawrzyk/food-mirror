import { useEffect, useMemo } from 'react';
import {
  keepPreviousData,
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  type ListCategoriesParams,
  updateCategory,
} from './categories.api';
import type {
  CreateProductCategoryRequest,
  PaginatedProductCategoryView,
  ProductCategoryView,
  UpdateProductCategoryRequest,
} from '../../../../api/gen/types.gen';

type CategoriesListParams = Omit<ListCategoriesParams, 'withCounts'>;

export const useCategoriesList = (
  params: CategoriesListParams,
) => {
  return useQuery<PaginatedProductCategoryView>({
    queryKey: ['categories', params],
    queryFn: () => listCategories({ ...params, withCounts: true }),
    staleTime: 30_000,
  });
};

interface CategoriesInfiniteParams {
  pageSize: number;
  query?: string | null;
}

type CategoriesQueryKey = ['categories', CategoriesInfiniteParams];

export const useCategoriesInfinite = (params: CategoriesInfiniteParams) => {
  return useInfiniteQuery<
    PaginatedProductCategoryView,
    Error,
    InfiniteData<PaginatedProductCategoryView, number>,
    CategoriesQueryKey,
    number
  >({
    queryKey: ['categories', params] satisfies CategoriesQueryKey,
    queryFn: ({ pageParam }) =>
      listCategories({
        page: typeof pageParam === 'number' ? pageParam : 1,
        pageSize: params.pageSize,
        query: params.query ?? undefined,
        withCounts: true,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, pageSize, total } = lastPage.pagination;
      const loaded = page * pageSize;
      return loaded < total ? page + 1 : undefined;
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
};

interface UseAllCategoriesParams {
  pageSize?: number;
  query?: string | null;
}

export const useAllCategories = (params?: UseAllCategoriesParams) => {
  const pageSize = params?.pageSize ?? 200;
  const query = params?.query ?? null;

  const infiniteParams = useMemo(
    () => ({
      pageSize,
      query,
    }),
    [pageSize, query],
  );

  const infiniteQuery = useCategoriesInfinite(infiniteParams);
  const { fetchNextPage, hasNextPage, isError, isFetching, isPending, data } = infiniteQuery;

  useEffect(() => {
    if (isError || isPending || isFetching || !hasNextPage) {
      return;
    }

    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isError, isFetching, isPending]);

  const categories = useMemo<ProductCategoryView[]>(() => {
    const pages = data?.pages ?? [];
    if (pages.length === 0) {
      return [];
    }

    const accumulator = new Map<string, ProductCategoryView>();
    for (const page of pages) {
      for (const item of page.items ?? []) {
        accumulator.set(item.id, item);
      }
    }

    return Array.from(accumulator.values());
  }, [data]);

  const total = useMemo(() => {
    const pages = data?.pages ?? [];
    if (pages.length === 0) {
      return 0;
    }

    return pages.reduce((max, page) => {
      const pageTotal = page.pagination?.total ?? 0;
      return pageTotal > max ? pageTotal : max;
    }, 0);
  }, [data]);

  return {
    ...infiniteQuery,
    categories,
    total,
  };
};

interface CategoryByIdOptions {
  enabled?: boolean;
  withCounts?: boolean;
}

export const useCategoryById = (
  id: string | null,
  options?: CategoryByIdOptions,
) => {
  return useQuery<ProductCategoryView>({
    queryKey: ['category', id, { withCounts: options?.withCounts ?? true }],
    queryFn: () => getCategory(id as string, { withCounts: options?.withCounts ?? true }),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 30_000,
  });
};

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation<ProductCategoryView, unknown, CreateProductCategoryRequest>({
    mutationFn: (body) => createCategory(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation<
    ProductCategoryView,
    unknown,
    { id: string; body: UpdateProductCategoryRequest }
  >({
    mutationFn: ({ id, body }) => updateCategory(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: (id) => deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
  });
};
