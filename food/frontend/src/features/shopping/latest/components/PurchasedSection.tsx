import React from 'react';
import { ChevronDownIcon } from 'lucide-react';

import { Badge } from '../../../../shared/components/ui/badge';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../../../shared/components/ui/collapsible';
import { HStack, VStack } from '../../../../shared/components/layout';
import { cn } from '../../../../shared/utils/cn.utils';
import { useTranslation } from '../../../../core/i18n';
import type { ShoppingItemVM } from '../../shared';

interface PurchasedSectionProps {
  items: ShoppingItemVM[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  renderItem: (item: ShoppingItemVM, index: number) => React.ReactNode;
}

export const PurchasedSection: React.FC<PurchasedSectionProps> = ({
  items,
  open,
  onOpenChange,
  renderItem,
}) => {
  const { t } = useTranslation();

  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="shopping-purchased">
      <Collapsible open={open} onOpenChange={onOpenChange}>
        <CollapsibleTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-left text-sm font-medium text-muted-foreground transition hover:bg-muted"
            aria-expanded={open}
          >
            <HStack align="center" gap={2}>
              <ChevronDownIcon
                className={cn('h-4 w-4 transition-transform', open ? 'rotate-180' : 'rotate-0')}
                aria-hidden="true"
              />
              <span id="shopping-purchased">
                {t('shopping.latest.purchased.title')}
              </span>
              <Badge variant="secondary">{items.length}</Badge>
            </HStack>
            <span className="text-xs text-muted-foreground">
              {open
                ? t('shopping.latest.purchased.hideLabel')
                : t('shopping.latest.purchased.showLabel')}
            </span>
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <VStack gap={2} asChild>
            <ul>
              {items.map((item, index) => (
                <li key={item.serializedId}>{renderItem(item, index)}</li>
              ))}
            </ul>
          </VStack>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
};
