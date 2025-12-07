import React from 'react';
import { ArrowDownAZ, Check, ChevronDown, Store } from 'lucide-react';

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../../../../shared/components/ui/popover';
import { Button } from '../../../../shared/components/ui/button';
import { useShopsQuery } from '../../../shops';

interface ShopSelectorChipProps {
  value: string | undefined;
  onChange: (shopId: string | undefined) => void;
  disabled?: boolean;
}

export const ALPHABETICAL_SORT_VALUE = '__alphabetical__';

export const ShopSelectorChip: React.FC<ShopSelectorChipProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const { data: shops, isLoading } = useShopsQuery();
  const [open, setOpen] = React.useState(false);

  // Find default shop if no value selected
  const effectiveValue = React.useMemo(() => {
    if (value) return value;
    const defaultShop = shops?.find((s) => s.isDefault);
    return defaultShop?.id ?? ALPHABETICAL_SORT_VALUE;
  }, [value, shops]);

  const selectedShop = React.useMemo(() => {
    if (effectiveValue === ALPHABETICAL_SORT_VALUE) return null;
    return shops?.find((s) => s.id === effectiveValue) ?? null;
  }, [effectiveValue, shops]);

  const handleSelect = React.useCallback(
    (newValue: string) => {
      onChange(newValue);
      setOpen(false);
    },
    [onChange],
  );

  if (isLoading || !shops || shops.length === 0) {
    return null;
  }

  const isAlphabetical = effectiveValue === ALPHABETICAL_SORT_VALUE;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          className="h-8 gap-1 px-0 font-normal text-foreground hover:bg-transparent cursor-pointer"
        >
          {isAlphabetical ? (
            <ArrowDownAZ className="h-4 w-4" />
          ) : (
            <Store className="h-4 w-4" />
          )}
          <span className="max-w-[100px] truncate">
            {isAlphabetical ? 'A-Z' : selectedShop?.name}
          </span>
          <ChevronDown className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-1" align="end">
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => handleSelect(ALPHABETICAL_SORT_VALUE)}
            className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm hover:bg-accent cursor-pointer"
          >
            <ArrowDownAZ className="h-4 w-4" />
            <span className="flex-1 text-left">A-Z</span>
            {isAlphabetical ? <Check className="h-4 w-4" /> : null}
          </button>
          <div className="h-px bg-border my-1" />
          {shops.map((shop) => (
            <button
              key={shop.id}
              type="button"
              onClick={() => handleSelect(shop.id)}
              className="flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm hover:bg-accent cursor-pointer"
            >
              <Store className="h-4 w-4" />
              <span className="flex-1 text-left truncate">
                {shop.name}
                {shop.isDefault ? ' ★' : ''}
              </span>
              {effectiveValue === shop.id ? <Check className="h-4 w-4" /> : null}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
};

