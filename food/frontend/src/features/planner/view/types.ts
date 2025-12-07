import type { Avatar, ImageView } from '../../../api/gen/types.gen';

export interface PlannerParticipantVM {
  entryId: string;
  userId: string;
  displayName: string;
  portionLabel: string;
}

export interface PlannerParticipantWithAvatar extends PlannerParticipantVM {
  avatar?: Avatar | null;
}

export interface SlotProgressVM {
  slotId: string;
  plannedDays: number;
  totalDays: number;
}

export interface PlannerMealVM {
  id: string;
  recipeId: string;
  recipeName: string;
  participants: PlannerParticipantVM[];
  imageThumbnail?: ImageView | null;
  imageFull?: ImageView | null;
  cookidooName?: string | null;
  overnightCook?: boolean;
}

export interface PlannerSlotVM {
  slotId: string;
  slotName: string;
  timeOfDay: string;
  meals: PlannerMealVM[];
}

export interface PlannerDayVM {
  dateIso: string;
  label: string;
  fullLabel: string;
  slots: PlannerSlotVM[];
}

export interface PlannerViewModel {
  days: PlannerDayVM[];
  slots: PlannerSlotVM[];
  slotProgress: SlotProgressVM[];
}
