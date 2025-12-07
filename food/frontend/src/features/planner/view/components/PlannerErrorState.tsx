import React from 'react';

import { Button } from '../../../../shared/components/ui/button';
import { StateCard } from '../../../../shared/components/cards';

interface PlannerErrorStateProps {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}

export const PlannerErrorState: React.FC<PlannerErrorStateProps> = ({
  title,
  description,
  retryLabel,
  onRetry,
}) => {
  return (
    <StateCard
      title={title}
      description={description}
      actions={<Button onClick={onRetry}>{retryLabel}</Button>}
    />
  );
};
