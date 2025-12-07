import type { CellCoord } from '../../../../api/gen/types.gen';

export type DragSourceType = 'template' | 'mealCard' | 'adHoc';

export interface TemplateDragData {
  type: 'template';
  templateId: string;
  templateName: string;
  allowedSlotIds?: string[] | null;
}

export interface MealCardDragData {
  type: 'mealCard';
  recipeId: string;
  recipeName: string;
  sourceCell: CellCoord;
  participantUserIds: string[];
}

export interface AdHocDragData {
  type: 'adHoc';
}

export type DragData = TemplateDragData | MealCardDragData | AdHocDragData;

export interface DropZoneMealInfo {
  recipeId: string;
  participantUserIds: string[];
}

export interface DropZoneData {
  cell: CellCoord;
  hasExistingMeal: boolean;
  existingRecipeId?: string | null;
  existingMeals?: DropZoneMealInfo[];
}

export interface DragModifiers {
  alt: boolean;
  ctrl: boolean;
  shift: boolean;
}

export interface PlannerDragState {
  activeId: string | null;
  data: DragData | null;
}
