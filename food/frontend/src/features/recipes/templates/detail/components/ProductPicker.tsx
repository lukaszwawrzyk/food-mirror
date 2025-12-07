import React from 'react';
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from 'lucide-react';

import { useTranslation } from '../../../../../core/i18n';
import { useDebouncedValue } from '../../../../../shared/hooks/useDebouncedValue';
import { Button } from '../../../../../shared/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../../shared/components/ui/popover';
import { PopoverSection } from '../../../../../shared/components/ui/popover-section';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '../../../../../shared/components/ui/command';
import { cn } from '../../../../../shared/utils/cn.utils';
import type { ProductOutput } from '../../../../../api/gen/types.gen';
import { useProductSearch } from '../hooks/useProductSearch';

interface ProductPickerProps {
  selectedProductId: string | null;
  selectedLabel?: string;
  onSelect: (product: ProductOutput) => void;
  onClear: () => void;
  disabled?: boolean;
}

export const ProductPicker: React.FC<ProductPickerProps> = ({
  selectedProductId,
  selectedLabel,
  onSelect,
  onClear,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const debouncedSearch = useDebouncedValue(search, { delay: 300 });

  React.useEffect(() => {
    if (!open) {
      setSearch('');
    }
  }, [open]);

  const searchQuery = useProductSearch({
    query: debouncedSearch,
    enabled: open,
    limit: 20,
  });

  const products = searchQuery.data ?? [];
  const isLoading = searchQuery.isFetching;

  const normalizedLabel =
    typeof selectedLabel === 'string' && selectedLabel.trim().length > 0
      ? selectedLabel
      : null;
  const normalizedProductId =
    typeof selectedProductId === 'string' && selectedProductId.trim().length > 0
      ? selectedProductId
      : null;

  const label =
    normalizedLabel ??
    normalizedProductId ??
    t('recipes.templates.form.product.placeholder');
  const showPlaceholder = !normalizedLabel && !normalizedProductId;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn('w-full justify-between', {
            'text-muted-foreground': showPlaceholder,
          })}
          disabled={disabled}
        >
          <span className="truncate text-left">{label}</span>
          {isLoading ? (
            <Loader2Icon className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ChevronsUpDownIcon className="ml-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder={t('recipes.templates.form.product.searchPlaceholder')}
          />
          <CommandEmpty>
            {products.length === 0
              ? t('recipes.templates.form.product.empty')
              : t('recipes.templates.form.product.noMatch')}
          </CommandEmpty>
          <CommandGroup>
            {products.map((product) => {
              const isSelected = product.id === selectedProductId;
              return (
                <CommandItem
                  key={product.id}
                  onSelect={() => {
                    onSelect(product);
                    setOpen(false);
                  }}
                >
                  <CheckIcon
                    className={cn('mr-2 h-4 w-4', {
                      'opacity-100': isSelected,
                      'opacity-0': !isSelected,
                    })}
                    aria-hidden="true"
                  />
                  <span className="truncate">{product.name}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </Command>
        {selectedProductId ? (
          <PopoverSection position="bottom">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
            >
              {t('recipes.templates.form.product.clear')}
            </Button>
          </PopoverSection>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
