import React from 'react';
import {
  CheckIcon,
  ChevronsUpDownIcon,
  Loader2Icon,
  PlusIcon,
} from 'lucide-react';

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
import { useTranslation } from '../../../../core/i18n';
import type { ProductCategoryView } from '../../../../api/gen/types.gen';

interface CategorySelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (value: string) => void;
  options: ProductCategoryView[];
  isFetching?: boolean;
  isError?: boolean;
  selectedId: string | null;
  onSelect: (categoryId: string) => void;
  onClear: () => void;
  onCreate: () => void;
}

const getCategoryName = (
  options: ProductCategoryView[],
  selectedId: string | null,
  t: ReturnType<typeof useTranslation>['t'],
): string => {
  if (!selectedId) {
    return t('products.form.categoryPlaceholder');
  }

  const option = options.find((candidate) => candidate.id === selectedId);
  if (option) {
    return option.name;
  }

  return t('products.form.categoryFallback');
};

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  open,
  onOpenChange,
  search,
  onSearchChange,
  options,
  isFetching = false,
  isError = false,
  selectedId,
  onSelect,
  onClear,
  onCreate,
}) => {
  const { t } = useTranslation();

  const selectedCategoryName = React.useMemo(
    () => getCategoryName(options, selectedId, t),
    [options, selectedId, t],
  );

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={isError}
        >
          <span
            className={cn('truncate text-left', {
              'text-muted-foreground': !selectedId,
            })}
          >
            {selectedCategoryName}
          </span>
          {isFetching ? (
            <Loader2Icon className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ChevronsUpDownIcon className="ml-2 h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <PopoverSection position="top">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => {
              onOpenChange(false);
              onCreate();
            }}
          >
            <PlusIcon className="mr-2 h-4 w-4" aria-hidden="true" />
            {t('products.form.newCategory')}
          </Button>
        </PopoverSection>
        <Command>
          <CommandInput
            value={search}
            onValueChange={onSearchChange}
            placeholder={t('products.form.categorySearchPlaceholder')}
          />
          <CommandEmpty>
            {options.length === 0
              ? t('products.form.categoryEmpty')
              : t('products.form.categoryNoResults')}
          </CommandEmpty>
          <CommandGroup>
            {options.map((option) => {
              const isSelected = option.id === selectedId;
              return (
                <CommandItem
                  key={option.id}
                  onSelect={() => {
                    onSelect(option.id);
                    onOpenChange(false);
                  }}
                >
                  <CheckIcon
                    className={cn('mr-2 h-4 w-4', {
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
        </Command>
        {selectedId ? (
          <PopoverSection position="bottom">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => {
                onClear();
                onOpenChange(false);
              }}
            >
              {t('products.form.clearCategory')}
            </Button>
          </PopoverSection>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
