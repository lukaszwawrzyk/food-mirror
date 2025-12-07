import React from 'react';

import { Card } from '../../../../../shared/components/ui/card';
import { Skeleton } from '../../../../../shared/components/ui/skeleton';
import { VStack } from '../../../../../shared/components/layout';

const SKELETON_COUNT = 6;

export const TemplatesListSkeleton: React.FC = () => {
  return (
    <VStack className="pt-4" aria-hidden="true">
      {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
        <Card key={index} padding="comfortable">
          <VStack>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-40" />
          </VStack>
        </Card>
      ))}
    </VStack>
  );
};
