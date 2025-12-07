import React from 'react';

import { StateCard } from '../../../../shared/components/cards';

interface PlannerEmptyStateProps {
  title: string;
  description: string;
}

export const PlannerEmptyState: React.FC<PlannerEmptyStateProps> = ({ title, description }) => {
  return <StateCard title={title} description={description} />;
};
