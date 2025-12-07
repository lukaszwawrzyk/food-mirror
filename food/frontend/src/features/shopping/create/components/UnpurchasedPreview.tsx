import React from 'react';

import { ListItemCard } from '../../../../shared/components/cards';
import { VStack } from '../../../../shared/components/layout';
import type { UnpurchasedItemIdVM, UnpurchasedItemVM } from '../shared';

interface UnpurchasedPreviewProps {
  items: UnpurchasedItemVM[];
  emptyLabel: string;
  unknownProductLabel: string;
}

const toKey = (id: UnpurchasedItemIdVM): string => {
  if (id.type === 'product') {
    return `product:${id.productId}`;
  }
  return `uncatalogued:${id.rawText}`;
};

export const UnpurchasedPreview: React.FC<UnpurchasedPreviewProps> = ({
  items,
  emptyLabel,
  unknownProductLabel,
}) => {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="rounded-lg border border-border bg-muted/10">
      <div className="max-h-50 overflow-y-auto overscroll-contain p-2">
        <VStack gap={2}>
          {items.map((item) => {
            const displayName = item.name.trim().length > 0 ? item.name : unknownProductLabel;
            return (
              <ListItemCard key={toKey(item.id)} className="px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium leading-tight text-foreground">{displayName}</span>
                  {item.grams ? (
                    <span className="shrink-0 text-xs text-muted-foreground">{item.grams}</span>
                  ) : null}
                </div>
              </ListItemCard>
            );
          })}
        </VStack>
      </div>
    </div>
  );
};
