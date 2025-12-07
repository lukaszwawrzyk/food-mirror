import React from 'react';

import type { UserView } from '../../../../api/gen/types.gen';
import type { PlannerViewModel, SlotProgressVM } from '../types';
import { Card } from '../../../../shared/components/ui/card';
import { SlotProgressBar } from './SlotProgressBar';
import { SlotSection } from './SlotSection';
import { VStack, HStack } from '../../../../shared/components/layout';
import { Grid } from '../../../../shared/components/layout/Grid';

interface PlannerGridProps {
  model: PlannerViewModel;
  users: UserView[];
  timeColumnLabel: string;
  portionBadgeLabel: (portion: string) => string;
  slotProgress: SlotProgressVM[];
  formatSlotProgressLabel: (planned: number, total: number) => string;
  isDragEnabled: boolean;
}

export const PlannerGrid: React.FC<PlannerGridProps> = ({
  model,
  users,
  timeColumnLabel,
  portionBadgeLabel,
  slotProgress,
  formatSlotProgressLabel,
  isDragEnabled,
}) => {
  const [hoveredMealId, setHoveredMealId] = React.useState<string | null>(null);

  const columnTemplate = React.useMemo(
    () => `minmax(140px,160px) repeat(${model.slots.length}, minmax(0, 1fr))`,
    [model.slots.length],
  );

  const progressBySlot = React.useMemo(() => {
    return new Map(slotProgress.map((item) => [item.slotId, item]));
  }, [slotProgress]);

  // Build meal lookup map for O(1) hover performance
  const mealToRecipeMap = React.useMemo(() => {
    const map = new Map<string, string>();
    for (const day of model.days) {
      for (const slot of day.slots) {
        for (const meal of slot.meals) {
          map.set(meal.id, meal.recipeId);
        }
      }
    }
    return map;
  }, [model.days]);

  const hoveredRecipeId = React.useMemo(() => {
    if (!hoveredMealId) {
      return null;
    }
    return mealToRecipeMap.get(hoveredMealId) ?? null;
  }, [hoveredMealId, mealToRecipeMap]);

  const handleMealHover = React.useCallback((mealId: string) => {
    setHoveredMealId(mealId);
  }, []);

  const handleMealLeave = React.useCallback(() => {
    setHoveredMealId(null);
  }, []);

  return (
    <VStack>
      <div className="hidden overflow-x-auto md:block">
        <Card
          role="grid"
          aria-readonly="true"
          className="min-w-[720px] p-0"
        >
          <Grid role="row" gap={0} className="bg-muted/60" style={{ gridTemplateColumns: columnTemplate }}>
            <div
              role="columnheader"
              className="p-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {timeColumnLabel}
            </div>
            {model.slots.map((slotDefinition) => (
              <div
                key={slotDefinition.slotId}
                role="columnheader"
                className="border-l border-border p-4 text-sm font-medium text-foreground"
              >
                <div>{slotDefinition.slotName}</div>
                <div className="text-xs text-muted-foreground">{slotDefinition.timeOfDay}</div>
                {(() => {
                  const progress = progressBySlot.get(slotDefinition.slotId);
                  if (!progress) {
                    return null;
                  }
                  return (
                    <SlotProgressBar
                      plannedDays={progress.plannedDays}
                      totalDays={progress.totalDays}
                      labelFormat={formatSlotProgressLabel}
                    />
                  );
                })()}
              </div>
            ))}
          </Grid>
          {model.days.map((day) => (
            <Grid
              key={day.dateIso}
              role="row"
              gap={0}
              className="border-t border-border bg-background"
              style={{ gridTemplateColumns: columnTemplate }}
            >
              <div role="rowheader" className="p-4 text-sm font-medium text-foreground">
                {day.label}
              </div>
              {model.slots.map((slotDefinition) => {
                const slot = day.slots.find((item) => item.slotId === slotDefinition.slotId) ?? {
                  ...slotDefinition,
                  meals: [],
                };
                return (
                  <SlotSection
                    key={`${day.dateIso}-${slotDefinition.slotId}`}
                    slot={slot}
                    date={day.dateIso}
                    users={users}
                    portionBadgeLabel={portionBadgeLabel}
                    isDragEnabled={isDragEnabled}
                    hoveredMealId={hoveredMealId}
                    hoveredRecipeId={hoveredRecipeId}
                    onMealHover={handleMealHover}
                    onMealLeave={handleMealLeave}
                  />
                );
              })}
            </Grid>
          ))}
        </Card>
      </div>

      <VStack className="md:hidden">
        {model.days.map((day) => (
          <Card
            asChild
            key={day.dateIso}
            className="rounded-xl p-0 shadow-sm"
          >
            <section aria-label={day.fullLabel}>
            <header className="border-b border-border p-4">
              <div className="text-sm font-semibold text-foreground">{day.fullLabel}</div>
            </header>
            <VStack className="divide-y divide-border">
              {model.slots.map((slotDefinition) => {
                const slot = day.slots.find((item) => item.slotId === slotDefinition.slotId) ?? {
                  ...slotDefinition,
                  meals: [],
                };
                return (
                  <VStack key={`${day.dateIso}-${slotDefinition.slotId}`} className="p-4">
                    <HStack gap={4} align="baseline" justify="between">
                      <div className="text-sm font-semibold text-foreground">
                        {slotDefinition.slotName}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {slotDefinition.timeOfDay}
                      </span>
                    </HStack>
                    <SlotSection
                      slot={slot}
                      date={day.dateIso}
                      users={users}
                      portionBadgeLabel={portionBadgeLabel}
                      variant="mobile"
                      className="p-0"
                      isDragEnabled={isDragEnabled}
                      hoveredMealId={hoveredMealId}
                      hoveredRecipeId={hoveredRecipeId}
                      onMealHover={handleMealHover}
                      onMealLeave={handleMealLeave}
                    />
                  </VStack>
                );
              })}
            </VStack>
            </section>
          </Card>
        ))}
      </VStack>
    </VStack>
  );
};
