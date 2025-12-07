import React from 'react';

import { Button } from '../../../../../shared/components/ui/button';
import { EmptyStateCard } from '../../../../../shared/components/cards';
import { VStack } from '../../../../../shared/components/layout';

interface TemplatesListEmptyStateProps {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export const TemplatesListEmptyState: React.FC<TemplatesListEmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <EmptyStateCard padding="spacious" align="center" justify="center">
      <VStack gap={4} align="center">
        <h2 className="text-xl font-semibold text-foreground text-center">{title}</h2>
        <p className="text-sm text-muted-foreground text-center">{description}</p>
        <Button type="button" onClick={onAction}>
          {actionLabel}
        </Button>
      </VStack>
    </EmptyStateCard>
  );
};
