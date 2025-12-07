import React from 'react';
import type { ProductSortBy } from '../../../../api/gen/types.gen';
import { DEFAULT_PRODUCTS_SEARCH, sanitizeProductsSearch, type ProductsListSearchState } from '../../shared/utils/listState.url';

type SortingState = Array<{ id: string; desc: boolean }>;

const SORT_COLUMN_MAP = {
  name: 'name',
  kcal: 'kcal',
  protein: 'protein',
  fat: 'fat',
  carbs: 'carbs',
} as const;

type SortColumnId = keyof typeof SORT_COLUMN_MAP;

const mapSearchSortToColumn = (sortBy: ProductSortBy): SortColumnId => {
  return SORT_COLUMN_MAP[sortBy] as SortColumnId;
};

interface UseProductsSortingProps {
  search: ProductsListSearchState;
  updateSearchState: (updater: (current: ProductsListSearchState) => ProductsListSearchState) => void;
}

export const useProductsSorting = ({ search, updateSearchState }: UseProductsSortingProps) => {
  const sortingState = React.useMemo(() => {
    const columnId = mapSearchSortToColumn(search.sortBy);
    return [
      {
        id: columnId,
        desc: search.sortOrder === 'desc',
      },
    ];
  }, [search.sortBy, search.sortOrder]);

  const handleSortingChange = React.useCallback(
    (updater: React.SetStateAction<SortingState>) => {
      const nextState = typeof updater === 'function' ? updater(sortingState) : updater;
      if (nextState.length === 0) {
        updateSearchState((current) =>
          sanitizeProductsSearch({
            ...current,
            sortBy: DEFAULT_PRODUCTS_SEARCH.sortBy,
            sortOrder: DEFAULT_PRODUCTS_SEARCH.sortOrder,
            page: 1,
          }),
        );
        return;
      }

      const [first] = nextState;
      if (!first || typeof first.id !== 'string') {
        return;
      }

      const sortId = first.id as SortColumnId;
      const sortBy = SORT_COLUMN_MAP[sortId] ?? DEFAULT_PRODUCTS_SEARCH.sortBy;

      updateSearchState((current) =>
        sanitizeProductsSearch({
          ...current,
          sortBy,
          sortOrder: first.desc ? 'desc' : 'asc',
          page: 1,
        }),
      );
    },
    [sortingState, updateSearchState],
  );

  return {
    sortingState,
    handleSortingChange,
  };
};
