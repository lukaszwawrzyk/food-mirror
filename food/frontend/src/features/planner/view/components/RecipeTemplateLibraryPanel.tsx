import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

import type { MealSlot, EatingPlanRecipeTemplateViewOutput, RecipeTemplateListItemViewOutput } from '../../../../api/gen/types.gen';
import { RecipeTemplateList, type RecipeTemplateListLabels } from '../../../recipes/templates/shared/components/RecipeTemplateList';
import { PlannerTemplateRenderer } from '../../../recipes/templates/shared/components/PlannerTemplateRenderer';
import { useRecipeTemplateIngredientOptions } from '../../../recipes/templates/shared/hooks/useRecipeTemplateIngredientOptions';
import type { RecipeTemplateQuery } from '../../../recipes/templates/shared/types';
import { useEatingPlanTemplatesListData } from '../../recipe/hooks/useEatingPlanTemplatesListData';
import { usePlannerDndContext } from '../dnd/plannerDnd.context';
import { AdHocTile } from './AdHocTile';
import { useTranslation } from '../../../../core/i18n';
import { VStack } from '../../../../shared/components/layout';

interface TemplateDraggableCardProps {
  template: EatingPlanRecipeTemplateViewOutput;
  miniSelectorLabel: string;
  autoPlaceLabel: string;
  previewLabel: string;
  onMiniSelector?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onAutoPlace?: (
    template: EatingPlanRecipeTemplateViewOutput,
    options?: { shift?: boolean },
  ) => void;
  onPreview?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  enableDrag: boolean;
  isMiniSelectorActive: boolean;
  isAutoPlacePending: boolean;
}

const TemplateDraggableCard: React.FC<TemplateDraggableCardProps> = ({
  template,
  miniSelectorLabel,
  autoPlaceLabel,
  previewLabel,
  onMiniSelector,
  onAutoPlace,
  onPreview,
  enableDrag,
  isMiniSelectorActive,
  isAutoPlacePending,
}) => {
  const { isEnabled, isProcessing } = usePlannerDndContext();
  const allowedSlotIds =
    'allowedSlotIds' in template ? ((template as unknown as { allowedSlotIds?: string[] | null }).allowedSlotIds ?? undefined) : undefined;

  const isDraggable = enableDrag && isEnabled && !isProcessing;

  const draggable = useDraggable({
    id: `template-${template.templateId}`,
    disabled: !isDraggable,
    data: {
      type: 'template' as const,
      templateId: template.templateId,
      templateName: template.name,
      allowedSlotIds,
    },
  });

  const style = React.useMemo(() => {
    if (!draggable.transform) {
      return undefined;
    }
    return {
      transform: CSS.Translate.toString(draggable.transform),
    } satisfies React.CSSProperties;
  }, [draggable.transform]);

  const draggableClass = isDraggable ? 'cursor-grab active:cursor-grabbing' : undefined;

  // Apply z-index to wrapper to ensure it's on top, avoiding stacking context issues with transform
  const wrapperStyle = React.useMemo(() => {
    if (draggable.isDragging) {
      return { zIndex: 9999 } satisfies React.CSSProperties;
    }
    return undefined;
  }, [draggable.isDragging]);
  return (
    <div style={wrapperStyle} className="relative">
      <div
        ref={draggable.setNodeRef}
        style={style}
        className={draggableClass}
        {...(isDraggable ? draggable.listeners : {})}
        {...(isDraggable ? draggable.attributes : {})}
      >
        <PlannerTemplateRenderer
          template={template}
          miniSelectorLabel={miniSelectorLabel}
          autoPlaceLabel={autoPlaceLabel}
          previewLabel={previewLabel}
          onOpenMiniSelector={onMiniSelector}
          onQuickAutoPlace={onAutoPlace}
          onPreview={onPreview}
          isMiniSelectorActive={isMiniSelectorActive}
          isAutoPlacePending={isAutoPlacePending}
        />
      </div>
    </div>
  );
};

