import React from 'react';
import { useTranslation } from '../../../../core/i18n';
import type { CategoryOption } from '../types/CategoryOption';

interface UseCategoryFilterLabelProps {
  selectedCategoryIds: string[];
  categoryOptions: CategoryOption[];
}

/**
 * Computes the display label for selected categories in the filter.
 * Returns appropriate text based on selection count and available categories.
 */
export const useCategoryFilterLabel = ({
  selectedCategoryIds,
  categoryOptions,
}: UseCategoryFilterLabelProps): string => {
  const { t } = useTranslation();

  return React.useMemo(() => {
    if (selectedCategoryIds.length === 0) {
      return t('products.list.filters.categories.all');
    }

    if (selectedCategoryIds.length === 1) {
      const option = categoryOptions.find((item) => item.id === selectedCategoryIds[0]);
      return option?.name ?? t('products.list.filters.categories.selected', { count: 1 });
    }

    return t('products.list.filters.categories.selected', { count: selectedCategoryIds.length });
  }, [categoryOptions, selectedCategoryIds, t]);
};
