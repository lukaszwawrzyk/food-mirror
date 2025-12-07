import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

import { CookidooBadge } from '../../../../shared/components/CookidooBadge';
import { OvernightBadge } from '../../../../shared/components/OvernightBadge';
import { HStack, VStack } from '../../../../shared/components/layout';
import { Card } from '../../../../shared/components/ui/card';
import { cn } from '../../../../shared/utils/cn.utils';
import type { UserView } from '../../../../api/gen/types.gen';
import type { PlannerMealVM } from '../types';
import { ParticipantAvatars } from './ParticipantAvatars';
import { MealCardActionsMenu } from './MealCardActionsMenu';
import { useParticipantAvatars } from '../hooks/useParticipantAvatars';
import { usePlannerDndContext } from '../dnd/plannerDnd.context';
import { useTranslation } from '../../../../core/i18n';

interface GroupedMealCardProps {
  meal: PlannerMealVM;
  date: string;
  slotId: string;
  users: UserView[];
  portionBadgeLabel: (portion: string) => string;
  isDragEnabled?: boolean;
  hoveredMealId?: string | null;
  hoveredRecipeId?: string | null;
  onMealHover?: (mealId: string) => void;
  onMealLeave?: () => void;
}

const GroupedMealCardComponent: React.FC<GroupedMealCardProps> = ({
  meal,
  date,
  slotId,
  users,
  portionBadgeLabel,
  isDragEnabled = true,
  hoveredMealId = null,
  hoveredRecipeId = null,
  onMealHover,
  onMealLeave,
}) => {
  const { t } = useTranslation();
  const participantsWithAvatars = useParticipantAvatars(meal.participants, users);
  const dndContext = usePlannerDndContext();
  const draggableEnabled = isDragEnabled && dndContext.isEnabled && !dndContext.isProcessing;
  const participantUserIds = React.useMemo(
    () => meal.participants.map((participant) => participant.userId),
    [meal.participants],
  );

  const draggable = useDraggable({
    id: `meal-${meal.id}`,
    disabled: !draggableEnabled,
    data: {
      type: 'mealCard' as const,
      recipeId: meal.recipeId,
      recipeName: meal.recipeName,
      sourceCell: { date, slotId },
      participantUserIds,
    },
  });

  const draggableAttributes = React.useMemo(() => {
    const { role, tabIndex, ...rest } = draggable.attributes;
    void role;
    void tabIndex;
    return rest;
  }, [draggable.attributes]);

  // Apply transform - element will move with cursor
  const cardStyle = React.useMemo(() => {
    if (!draggable.transform) {
      return undefined;
    }
    return {
      transform: CSS.Translate.toString(draggable.transform),
    } satisfies React.CSSProperties;
  }, [draggable.transform]);

  // Apply z-index to wrapper to ensure it's on top, avoiding stacking context issues with transform
  const wrapperStyle = React.useMemo(() => {
    if (draggable.isDragging) {
      return { zIndex: 9999 } satisfies React.CSSProperties;
    }
    return undefined;
  }, [draggable.isDragging]);

  // When copying (Ctrl/Alt), show original in place AND dragged version
  const isCopying = draggable.isDragging && (dndContext.modifiers.ctrl || dndContext.modifiers.alt);

  // Hover effects for highlighting related meals
  const isStrongHover = hoveredMealId === meal.id;
  const isSoftHover = hoveredRecipeId === meal.recipeId && hoveredMealId !== meal.id && hoveredMealId !== null;

  const handleMouseEnter = React.useCallback(() => {
    if (onMealHover) {
      onMealHover(meal.id);
    }
  }, [onMealHover, meal.id]);

  const handleMouseLeave = React.useCallback(() => {
    if (onMealLeave) {
      onMealLeave();
    }
  }, [onMealLeave]);

  const buildImageSrc = (image?: { base64?: string | null; mimeType?: string | null } | null) =>
    image?.base64 && image?.mimeType ? `data:${image.mimeType};base64,${image.base64}` : null;

  const thumbnailUrl =
    buildImageSrc(meal.imageThumbnail ?? null) ?? buildImageSrc(meal.imageFull ?? null);

  const cardContent = (
    <div className="relative flex gap-0 overflow-hidden min-h-10 items-stretch">
      {/* Column 1: Thumbnail - flush, fills height */}
      {thumbnailUrl ? (
        <div className="relative w-16 flex-shrink-0 overflow-hidden rounded-l-lg bg-muted self-stretch">
          <img
            src={thumbnailUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
      ) : null}
      {/* Column 2: Content - centered items like PlannerTemplateRenderer */}
      <div className="relative flex-1 flex items-center p-3 h-full min-w-0">
        <VStack gap={2} className="min-w-0 flex-1">
          <span className="text-sm font-semibold text-foreground">{meal.recipeName}</span>
          <HStack gap={2} align="center">
            <ParticipantAvatars
              participants={participantsWithAvatars}
              portionBadgeLabel={portionBadgeLabel}
            />
            {meal.overnightCook ? (
              <OvernightBadge label={t('recipes.templates.form.overnightCookLabel')} />
            ) : null}
            {meal.cookidooName ? (
              <CookidooBadge label={t('recipes.templates.badges.cookidoo')} />
            ) : null}
          </HStack>
        </VStack>
      </div>
      {/* Overflow Menu - pinned to top right like PlannerTemplateRenderer */}
      <div className="absolute right-2 top-2">
        <MealCardActionsMenu
          meal={meal}
          date={date}
          slotId={slotId}
        />
      </div>
    </div>
  );

  return (
    <div className="relative" style={wrapperStyle}>
      {/* Main draggable card - always present, gets transform */}
      <Card
        ref={draggable.setNodeRef}
        style={cardStyle}
        padding="none"
        className={cn(
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          'transition-colors',
          draggableEnabled ? 'cursor-grab active:cursor-grabbing' : undefined,
          isStrongHover
            ? 'bg-primary/20'
            : isSoftHover
              ? 'bg-primary/8'
              : 'bg-card',
        )}
        role="group"
        tabIndex={0}
        aria-label={meal.recipeName}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        {...(draggableEnabled ? draggable.listeners : {})}
        {...(draggableEnabled ? draggableAttributes : {})}
      >
        {cardContent}
      </Card>

      {/* Ghost card that stays in original position when copying */}
      {isCopying && (
        <Card
          padding="none"
          className="pointer-events-none absolute inset-0"
          style={{ zIndex: -1 }}
        >
          {cardContent}
        </Card>
      )}
    </div>
  );
};

export const GroupedMealCard = React.memo(GroupedMealCardComponent);
