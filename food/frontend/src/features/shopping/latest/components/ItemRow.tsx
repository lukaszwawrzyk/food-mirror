import React from 'react';
import type { CheckedState } from '@radix-ui/react-checkbox';

import { ListItemCard } from '../../../../shared/components/cards';
import { HStack } from '../../../../shared/components/layout';
import { Checkbox } from '../../../../shared/components/ui/checkbox';
import { cn } from '../../../../shared/utils/cn.utils';
import { useTranslation } from '../../../../core/i18n';
import { formatCalories } from '../../../nutrients/shared/utils/nutrientFormatters';
import type { ShoppingItemVM } from '../../shared';
import { calculateOriginalQuantityFromSources } from '../../shared/utils/viewModel';
import { useUnitTypes, formatGramsWithSuffix } from '../../../units';

type NavigationDirection = 'prev' | 'next';

interface ItemRowProps {
  item: ShoppingItemVM;
  tabIndex: number;
  disabled?: boolean;
  /** True when operation is queued for later sync (shows "Syncing..." label) */
  isSyncing?: boolean;
  variant?: 'active' | 'purchased';
  onFocus: () => void;
  onToggleBought: (nextValue: boolean) => void;
  onOpenDetail: () => void;
  onRequestNavigate?: (direction: NavigationDirection) => void;
}

export const ItemRow: React.FC<ItemRowProps> = ({
  item,
  tabIndex,
  disabled,
  isSyncing = false,
  variant = 'active',
  onFocus,
  onToggleBought,
  onOpenDetail,
  onRequestNavigate,
}) => {
  const { t } = useTranslation();
  const { data: unitTypes } = useUnitTypes();
  const product = item.product ?? item.raw.product ?? null;

  const originalQuantity = React.useMemo(() => {
    if (!item.isOverridden) {
      return null;
    }
    return calculateOriginalQuantityFromSources(item, unitTypes ?? []);
  }, [item, unitTypes]);

  const quantityDisplay = item.quantityLabel;
  const gramsDisplay = React.useMemo(() => {
    if (!item.quantityGrams || !item.quantityGrams.trim()) {
      return null;
    }
    const unitTypeId = item.raw.amount?.unit?.unitTypeId;
    if (!unitTypeId) {
      return null;
    }
    const gramsValue = Number(item.quantityGrams);
    if (!Number.isFinite(gramsValue) || gramsValue <= 0) {
      return null;
    }
    return formatGramsWithSuffix(gramsValue);
  }, [item.quantityGrams, item.raw.amount?.unit?.unitTypeId]);

  const caloriesDisplay = React.useMemo(() => {
    if (item.id.kind !== 'product' || !product) {
      return null;
    }
    const gramsValue = Number(item.quantityGrams);
    if (!Number.isFinite(gramsValue) || gramsValue <= 0) {
      return null;
    }
    const kcalPer100 = product.nutrients?.kcal;
    if (!Number.isFinite(kcalPer100) || kcalPer100 <= 0) {
      return null;
    }
    const totalKcal = Math.round((gramsValue / 100) * kcalPer100);
    if (!Number.isFinite(totalKcal) || totalKcal <= 0) {
      return null;
    }
    return t('shopping.latest.item.kcalHint', { kcal: formatCalories(totalKcal) });
  }, [item.id.kind, item.quantityGrams, product, t]);

  const hintLine = React.useMemo(() => {
    const hints = [
      gramsDisplay ? t('shopping.latest.item.gramsHint', { grams: gramsDisplay }) : null,
      caloriesDisplay,
    ].filter(Boolean);
    if (hints.length === 0) {
      return null;
    }
    return hints.join(' • ');
  }, [caloriesDisplay, gramsDisplay, t]);

  const handleCheckboxChange = (checked: CheckedState) => {
    if (disabled) {
      return;
    }

    const next = checked === true;
    onToggleBought(next);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      onRequestNavigate?.('next');
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      onRequestNavigate?.('prev');
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      onOpenDetail();
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      onToggleBought(!item.isBought);
    }
  };

  return (
    <ListItemCard
      interactive
      role="group"
      tabIndex={tabIndex}
      onFocus={onFocus}
      onKeyDown={handleKeyDown}
      onClick={() => onOpenDetail()}
      aria-label={item.name}
      className={cn(
        'flex items-center gap-3 cursor-pointer',
        variant === 'purchased' && 'bg-muted/40 text-muted-foreground',
      )}
    >
      <HStack gap={4} className="w-full items-center">
        <Checkbox
          checked={item.isBought}
          onCheckedChange={handleCheckboxChange}
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
          aria-label={
            item.isBought
              ? t('shopping.latest.item.markAsUnbought', { name: item.name })
              : t('shopping.latest.item.markAsBought', { name: item.name })
          }
        />

        <HStack className="flex-1 min-w-0 items-center justify-between">
          <HStack className="items-center min-w-0">
            <span
              className={cn(
                'truncate font-medium cursor-pointer',
                variant === 'purchased' && 'line-through text-muted-foreground',
              )}
            >
              {item.name}
            </span>
          </HStack>
          <div className="flex flex-col items-end justify-center gap-0.5 shrink-0 text-right">
            <HStack className="items-center shrink-0">
              {item.isOverridden && originalQuantity && (
                <span className="text-sm text-muted-foreground line-through shrink-0 cursor-pointer">
                  {originalQuantity}
                </span>
              )}
              {quantityDisplay && (
                <span
                  className={cn(
                    'text-sm font-medium shrink-0 cursor-pointer text-primary',
                  )}
                >
                  {quantityDisplay}
                </span>
              )}
              {isSyncing && (
                <span className="ml-3 text-xs font-medium text-muted-foreground">
                  {t('shopping.latest.offline.syncingLabel')}
                </span>
              )}
            </HStack>
            {hintLine ? (
              <span className="text-xs text-muted-foreground leading-tight">
                {hintLine}
              </span>
            ) : null}
          </div>
        </HStack>
      </HStack>
    </ListItemCard>
  );
};
