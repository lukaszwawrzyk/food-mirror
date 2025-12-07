import React from 'react';
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from 'lucide-react';

import { Button } from '../../../../../shared/components/ui/button';
import { PopoverSection } from '../../../../../shared/components/ui/popover-section';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '../../../../../shared/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '../../../../../shared/components/ui/popover';
import type { RecipeTemplateIngredientOption } from '../types';
import { cn } from '../../../../../shared/utils/cn.utils';
import { VStack } from '../../../../../shared/components/layout';

interface RecipeTemplateIngredientMultiSelectProps {
  options: RecipeTemplateIngredientOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  emptyLabel: string;
  noMatchLabel: string;
  clearLabel: string;
  disabled?: boolean;
  isLoading?: boolean;
}

export const RecipeTemplateIngredientMultiSelect: React.FC<RecipeTemplateIngredientMultiSelectProps> = ({
  options,
  selectedIds,
  onChange,
  label,
  placeholder,
  searchPlaceholder,
  emptyLabel,
  noMatchLabel,
  clearLabel,
  disabled = false,
  isLoading = false,
}) => {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const filtered = React.useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (normalized.length === 0) {
      return options;
    }
    return options.filter((option) => option.name.toLowerCase().includes(normalized));
  }, [options, search]);

  const toggleId = React.useCallback(
    (id: string) => {
      if (selectedIds.includes(id)) {
        onChange(selectedIds.filter((existing) => existing !== id));
      } else {
        onChange([...selectedIds, id]);
      }
    },
    [onChange, selectedIds],
  );

  const selectedLabels = React.useMemo(() => {
    if (selectedIds.length === 0) {
      return placeholder;
    }

    const names = options.filter((option) => selectedIds.includes(option.id)).map((option) => option.name);
    if (names.length === 0) {
      return placeholder;
    }
    if (names.length > 2) {
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    }
    return names.join(', ');
  }, [options, placeholder, selectedIds]);

  return (
    <VStack gap={2}>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className={cn('w-full justify-between px-3 py-2 text-left', {
              'text-muted-foreground': selectedIds.length === 0,
            })}
            disabled={disabled}
          >
            <span className="truncate">{selectedLabels}</span>
            {isLoading ? (
              <Loader2Icon className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ChevronsUpDownIcon className="ml-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-0" align="start">
          <Command>
            <CommandInput value={search} onValueChange={setSearch} placeholder={searchPlaceholder} />
            <CommandEmpty>{options.length === 0 ? emptyLabel : noMatchLabel}</CommandEmpty>
            <CommandGroup>
              {filtered.map((option) => {
                const isSelected = selectedIds.includes(option.id);
                return (
                  <CommandItem
                    key={option.id}
                    onSelect={() => {
                      toggleId(option.id);
                    }}
                  >
                    <CheckIcon
                      className={cn('mr-2 h-4 w-4', { 'opacity-100': isSelected, 'opacity-0': !isSelected })}
                      aria-hidden="true"
                    />
                    <span>{option.name}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </Command>
          {selectedIds.length > 0 ? (
            <PopoverSection position="bottom">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  onChange([]);
                  setOpen(false);
                }}
              >
                {clearLabel}
              </Button>
            </PopoverSection>
          ) : null}
        </PopoverContent>
      </Popover>
    </VStack>
  );
};
