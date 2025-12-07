import React from 'react';

import { Card } from '../../../../shared/components/ui/card';
import { Skeleton } from '../../../../shared/components/ui/skeleton';
import { VStack, HStack } from '../../../../shared/components/layout';
import { Grid } from '../../../../shared/components/layout/Grid';

const PlannerGridSkeleton: React.FC = () => {
  return (
    <VStack>
      {/* Desktop grid skeleton */}
      <div className="hidden overflow-x-auto md:block">
        <Card padding="none" className="min-w-[720px]">
          {/* Header row */}
          <Grid className="bg-muted/60" style={{ gridTemplateColumns: 'minmax(140px,160px) repeat(3, minmax(0, 1fr))' }}>
            <div className="p-4">
              <Skeleton className="h-4 w-16" />
            </div>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="border-l border-border p-4">
                <Skeleton className="h-4 w-20 mb-1" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </Grid>
          {/* Day rows */}
          {Array.from({ length: 7 }).map((_, dayIndex) => (
            <Grid key={dayIndex} className="border-t border-border bg-background" style={{ gridTemplateColumns: 'minmax(140px,160px) repeat(3, minmax(0, 1fr))' }}>
              <div className="p-4">
                <Skeleton className="h-4 w-12" />
              </div>
              {Array.from({ length: 3 }).map((_, slotIndex) => (
                <div key={slotIndex} className="border-l border-border p-4">
                  <VStack gap={2}>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-3/4" />
                  </VStack>
                </div>
              ))}
            </Grid>
          ))}
        </Card>
      </div>

      {/* Mobile cards skeleton */}
      <VStack className="md:hidden">
        {Array.from({ length: 7 }).map((_, dayIndex) => (
          <Card asChild key={dayIndex} padding="none">
            <section>
            <header className="border-b border-border p-4">
              <Skeleton className="h-5 w-24" />
            </header>
            <VStack className="divide-y divide-border">
              {Array.from({ length: 3 }).map((_, slotIndex) => (
                <VStack key={slotIndex} className="p-4">
                  <HStack justify="between" align="baseline">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-3 w-12" />
                  </HStack>
                  <VStack gap={2}>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-2/3" />
                  </VStack>
                </VStack>
              ))}
            </VStack>
            </section>
          </Card>
        ))}
      </VStack>
    </VStack>
  );
};

const RecipeLibrarySkeleton: React.FC = () => {
  return (
    <aside className="xl:w-80">
      <VStack gap={2}>
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </VStack>

      <VStack className="mt-4">
        {/* AdHoc tile skeleton */}
        <Card padding="compact">
          <HStack justify="between">
            <VStack className="flex-1" gap={2}>
              <Skeleton className="h-4 w-20" />
            </VStack>
            <HStack>
              <Skeleton className="h-8 w-8 rounded" />
              <Skeleton className="h-8 w-8 rounded" />
            </HStack>
          </HStack>
        </Card>

        {/* Search and filters skeleton */}
        <Card padding="comfortable">
          <VStack>
            <HStack>
              <div className="flex-1">
                <Skeleton className="h-10 w-full rounded" />
              </div>
              <Skeleton className="h-10 w-10 rounded" />
            </HStack>
          </VStack>
        </Card>

        {/* Template list skeleton */}
        <VStack>
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index} padding="compact">
              <HStack justify="between">
                <VStack className="flex-1" gap={2}>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </VStack>
                <HStack>
                  <Skeleton className="h-8 w-8 rounded" />
                  <Skeleton className="h-8 w-8 rounded" />
                </HStack>
              </HStack>
            </Card>
          ))}
        </VStack>
      </VStack>
    </aside>
  );
};

export const PlannerSkeleton: React.FC = () => {
  return (
    <VStack gap={6} className="xl:flex-row" data-note="responsive pattern preserved">
      <div className="flex-1 xl:max-w-400">
        <PlannerGridSkeleton />
      </div>
      <RecipeLibrarySkeleton />
    </VStack>
  );
};
