import React from 'react';

import { mergeProductsSearch, type ProductsListSearchState } from '../../shared/utils/listState.url';
import { useProductsInfinite } from '../../services/products.queries';
import type { ProductListItem } from '../../shared/types/ProductListItem';
import { mapPaginatedProductsToListItems } from '../../shared/utils/products.mappers';
import type { UpdateProductsSearchState } from './useProductsSearchState';

interface UseProductsListDataParams {
  search: ProductsListSearchState;
  updateSearchState: UpdateProductsSearchState;
  categoryNameMap: Map<string, string>;
}

export const useProductsListData = ({
  search,
  updateSearchState,
  categoryNameMap,
}: UseProductsListDataParams) => {
  const categoryIdsKey = React.useMemo(() => {
    if (search.categoryIds.length === 0) {
      return '';
    }
    const uniqueSorted = Array.from(new Set(search.categoryIds)).sort();
    return uniqueSorted.join('|');
  }, [search.categoryIds]);

  const stableCategoryIds = React.useMemo(() => {
    return categoryIdsKey ? categoryIdsKey.split('|') : [];
  }, [categoryIdsKey]);

  const productsQueryParams = React.useMemo(
    () => ({
      pageSize: search.pageSize,
      sortBy: search.sortBy,
      sortOrder: search.sortOrder,
      query: search.query,
      categoryIds: stableCategoryIds,
      includeArchived: search.includeArchived,
      initialPage: search.page,
    }),
    [stableCategoryIds, search.includeArchived, search.page, search.pageSize, search.query, search.sortBy, search.sortOrder],
  );

  const productsQuery = useProductsInfinite(productsQueryParams);
  const {
    data: productsData,
    fetchNextPage,
    hasNextPage,
    isError: isProductsError,
    isFetching,
    isFetchingNextPage,
    isLoading: isProductsLoading,
    isPlaceholderData,
    refetch: refetchProducts,
  } = productsQuery;

  const products = React.useMemo<ProductListItem[]>(
    () => mapPaginatedProductsToListItems(productsData, categoryNameMap),
    [categoryNameMap, productsData],
  );

  const handleLoadMore = React.useCallback(() => {
    if (isFetchingNextPage || !hasNextPage) {
      return;
    }
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  React.useEffect(() => {
    if (!productsData) {
      return;
    }

    const loadedPages = productsData.pages.length;
    if (search.page > loadedPages && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, productsData, search.page]);

  React.useEffect(() => {
    if (!productsData || isPlaceholderData) {
      return;
    }

    const loadedPages = productsData.pages.length;
    if (loadedPages === 0) {
      return;
    }

    const lastPageNumber = productsData.pages[loadedPages - 1]?.pagination.page ?? 1;
    if (lastPageNumber !== search.page) {
      updateSearchState((current) =>
        mergeProductsSearch(current, {
          page: lastPageNumber,
        }),
      );
    }
  }, [isPlaceholderData, productsData, search.page, updateSearchState]);

  const [isSpinnerVisible, setSpinnerVisible] = React.useState(false);

  React.useEffect(() => {
    if (isFetching) {
      const timer = setTimeout(() => {
        setSpinnerVisible(true);
      }, 500);

      return () => clearTimeout(timer);
    }

    setSpinnerVisible(false);
    return undefined;
  }, [isFetching]);

  return {
    products,
    isSpinnerVisible,
    isProductsError,
    isProductsFetching: isFetching,
    isProductsLoading,
    isFetchingNextPage,
    hasNextPage: Boolean(hasNextPage),
    refetchProducts,
    handleLoadMore,
  };
};
