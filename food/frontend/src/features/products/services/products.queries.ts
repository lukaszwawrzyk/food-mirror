import React from "react";
import {
  keepPreviousData,
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQueryClient,
} from "@tanstack/react-query";

import {
  archiveProduct,
  deleteProduct,
  getProduct,
  listProducts,
  unarchiveProduct,
  updateProduct,
} from "../services/products.api";
import type { PaginatedProduct, ProductSortBy, SortingOrder, ProductOutput } from "../../../api/gen/types.gen";
import type { UpdateProductRequest } from "../../../api/gen/types.gen";

interface ProductsInfiniteParams {
  pageSize: number;
  sortBy: ProductSortBy;
  sortOrder: SortingOrder;
  query?: string | null;
  categoryIds?: string[];
  includeArchived?: boolean;
  initialPage?: number;
}

type ProductsQueryKey = [
  "products",
  Omit<ProductsInfiniteParams, "initialPage">
];

export const useProductsInfinite = (params: ProductsInfiniteParams) => {
  const { initialPage = 1, ...queryParams } = params;

  return useInfiniteQuery<
    PaginatedProduct,
    Error,
    InfiniteData<PaginatedProduct, number>,
    ProductsQueryKey,
    number
  >({
    queryKey: ["products", queryParams] satisfies ProductsQueryKey,
    queryFn: ({ pageParam }) =>
      listProducts({
        page: typeof pageParam === "number" ? pageParam : initialPage,
        pageSize: queryParams.pageSize,
        sortBy: queryParams.sortBy,
        sortOrder: queryParams.sortOrder,
        query: queryParams.query ?? undefined,
        categoryIds: queryParams.categoryIds ?? [],
        includeArchived: queryParams.includeArchived ?? false,
      }),
    initialPageParam: initialPage,
    getNextPageParam: (lastPage) => {
      const { page, pageSize, total } = lastPage.pagination;
      const loaded = page * pageSize;
      return loaded < total ? page + 1 : undefined;
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();
  return useMutation<ProductOutput, unknown, { id: string; data: UpdateProductRequest }>({
    mutationFn: ({ id, data }) => updateProduct(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(['product', updated.id], updated);
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useArchiveProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archiveProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useUnarchiveProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unarchiveProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

type ProductsByIdResult = {
  data: Map<string, ProductOutput>;
  isLoading: boolean;
  isError: boolean;
};

export const useProductsByIds = (ids: string[] | Set<string>): ProductsByIdResult => {
  const uniqueIds = React.useMemo(
    () => Array.from(new Set(ids instanceof Set ? Array.from(ids) : ids)).filter(Boolean),
    [ids],
  );

  const result = useQueries({
    queries: uniqueIds.map((id) => ({
      queryKey: ["product", id] as const,
      queryFn: () => getProduct(id),
      staleTime: 5 * 60 * 1000,
      enabled: Boolean(id),
    })),
    combine: (queries) => {
      const map = new Map<string, ProductOutput>();
      queries.forEach((query, index) => {
        const product = query.data;
        if (product) {
          map.set(uniqueIds[index], product);
        }
      });
      return {
        data: map,
        isLoading: queries.some((q) => q.isLoading),
        isError: queries.some((q) => q.isError),
      };
    },
  });

  return result;
};
