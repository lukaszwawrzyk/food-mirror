import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Plus, Replace, Copy, Shuffle, Move } from 'lucide-react';

import type { UserView } from '../../../../api/gen/types.gen';
import type { PlannerSlotVM } from '../types';
import { GroupedMealCard } from './GroupedMealCard';
import { cn } from '../../../../shared/utils/cn.utils';
import { usePlannerDndContext } from '../dnd/plannerDnd.context';
import { useTranslation } from '../../../../core/i18n';
import { VStack, HStack } from '../../../../shared/components/layout';

interface SlotSectionProps {
  slot: PlannerSlotVM;
  date: string;
  users: UserView[];
  portionBadgeLabel: (portion: string) => string;
  variant?: 'desktop' | 'mobile';
  className?: string;
  isDragEnabled?: boolean;
  hoveredMealId?: string | null;
  hoveredRecipeId?: string | null;
  onMealHover?: (mealId: string) => void;
  onMealLeave?: () => void;
}

interface DropIntentWithIcon {
  text: string;
  icon: React.ReactNode;
}

const SlotSectionComponent: React.FC<SlotSectionProps> = ({
  slot,
  date,
  users,
  portionBadgeLabel,
  variant = 'desktop',
  className,
  isDragEnabled = true,
  hoveredMealId = null,
  hoveredRecipeId = null,
  onMealHover,
  onMealLeave,
}) => {
  const isDesktop = variant === 'desktop';
  const { t } = useTranslation();
  const dndContext = usePlannerDndContext();
  const droppableEnabled = isDragEnabled && dndContext.isEnabled && !dndContext.isProcessing;
  const slotRef = React.useRef<HTMLDivElement>(null);
  const existingMeals = React.useMemo(
    () =>
      slot.meals.map((meal) => ({
        recipeId: meal.recipeId,
        participantUserIds: meal.participants.map((participant) => participant.userId),
      })),
    [slot.meals],
  );

  // Calculate template allowed status BEFORE useDroppable
  const templateDragData = dndContext.dragState.data?.type === 'template' ? dndContext.dragState.data : null;
  const isTemplateAllowed = templateDragData
    ? !templateDragData.allowedSlotIds || templateDragData.allowedSlotIds.length === 0
      ? true
      : templateDragData.allowedSlotIds.includes(slot.slotId)
    : true; // If not dragging a template, allow (e.g., for meal cards)

  const droppable = useDroppable({
    id: `planner-cell-${date}-${slot.slotId}`,
    disabled: !droppableEnabled || (!!templateDragData && !isTemplateAllowed),
    data: {
      cell: { date, slotId: slot.slotId },
      hasExistingMeal: slot.meals.length > 0,
      existingRecipeId: slot.meals[0]?.recipeId ?? null,
      existingMeals,
    },
  });

  const isActive = droppable.isOver && droppableEnabled;
  const isSoftHighlight = droppableEnabled && isTemplateAllowed && !isActive && !!templateDragData;
  const isStrongHighlight = isActive;

  // Track drop hint position with RAF for smooth updates
  const [dropHintPosition, setDropHintPosition] = React.useState<{ left: number; top: number } | null>(null);

  React.useEffect(() => {
    if (!isActive || !slotRef.current) {
      setDropHintPosition(null);
      return;
    }

    let rafId: number;
    const updatePosition = () => {
      if (slotRef.current) {
        const rect = slotRef.current.getBoundingClientRect();
        setDropHintPosition({
          left: rect.left + 6,
          top: rect.bottom + 6,
        });
      }
      rafId = requestAnimationFrame(updatePosition);
    };

    updatePosition();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isActive]);

  const dropIntent = (() => {
    if (!isActive || !dndContext.dragState.data) {
      return null;
    }

    const active = dndContext.dragState.data;

    // Don't show intent if hovering over the same source cell when dragging a meal
    // (can't move or copy to the same cell)
    if (active.type === 'mealCard') {
      const isSameCell = active.sourceCell.date === date && active.sourceCell.slotId === slot.slotId;
      if (isSameCell) {
        return null;
      }
    }

    if (active.type === 'template') {
      if (dndContext.modifiers.alt) {
        return {
          text: t('recipes.planner.dnd.intent.copyLinked'),
          icon: <Copy size={14} />,
        };
      }

      if (dndContext.modifiers.ctrl) {
        return {
          text: t('recipes.planner.dnd.intent.copyIndependent'),
          icon: <Copy size={14} />,
        };
      }

      const isReplace = slot.meals.length > 0;
      return {
        text: isReplace ? t('recipes.planner.dnd.intent.replace') : t('recipes.planner.dnd.intent.add'),
        icon: isReplace ? <Replace size={14} /> : <Plus size={14} />,
      };
    }

    if (active.type === 'adHoc') {
      // For ad-hoc meals, always show 'add' intent since they're being created
      return {
        text: t('recipes.planner.dnd.intent.add'),
        icon: <Plus size={14} />,
      };
    }

    if (dndContext.modifiers.alt) {
      return {
        text: t('recipes.planner.dnd.intent.copyLinked'),
        icon: <Copy size={14} />,
      };
    }

    if (dndContext.modifiers.ctrl) {
      return {
        text: t('recipes.planner.dnd.intent.copyIndependent'),
        icon: <Copy size={14} />,
      };
    }

    if (slot.meals.length > 0) {
      return {
        text: t('recipes.planner.dnd.intent.swap'),
        icon: <Shuffle size={14} />,
      };
    }

    return {
      text: t('recipes.planner.dnd.intent.move'),
      icon: <Move size={14} />,
    };
  })() as DropIntentWithIcon | null;

  const highlightClass = isStrongHighlight
    ? isDesktop
      ? 'bg-primary/30'
      : 'bg-primary/40'
    : isSoftHighlight
      ? isDesktop
        ? 'bg-primary/12'
        : 'bg-primary/15'
      : undefined;

  return (
    <>
      <div
        role={isDesktop ? 'gridcell' : undefined}
        ref={(node) => {
          droppable.setNodeRef(node);
          if (slotRef.current !== node) {
            slotRef.current = node;
          }
        }}
        data-droppable-id={`planner-cell-${date}-${slot.slotId}`}
        className={cn('relative', isDesktop ? 'border-l border-border p-2' : 'p-2', highlightClass, className)}
      >
        {slot.meals.length === 0 ? (
          isDesktop ? (
            <div className="h-full min-h-[80px] rounded-lg bg-transparent" />
          ) : (
            <div className="py-2 text-center text-xs text-muted-foreground/60">
              {t('recipes.planner.grid.emptyCell')}
            </div>
          )
        ) : (
          <VStack gap={2}>
            {slot.meals.map((meal) => (
              <GroupedMealCard
                key={meal.id}
                meal={meal}
                date={date}
                slotId={slot.slotId}
                users={users}
                portionBadgeLabel={portionBadgeLabel}
                isDragEnabled={isDragEnabled}
                hoveredMealId={hoveredMealId}
                hoveredRecipeId={hoveredRecipeId}
                onMealHover={onMealHover}
                onMealLeave={onMealLeave}
              />
            ))}
          </VStack>
        )}
      </div>
      {dropIntent && dropHintPosition && (
        <div
          style={{
            position: 'fixed',
            left: dropHintPosition.left,
            top: dropHintPosition.top,
            zIndex: 10000,
          }}
          className="pointer-events-none"
        >
          <HStack className="rounded bg-primary px-2 py-1 shadow-lg">
            <span className="text-primary-foreground">{dropIntent.icon}</span>
            <span className="text-xs font-semibold leading-none text-primary-foreground whitespace-nowrap">{dropIntent.text}</span>
          </HStack>
        </div>
      )}
    </>
  );
};

export const SlotSection = React.memo(SlotSectionComponent);
