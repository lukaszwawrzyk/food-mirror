import React from 'react';
import { useNavigate } from '@tanstack/react-router';

import { useDebouncedValue } from '../../../../shared/hooks/useDebouncedValue';
import {
  DEFAULT_PRODUCTS_SEARCH,
  sanitizeProductsSearch,
  type ProductsListSearchState,
} from '../../shared/utils/listState.url';

interface UseProductsSearchStateProps {
  search: ProductsListSearchState;
}

export type UpdateProductsSearchState = (
  updater: (current: ProductsListSearchState) => ProductsListSearchState,
) => void;

export const useProductsSearchState = ({ search }: UseProductsSearchStateProps) => {
  const navigate = useNavigate();
  const [queryInput, setQueryInput] = React.useState(search.query ?? '');
  const debouncedQuery = useDebouncedValue(queryInput, { delay: 300 });

  const updateSearchState = React.useCallback<UpdateProductsSearchState>(
    (updater) => {
      void navigate({
        to: '/products',
        search: (current) =>
          sanitizeProductsSearch(
            updater((current as ProductsListSearchState | undefined) ?? DEFAULT_PRODUCTS_SEARCH)
          ),
        replace: true,
      });
    },
    [navigate],
  );

  // Sync URL search.query when route changes
  React.useEffect(() => {
    setQueryInput(search.query ?? '');
  }, [search.query]);

  // Debounce and update URL when input changes
  React.useEffect(() => {
    const normalizedSearchQuery = search.query ?? '';
    if (debouncedQuery === normalizedSearchQuery) {
      return;
    }

    updateSearchState((current) =>
      sanitizeProductsSearch({
        ...current,
        page: 1,
        query: debouncedQuery.trim() ? debouncedQuery : null,
      }),
    );
  }, [debouncedQuery, search.query, updateSearchState]);

  const handleQuerySubmit = React.useCallback(
    (value: string) => {
      setQueryInput(value);
      updateSearchState((current) =>
        sanitizeProductsSearch({
          ...current,
          page: 1,
          query: value.trim() ? value : null,
        }),
      );
    },
    [updateSearchState],
  );

  const handleQueryClear = React.useCallback(() => {
    setQueryInput('');
    updateSearchState((current) =>
      sanitizeProductsSearch({
        ...current,
        page: 1,
        query: null,
      }),
    );
  }, [updateSearchState]);

  const handleCategoryChange = React.useCallback(
    (ids: string[]) => {
      updateSearchState((current) =>
        sanitizeProductsSearch({
          ...current,
          page: 1,
          categoryIds: ids,
        }),
      );
    },
    [updateSearchState],
  );

  const handleIncludeArchivedChange = React.useCallback(
    (value: boolean) => {
      updateSearchState((current) =>
        sanitizeProductsSearch({
          ...current,
          page: 1,
          includeArchived: value,
        }),
      );
    },
    [updateSearchState],
  );

  return {
    queryInput,
    setQueryInput,
    handleQuerySubmit,
    handleQueryClear,
    handleCategoryChange,
    handleIncludeArchivedChange,
    updateSearchState,
  };
};
