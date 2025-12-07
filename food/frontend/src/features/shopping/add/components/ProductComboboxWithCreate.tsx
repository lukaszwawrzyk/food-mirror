import React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { CheckIcon, Loader2Icon, PlusIcon, SearchIcon, XIcon } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '../../../../shared/hooks/useDebouncedValue';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList, CommandSeparator } from '../../../../shared/components/ui/command';
import { Popover, PopoverAnchor, PopoverContent } from '../../../../shared/components/ui/popover';
import { cn } from '../../../../shared/utils/cn.utils';
import { useTranslation } from '../../../../core/i18n';
import { searchShoppingProducts } from '../services/shopping.add.api';
import { createProductOptionVM, type ProductOptionVM } from '../shared/types';

interface ProductComboboxWithCreateProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  value: ProductOptionVM | null;
  onChange: (value: ProductOptionVM | null) => void;
  onForceCreate: (raw: string) => void;
  disabled?: boolean;
  existingProductIds?: Set<string>;
}

const CREATE_VALUE_PREFIX = '__create__::';

interface InlineCommandInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  isLoading?: boolean;
  onClear?: () => void;
  canClear?: boolean;
  wrapperClassName?: string;
  clearLabel?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

const InlineCommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  InlineCommandInputProps
>(({ isLoading, onClear, canClear, wrapperClassName, className, clearLabel, value, onValueChange, disabled, ...props }, ref) => {
  const showClear = Boolean(onClear) && Boolean(canClear) && !disabled && !isLoading;
  const resolvedClearLabel = clearLabel ?? 'Clear';

  return (
    <div
      className={cn(
        'relative flex h-11 w-full items-center rounded-md border border-input bg-background px-3 text-sm shadow-sm transition focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background dark:bg-secondary dark:border-border',
        { 'opacity-50': disabled },
        wrapperClassName,
      )}
      data-product-combobox-input="true"
    >
      <SearchIcon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
      <CommandPrimitive.Input
        ref={ref}
        className={cn(
          'flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        disabled={disabled}
        value={value}
        onValueChange={onValueChange}
        {...props}
      />
      {isLoading ? (
        <Loader2Icon className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
      ) : showClear ? (
        <button
          type="button"
          onClick={onClear}
          className="ml-2 text-muted-foreground transition hover:text-foreground"
          aria-label={resolvedClearLabel}
        >
          <XIcon className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{resolvedClearLabel}</span>
        </button>
      ) : null}
    </div>
  );
});

InlineCommandInput.displayName = 'InlineCommandInput';

export const ProductComboboxWithCreate: React.FC<ProductComboboxWithCreateProps> = ({
  value,
  onChange,
  onForceCreate,
  disabled = false,
  existingProductIds,
  className,
  ...rest
}) => {
  const { t } = useTranslation();
  const [isDropdownOpen, setDropdownOpen] = React.useState(false);
  const [search, setSearchState] = React.useState('');
  const [announcement, setAnnouncement] = React.useState<string | null>(null);

  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const isSearchDirtyRef = React.useRef(false);
  const hasAutoFocusedRef = React.useRef(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const listboxId = React.useId();
  const pointerDownInsideRef = React.useRef(false);
  const shouldOpenOnFocusRef = React.useRef(false);
  const justClickedInputRef = React.useRef(false);

  const updateSearch = React.useCallback(
    (next: string, { markDirty = true }: { markDirty?: boolean } = {}) => {
      isSearchDirtyRef.current = markDirty;
      setSearchState(next);
      shouldOpenOnFocusRef.current = false;
    },
    [],
  );

  const handleSearchChange = React.useCallback(
    (next: string) => {
      updateSearch(next);
      setDropdownOpen(true);
    },
    [updateSearch],
  );

  const debouncedSearch = useDebouncedValue(search, { delay: 200 });

  const productQuery = useQuery({
    queryKey: ['shopping', 'add', 'products', debouncedSearch],
    queryFn: async () => {
      const items = await searchShoppingProducts({ query: debouncedSearch, limit: 10 });
      return items.map(createProductOptionVM);
    },
    enabled: isDropdownOpen || debouncedSearch.trim().length > 0,
    staleTime: 30_000,
    placeholderData: (previousData) => previousData ?? [],
  });

  const options = React.useMemo(() => productQuery.data ?? [], [productQuery.data]);
  const optionMap = React.useMemo(() => {
    const map = new Map<string, ProductOptionVM>();
    for (const option of options) {
      map.set(option.id, option);
    }
    return map;
  }, [options]);

  const { availableOptions, alreadyAddedOptions } = React.useMemo(() => {
    if (!existingProductIds || existingProductIds.size === 0) {
      return { availableOptions: options, alreadyAddedOptions: [] };
    }

    const available: ProductOptionVM[] = [];
    const alreadyAdded: ProductOptionVM[] = [];

    for (const option of options) {
      if (existingProductIds.has(option.id)) {
        alreadyAdded.push(option);
      } else {
        available.push(option);
      }
    }

    return { availableOptions: available, alreadyAddedOptions: alreadyAdded };
  }, [options, existingProductIds]);

  const hasQuery = search.trim().length > 0;
  const showCreateOption = hasQuery;
  const isLoading = productQuery.isFetching;

  React.useEffect(() => {
    if (disabled) {
      return;
    }

    if (hasAutoFocusedRef.current) {
      return;
    }

    hasAutoFocusedRef.current = true;
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [disabled]);

  React.useEffect(() => {
    if (disabled) {
      setDropdownOpen(false);
    }
  }, [disabled]);

  React.useEffect(() => {
    if (!value && !isSearchDirtyRef.current) {
      updateSearch('', { markDirty: false });
      return;
    }

    if (value && !isSearchDirtyRef.current) {
      updateSearch(value.name, { markDirty: false });
    }
  }, [updateSearch, value]);

  React.useEffect(() => {
    if (!isDropdownOpen) {
      setAnnouncement(null);
      return;
    }

    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [isDropdownOpen]);


  React.useEffect(() => {
    if (!isDropdownOpen) {
      return;
    }

    const count = options.length;
    if (count === 0 && hasQuery) {
      setAnnouncement(t('shopping.latest.add.product.noResults'));
      return;
    }

    if (count === 0) {
      setAnnouncement(null);
      return;
    }

    setAnnouncement(t('shopping.latest.add.product.resultsCount', { count }));
  }, [hasQuery, isDropdownOpen, options.length, t]);

  const handleSelectProduct = React.useCallback(
    (option: ProductOptionVM) => {
      onChange(option);
      updateSearch(option.name, { markDirty: false });
      setDropdownOpen(false);
    },
    [onChange, updateSearch],
  );

  const handleForceCreate = React.useCallback(
    (raw: string) => {
      const normalized = raw.trim();
      if (!normalized) {
        return;
      }
      onForceCreate(normalized);
      updateSearch(normalized, { markDirty: false });
      setDropdownOpen(false);
      pointerDownInsideRef.current = false;
    },
    [onForceCreate, updateSearch],
  );

  const handleInputFocus = React.useCallback(() => {
    if (disabled) {
      return;
    }

    const shouldOpen = shouldOpenOnFocusRef.current || search.length > 0;
    shouldOpenOnFocusRef.current = false;

    if (shouldOpen) {
      setDropdownOpen(true);
    }
  }, [disabled, search.length]);

  const handleInputKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setDropdownOpen(false);
        inputRef.current?.blur();
        return;
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        setDropdownOpen(true);
      }

      if (event.key === 'Enter' && event.shiftKey) {
        event.preventDefault();
        handleForceCreate(search);
        return;
      }

      if (event.key === 'Enter' && !event.shiftKey && options.length === 0) {
        event.preventDefault();
        handleForceCreate(search);
      }
    },
    [handleForceCreate, options.length, search],
  );

  const handleClearSelection = React.useCallback(() => {
    onChange(null);
    updateSearch('', { markDirty: false });
    setDropdownOpen(true);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [onChange, updateSearch]);

  const handleCommandSelect = React.useCallback(
    (selected: string) => {
      if (selected.startsWith(CREATE_VALUE_PREFIX)) {
        const raw = selected.slice(CREATE_VALUE_PREFIX.length);
        handleForceCreate(raw || search);
        return;
      }

      const option = optionMap.get(selected);
      if (option) {
        handleSelectProduct(option);
      }
    },
    [handleForceCreate, handleSelectProduct, optionMap, search],
  );

  const liveMessage = announcement;
  const searchTrimmed = search.trim();
  const canClearInput = search.trim().length > 0 || Boolean(value);
  const showDropdown = isDropdownOpen && !disabled;

  return (
    <div
      ref={containerRef}
      className={className}
      onPointerDownCapture={(event) => {
        pointerDownInsideRef.current = true;
        const target = event.target as HTMLElement | null;
        const isInputClick = target?.closest('[data-product-combobox-input="true"]') != null;
        shouldOpenOnFocusRef.current = isInputClick;

        if (isInputClick && !disabled) {
          // Mark that we just clicked the input - prevents immediate closing by Popover
          justClickedInputRef.current = true;
          setTimeout(() => {
            justClickedInputRef.current = false;
          }, 100);

          // Explicitly open dropdown on click
          if (!isDropdownOpen) {
            setDropdownOpen(true);
          }
        }
      }}
      {...rest}
    >
      <Popover
        modal={false}
        open={showDropdown}
        onOpenChange={(open) => {
          if (disabled) return;

          // If we just clicked the input and Popover wants to close, ignore it
          if (!open && justClickedInputRef.current) {
            return;
          }

          setDropdownOpen(open);
        }}
      >
        <Command
          shouldFilter={false}
          aria-label={t('shopping.latest.add.product.ariaLabel')}
          className="relative w-full overflow-visible bg-transparent text-foreground"
        >
          <PopoverAnchor asChild>
            <div>
              <InlineCommandInput
                ref={inputRef}
                value={search}
                onValueChange={handleSearchChange}
                placeholder={t('shopping.latest.add.product.searchPlaceholder')}
                disabled={disabled}
                onFocus={handleInputFocus}
                onKeyDown={handleInputKeyDown}
                isLoading={isLoading}
                onClear={handleClearSelection}
                canClear={canClearInput}
                clearLabel={t('shopping.latest.add.product.clearSelection')}
                role="combobox"
                aria-expanded={showDropdown}
                aria-haspopup="listbox"
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-label={t('shopping.latest.add.product.triggerLabel')}
              />
            </div>
          </PopoverAnchor>
          <PopoverContent
            className="w-[var(--radix-popover-trigger-width)] p-0"
            align="start"
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onPointerDownOutside={(e) => {
              // Don't close if clicking inside our container (input area)
              if (containerRef.current?.contains(e.target as Node)) {
                e.preventDefault();
              }
            }}
          >
            <div className="overflow-hidden rounded-md border bg-popover shadow-md">
              <CommandList id={listboxId} className="max-h-72">
                <CommandEmpty>
                  {hasQuery
                    ? t('shopping.latest.add.product.noResults')
                    : t('shopping.latest.add.product.startTyping')}
                </CommandEmpty>
                <CommandGroup>
                  {showCreateOption ? (
                    <CommandItem
                      key="create"
                      value={`${CREATE_VALUE_PREFIX}${searchTrimmed}`}
                      onSelect={handleCommandSelect}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        handleCommandSelect(`${CREATE_VALUE_PREFIX}${searchTrimmed}`);
                      }}
                      className="flex items-center gap-2 text-primary"
                    >
                      <PlusIcon className="h-4 w-4" aria-hidden="true" />
                      <span>{t('shopping.latest.add.product.createOption', { name: searchTrimmed })}</span>
                    </CommandItem>
                  ) : null}
                  {availableOptions.map((option) => {
                    const isSelected = option.id === value?.id;
                    return (
                      <CommandItem
                        key={option.id}
                        value={option.id}
                        onSelect={handleCommandSelect}
                        onMouseDown={(event) => {
                          event.preventDefault();
                          handleCommandSelect(option.id);
                        }}
                      >
                        <CheckIcon
                          className={cn('h-4 w-4', {
                            'text-primary': isSelected,
                            'text-transparent': !isSelected,
                          })}
                          aria-hidden="true"
                        />
                        <span className="truncate">{option.name}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
                {alreadyAddedOptions.length > 0 && (
                  <>
                    <CommandSeparator />
                    <CommandGroup
                      heading={t('shopping.latest.add.product.alreadyOnListSection')}
                      className="[&_[cmdk-group-heading]]:pl-8"
                    >
                      {alreadyAddedOptions.map((option) => {
                        const isSelected = option.id === value?.id;
                        return (
                          <CommandItem
                            key={option.id}
                            value={option.id}
                            onSelect={handleCommandSelect}
                            onMouseDown={(event) => {
                              event.preventDefault();
                              handleCommandSelect(option.id);
                            }}
                            className="opacity-50"
                          >
                            <CheckIcon
                              className={cn('h-4 w-4', {
                                'text-primary': isSelected,
                                'text-transparent': !isSelected,
                              })}
                              aria-hidden="true"
                            />
                            <span className="truncate">{option.name}</span>
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </div>
          </PopoverContent>
        </Command>
      </Popover>
      <div aria-live="polite" className="sr-only">
        {liveMessage}
      </div>
    </div>
  );
};
