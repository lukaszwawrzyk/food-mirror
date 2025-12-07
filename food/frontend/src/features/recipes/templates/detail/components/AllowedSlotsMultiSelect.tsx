import React from 'react';
import { CheckIcon, ChevronsUpDownIcon, Loader2Icon } from 'lucide-react';

import type { MealSlot } from '../../../../../api/gen/types.gen';
import { useTranslation } from '../../../../../core/i18n';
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

interface AllowedSlotsMultiSelectProps {
  slots: MealSlot[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export const AllowedSlotsMultiSelect: React.FC<AllowedSlotsMultiSelectProps> = ({
  slots,
  selectedIds,
  onChange,
  isLoading = false,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const filteredSlots = React.useMemo(() => {
    const normalized = search.trim().toLowerCase();
    if (normalized.length === 0) {
      return slots;
    }
    return slots.filter((slot) => slot.name.toLowerCase().includes(normalized));
  }, [search, slots]);

  const selectedLabel = React.useMemo(() => {
    if (selectedIds.length === 0) {
      return t('recipes.templates.form.allowedSlots.placeholder');
    }

    const selectedNames = slots
      .filter((slot) => selectedIds.includes(slot.id))
      .map((slot) => slot.name);

    if (selectedNames.length === 0) {
      return t('recipes.templates.form.allowedSlots.placeholder');
    }

    return selectedNames.join(', ');
  }, [selectedIds, slots, t]);

  const toggleSlot = React.useCallback(
    (slotId: string) => {
      if (selectedIds.includes(slotId)) {
        onChange(selectedIds.filter((id) => id !== slotId));
      } else {
        onChange([...selectedIds, slotId]);
      }
    },
    [onChange, selectedIds],
  );

  const hasResults = filteredSlots.length > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-between"
          disabled={disabled}
        >
          <span
            className={cn('truncate text-left', {
              'text-muted-foreground': selectedIds.length === 0,
            })}
          >
            {selectedLabel}
          </span>
          {isLoading ? (
            <Loader2Icon className="ml-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ChevronsUpDownIcon className="ml-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <Command>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder={t('recipes.templates.form.allowedSlots.searchPlaceholder')}
          />
          <CommandEmpty>
            {hasResults
              ? t('recipes.templates.form.allowedSlots.noMatch')
              : t('recipes.templates.form.allowedSlots.empty')}
          </CommandEmpty>
          <CommandGroup>
            {filteredSlots.map((slot) => {
              const isSelected = selectedIds.includes(slot.id);
              return (
                <CommandItem
                  key={slot.id}
                  onSelect={() => {
                    toggleSlot(slot.id);
                  }}
                >
                  <CheckIcon
                    className={cn('mr-2 h-4 w-4', {
                      'opacity-100': isSelected,
                      'opacity-0': !isSelected,
                    })}
                    aria-hidden="true"
                  />
                  <span>{slot.name}</span>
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
              {t('recipes.templates.form.allowedSlots.clear')}
            </Button>
          </PopoverSection>
        ) : null}
      </PopoverContent>
    </Popover>
  );
};
