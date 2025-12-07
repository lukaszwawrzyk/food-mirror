import React from 'react';

import { VStack } from '../../../../shared/components/layout';
import type { ShoppingCategoryGroupVM, ShoppingItemVM } from '../../shared';
import { CategoryGroup } from './CategoryGroup';

interface CategoryGroupsProps {
  groups: ShoppingCategoryGroupVM[];
  fallbackLabel: string;
  renderItem: (item: ShoppingItemVM, index: number, group: ShoppingCategoryGroupVM) => React.ReactNode;
}

export const CategoryGroups: React.FC<CategoryGroupsProps> = ({ groups, fallbackLabel, renderItem }) => {
  if (groups.length === 0) {
    return null;
  }

  return (
    <VStack>
      {groups.map((group) => (
        <CategoryGroup
          key={group.id}
          group={group}
          fallbackLabel={fallbackLabel}
          renderItem={(item, index) => renderItem(item, index, group)}
        />
      ))}
    </VStack>
  );
};
