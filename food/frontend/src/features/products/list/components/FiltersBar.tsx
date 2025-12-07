import React from 'react';

import { useTranslation } from '../../../../core/i18n';
import { SearchInput } from '../../../../shared/components/ui/search-input';
import { Switch } from '../../../../shared/components/ui/switch';
import { Label } from '../../../../shared/components/ui/label';
import { CategoryMultiSelect } from '../../shared/components/CategoryMultiSelect';
import { HStack } from '../../../../shared/components/layout';
import type { CategoryOption } from '../../shared/types/CategoryOption';

interface FiltersBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onQuerySubmit: (value: string) => void;
  onQueryClear: () => void;
  categoryOptions: CategoryOption[];
  selectedCategoryIds: string[];
  onCategoryIdsChange: (ids: string[]) => void;
  includeArchived: boolean;
  onIncludeArchivedChange: (value: boolean) => void;
  isCategoriesLoading?: boolean;
}

/**
 * Filters bar for the products list.
 * Orchestrates search, category filtering, and archive visibility toggle.
 * Category multi-select is extracted as a separate component for better separation of concerns.
 */
export const FiltersBar: React.FC<FiltersBarProps> = ({
  query,
  onQueryChange,
  onQuerySubmit,
  onQueryClear,
  categoryOptions,
  selectedCategoryIds,
  onCategoryIdsChange,
  includeArchived,
  onIncludeArchivedChange,
  isCategoriesLoading = false,
}) => {
  const { t } = useTranslation();

  const handleSubmit = (value: string) => onQuerySubmit(value);

  return (
      <HStack align="center" justify="between" className="flex-col lg:flex-row">
      <HStack align="center" className="w-full flex-col sm:flex-row sm:gap-4">
        <SearchInput
          value={query}
          onChange={onQueryChange}
          onSubmit={handleSubmit}
          onClear={onQueryClear}
          placeholder={t('products.list.filters.searchPlaceholder')}
          ariaLabel={t('products.list.filters.searchAriaLabel')}
          className="sm:max-w-md"
        />

        <CategoryMultiSelect
          categoryOptions={categoryOptions}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryIdsChange={onCategoryIdsChange}
          isCategoriesLoading={isCategoriesLoading}
        />
      </HStack>

      <HStack align="center">
        <Switch
          id="include-archived"
          checked={includeArchived}
          onCheckedChange={(checked) => onIncludeArchivedChange(checked)}
        />
        <Label htmlFor="include-archived" className="text-sm text-muted-foreground">
          {t('products.list.filters.includeArchived')}
        </Label>
      </HStack>
    </HStack>
  );
};
