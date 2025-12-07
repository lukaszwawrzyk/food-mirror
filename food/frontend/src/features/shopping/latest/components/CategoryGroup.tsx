import React from 'react';

import { VStack } from '../../../../shared/components/layout';
import type { ShoppingCategoryGroupVM, ShoppingItemVM } from '../../shared';

interface CategoryGroupProps {
  group: ShoppingCategoryGroupVM;
  fallbackLabel: string;
  renderItem: (item: ShoppingItemVM, index: number) => React.ReactNode;
}

export const CategoryGroup: React.FC<CategoryGroupProps> = ({ group, fallbackLabel, renderItem }) => {
  const title = group.name && group.name.trim().length > 0 ? group.name : fallbackLabel;

  return (
    <section aria-labelledby={`shopping-category-${group.id}`}>
      <div
        className="sticky top-0 z-10 bg-background py-2"
        id={`shopping-category-${group.id}`}
      >
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h2>
      </div>
      <VStack gap={2} className="mt-2" asChild>
        <ul>
          {group.items.map((item, index) => (
            <li key={item.serializedId}>{renderItem(item, index)}</li>
          ))}
        </ul>
      </VStack>
    </section>
  );
};