interface RecipeTemplateLibraryPanelProps {
  title: string;
  description: string;
  miniSelectorLabel: string;
  autoPlaceLabel: string;
  previewLabel: string;
  mealSlots: MealSlot[];
  listLabels: RecipeTemplateListLabels;
  onMiniSelector?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onAutoPlace?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onPreview?: (template: EatingPlanRecipeTemplateViewOutput) => void;
  onAdHocMiniSelector?: () => void;
  onAdHocAutoPlace?: () => void;
  enableDrag?: boolean;
  activeMiniSelectorTemplateId?: string | null;
  autoPlacingTemplateId?: string | null;
  isAdHocMiniSelectorActive?: boolean;
  isAdHocAutoPlacePending?: boolean;
}

export const RecipeTemplateLibraryPanel: React.FC<RecipeTemplateLibraryPanelProps> = ({
  title,
  description,
  miniSelectorLabel,
  autoPlaceLabel,
  previewLabel,
  mealSlots,
  listLabels,
  onMiniSelector,
  onAutoPlace,
  onPreview,
  onAdHocMiniSelector,
  onAdHocAutoPlace,
  enableDrag = true,
  activeMiniSelectorTemplateId = null,
  autoPlacingTemplateId = null,
  isAdHocMiniSelectorActive = false,
  isAdHocAutoPlacePending = false,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = React.useState<RecipeTemplateQuery>({
    text: null,
    slotIds: [],
    ingredientIds: [],
    sort: 'lastEaten',
  });

  const templatesQuery = useEatingPlanTemplatesListData({ query });
  const ingredientOptionsQuery = useRecipeTemplateIngredientOptions();

  const handleQueryChange = React.useCallback(
    (nextQuery: RecipeTemplateQuery) => {
      setQuery(nextQuery);
    },
    [],
  );

  const renderItem = React.useCallback(
    (item: RecipeTemplateListItemViewOutput, _index: number) => (
      <TemplateDraggableCard
        template={item as EatingPlanRecipeTemplateViewOutput}
        miniSelectorLabel={miniSelectorLabel}
        autoPlaceLabel={autoPlaceLabel}
        previewLabel={previewLabel}
        onMiniSelector={onMiniSelector}
        onAutoPlace={onAutoPlace}
        onPreview={onPreview}
        enableDrag={enableDrag}
        isMiniSelectorActive={activeMiniSelectorTemplateId === item.templateId}
        isAutoPlacePending={autoPlacingTemplateId === item.templateId}
      />
    ),
    [
      activeMiniSelectorTemplateId,
      autoPlaceLabel,
      previewLabel,
      autoPlacingTemplateId,
      enableDrag,
      miniSelectorLabel,
      onAutoPlace,
      onMiniSelector,
      onPreview,
    ],
  );

  const ingredientOptions = ingredientOptionsQuery.data ?? [];
  const shouldRenderList = !templatesQuery.isPending || templatesQuery.items.length > 0;

  return (
    <aside className="xl:w-80">
      <VStack gap={2}>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </VStack>

      {shouldRenderList ? (
        <div className="mt-4">
          <VStack gap={2}>
            <AdHocTile
              label={t('recipes.planner.library.adHoc.tileLabel')}
              miniSelectorLabel={miniSelectorLabel}
              autoPlaceLabel={autoPlaceLabel}
              onMiniSelector={onAdHocMiniSelector}
              onAutoPlace={onAdHocAutoPlace}
              isMiniSelectorActive={isAdHocMiniSelectorActive}
              isAutoPlacePending={isAdHocAutoPlacePending}
              enableDrag={enableDrag}
            />
            <RecipeTemplateList
              items={templatesQuery.items}
              query={query}
              onQueryChange={handleQueryChange}
              renderItem={renderItem}
              hasNextPage={templatesQuery.hasNextPage}
              isFetchingNextPage={templatesQuery.isFetchingNextPage}
              onLoadMore={() => {
                void templatesQuery.fetchNextPage();
              }}
              loadingKey="recipes.templates.list.loader.loading"
              loadMoreKey="recipes.templates.list.loader.loadMore"
              labels={listLabels}
              mealSlots={mealSlots}
              ingredientOptions={ingredientOptions}
              isLoading={templatesQuery.isPending}
              compact={true}
            />
          </VStack>
        </div>
      ) : null}
    </aside>
  );
};
