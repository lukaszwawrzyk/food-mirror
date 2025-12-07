import React from 'react';
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from 'lucide-react';

import { useTranslation } from '../../../../core/i18n';
import { Button } from '../../../../shared/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../shared/components/ui/popover';
import { PopoverSection } from '../../../../shared/components/ui/popover-section';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '../../../../shared/components/ui/command';
import { cn } from '../../../../shared/utils/cn.utils';
import { useCategoryFilterLabel } from '../hooks/useCategoryFilterLabel';
import type { CategoryOption } from '../types/CategoryOption';

interface CategoryMultiSelectProps {
  categoryOptions: CategoryOption[];
  selectedCategoryIds: string[];
  onCategoryIdsChange: (ids: string[]) => void;
  isCategoriesLoading?: boolean;
}

/**
 * Multi-select dropdown for filtering products by categories.
 * Provides search, toggle selection, and clear functionality.
 */
export const CategoryMultiSelect: React.FC<CategoryMultiSelectProps> = ({
  categoryOptions,
  selectedCategoryIds,
  onCategoryIdsChange,
  isCategoriesLoading = false,
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);

  const selectedLabel = useCategoryFilterLabel({
    selectedCategoryIds,
    categoryOptions,
  });

  const toggleCategory = (id: string) => {
    const isSelected = selectedCategoryIds.includes(id);
    if (isSelected) {
      onCategoryIdsChange(selectedCategoryIds.filter((value) => value !== id));
    } else {
      onCategoryIdsChange([...selectedCategoryIds, id]);
    }
  };

  const categoriesEmpty = categoryOptions.length === 0 && !isCategoriesLoading;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="justify-between sm:w-60"
          disabled={isCategoriesLoading}
        >
          <span className="truncate text-left">{selectedLabel}</span>
          {isCategoriesLoading ? (
            <Loader2Icon className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ChevronsUpDownIcon className="ml-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder={t('products.list.filters.categories.searchPlaceholder')} />
          <CommandEmpty>
            {categoriesEmpty
              ? t('products.list.filters.categories.empty')
              : t('products.list.filters.categories.noMatch')}
          </CommandEmpty>
          <CommandGroup>
            {categoryOptions.map((option) => {
              const isSelected = selectedCategoryIds.includes(option.id);
              return (
                <CommandItem
                  key={option.id}
                  onSelect={() => {
                    toggleCategory(option.id);
                  }}
                >
                  <CheckIcon
                    className={cn('mr-2 h-4 w-4 transition-opacity', {
                      'opacity-100': isSelected,
                      'opacity-0': !isSelected,
                    })}
                    aria-hidden="true"
                  />
                  <span>{option.name}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
          {selectedCategoryIds.length > 0 ? (
            <PopoverSection position="bottom">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => onCategoryIdsChange([])}
              >
                {t('products.list.filters.categories.clear')}
              </Button>
            </PopoverSection>
          ) : null}
        </Command>
      </PopoverContent>
    </Popover>
  );
};
