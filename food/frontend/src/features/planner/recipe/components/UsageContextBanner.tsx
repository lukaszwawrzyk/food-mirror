import React from 'react';
import { InfoIcon } from 'lucide-react';

import { Alert, AlertTitle, AlertDescription } from '../../../../shared/components/ui/alert';

export interface RecipeUsageContext {
  mealCount: number;
  participantCount: number;
  dateRangeStart: string;
  dateRangeEnd: string;
}

interface UsageContextBannerProps {
  usageContext: RecipeUsageContext;
}

export const UsageContextBanner: React.FC<UsageContextBannerProps> = ({ usageContext }) => {
  return (
    <Alert variant="info" role="status" aria-live="polite">
      <InfoIcon className="h-4 w-4" />
      <AlertTitle>Recipe Usage</AlertTitle>
      <AlertDescription>
        This recipe is currently used in{' '}
        <span className="font-semibold">{usageContext.mealCount} meal(s)</span>{' '}
        with{' '}
        <span className="font-semibold">
          {usageContext.participantCount} participant(s)
        </span>{' '}
        this week. Changes will affect all instances.
      </AlertDescription>
    </Alert>
  );
};
