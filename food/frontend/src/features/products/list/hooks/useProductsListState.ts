import React from 'react';

import type { ProductCategoryView } from '../../../../api/gen/types.gen';
import type { CategoryOption } from '../../shared/types/CategoryOption';
import type { ProductListItem } from '../../shared/types/ProductListItem';

interface UseProductsListStateParams {
  categories: ProductCategoryView[];
}

export const useProductsListState = ({ categories }: UseProductsListStateParams) => {
  const [deleteTarget, setDeleteTarget] = React.useState<ProductListItem | null>(null);
  const [restrictTarget, setRestrictTarget] = React.useState<ProductListItem | null>(null);

  const categoryOptions = React.useMemo<CategoryOption[]>(() => {
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
    }));
  }, [categories]);

  const categoryNameMap = React.useMemo(() => {
    return categories.reduce<Map<string, string>>((map, category) => {
      map.set(category.id, category.name);
      return map;
    }, new Map());
  }, [categories]);

  const handleRequestDelete = React.useCallback((product: ProductListItem) => {
    setDeleteTarget(product);
  }, []);

  const handleDeleteRestricted = React.useCallback((product: ProductListItem) => {
    setDeleteTarget(null);
    setRestrictTarget(product);
  }, []);

  const handleDeleteDialogClose = React.useCallback(() => {
    setDeleteTarget(null);
  }, []);

  const handleRestrictDialogClose = React.useCallback(() => {
    setRestrictTarget(null);
  }, []);

  return {
    categoryOptions,
    categoryNameMap,
    deleteTarget,
    restrictTarget,
    handleRequestDelete,
    handleDeleteRestricted,
    handleDeleteDialogClose,
    handleRestrictDialogClose,
  };
};
