import React from 'react';
import { AlertTriangleIcon } from 'lucide-react';

import { VStack } from '../../../../../shared/components/layout';
import { Button } from '../../../../../shared/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '../../../../../shared/components/ui/alert';

interface TemplatesListErrorStateProps {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}

export const TemplatesListErrorState: React.FC<TemplatesListErrorStateProps> = ({
  title,
  description,
  retryLabel,
  onRetry,
}) => {
  return (
    <Alert variant="destructive" className="p-6 text-left">
      <AlertTriangleIcon className="h-4 w-4" />
      <AlertTitle className="text-lg">{title}</AlertTitle>
      <AlertDescription>
        <VStack gap={2}>
          <p>{description}</p>
          <Button type="button" variant="outline" onClick={onRetry}>
            {retryLabel}
          </Button>
        </VStack>
      </AlertDescription>
    </Alert>
  );
};
