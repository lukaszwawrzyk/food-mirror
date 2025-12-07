import React from 'react';

import { HStack, VStack } from '../../../../shared/components/layout';
import { Badge } from '../../../../shared/components/ui/badge';

interface ItemHeaderProps {
  title: string;
  badgeLabel: string;
  badgeVariant?: 'default' | 'secondary';
  children?: React.ReactNode;
}

export const ItemHeader: React.FC<ItemHeaderProps> = ({
  title,
  badgeLabel,
  badgeVariant = 'secondary',
  children,
}) => {
  return (
    <VStack gap={2} className="w-full">
      <HStack gap={4} className="items-center justify-between">
        <span className="text-lg font-semibold leading-tight">{title}</span>
        <Badge variant={badgeVariant}>{badgeLabel}</Badge>
      </HStack>
      {children ? <div className="w-full">{children}</div> : null}
    </VStack>
  );
};
