import type {
  EatingPlanView,
  GroupedMealViewOutput,
  MealSlot,
  ParticipantViewOutput,
  UserView,
} from '../../../../api/gen/types.gen';
import type {
  PlannerDayVM,
  PlannerMealVM,
  PlannerParticipantVM,
  PlannerSlotVM,
  PlannerViewModel,
  SlotProgressVM,
} from '../types';
import { formatIsoDate, parseIsoDate } from '../../../../shared/utils/date.utils';

const parsePortion = (value: string): string => {
  const parsed = Number.parseFloat(value);
  if (Number.isFinite(parsed)) {
    return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(parsed);
  }
  return value;
};

const buildUserMap = (users: UserView[]): Map<string, string> => {
  return new Map(users.map((user) => [user.id, user.name]));
};

const byTimeOfDay = (a: { timeOfDay: string }, b: { timeOfDay: string }) =>
  a.timeOfDay.localeCompare(b.timeOfDay);

const createSlotDefinitions = (plan: EatingPlanView, mealSlots: MealSlot[]): PlannerSlotVM[] => {
  if (mealSlots.length > 0) {
    return mealSlots
      .slice()
      .sort(byTimeOfDay)
      .map<PlannerSlotVM>((slot) => ({
        slotId: slot.id,
        slotName: slot.name,
        timeOfDay: slot.timeOfDay,
        meals: [],
      }));
  }

  const accumulator = new Map<string, PlannerSlotVM>();
  for (const day of plan.days) {
    for (const slot of day.slots) {
      if (!accumulator.has(slot.slotId)) {
        accumulator.set(slot.slotId, {
          slotId: slot.slotId,
          slotName: slot.slotName,
          timeOfDay: slot.timeOfDay,
          meals: [],
        });
      }
    }
  }
  return Array.from(accumulator.values()).sort(byTimeOfDay);
};

const mapParticipant = (
  participant: ParticipantViewOutput,
  userMap: Map<string, string>,
  unknownLabel: string,
): PlannerParticipantVM => ({
  entryId: participant.entryId,
  userId: participant.userId,
  displayName: userMap.get(participant.userId) ?? unknownLabel,
  portionLabel: parsePortion(participant.portion),
});

const mapMeal = (
  meal: GroupedMealViewOutput,
  userMap: Map<string, string>,
  unknownLabel: string,
  date: string,
  slotId: string,
  index: number,
): PlannerMealVM => ({
  id: `${date}-${slotId}-${meal.recipe.id}-${index}`,
  recipeId: meal.recipe.id,
  recipeName: meal.recipe.name,
  participants: meal.participants.map((participant) =>
    mapParticipant(participant, userMap, unknownLabel),
  ),
  imageThumbnail: meal.recipe.imageThumbnail ?? null,
  imageFull: meal.recipe.imageFull ?? null,
  cookidooName: meal.cookidooName,
  overnightCook: meal.recipe.overnightCook,
});

export interface BuildPlannerViewModelParams {
  plan: EatingPlanView;
  mealSlots: MealSlot[];
  users: UserView[];
  unknownLabel: string;
  language: string;
}

const computeSlotProgress = (days: PlannerDayVM[], slots: PlannerSlotVM[]): SlotProgressVM[] => {
  const totalDays = days.length;

  return slots.map((slot) => {
    const plannedDays = days.reduce((count, day) => {
      const daySlot = day.slots.find((item) => item.slotId === slot.slotId);
      if (daySlot && daySlot.meals.length > 0) {
        return count + 1;
      }
      return count;
    }, 0);

    return {
      slotId: slot.slotId,
      plannedDays,
      totalDays,
    } satisfies SlotProgressVM;
  });
};

export const buildPlannerViewModel = ({
  plan,
  mealSlots,
  users,
  unknownLabel,
  language,
}: BuildPlannerViewModelParams): PlannerViewModel => {
  const userMap = buildUserMap(users);
  const slotDefinitions = createSlotDefinitions(plan, mealSlots);

  const dayFormatter = new Intl.DateTimeFormat(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const fullDayFormatter = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const days = plan.days
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map<PlannerDayVM>((day) => {
      const dayDate = parseIsoDate(day.date) ?? new Date(day.date);
      const dateIso = formatIsoDate(dayDate);
      const slotMap = new Map(day.slots.map((slot) => [slot.slotId, slot]));
      const slots = slotDefinitions.map((definition) => {
        const current = slotMap.get(definition.slotId);
        const meals = current?.meals
          .slice()
          .sort((a, b) =>
            a.recipe.name.localeCompare(b.recipe.name) || a.recipe.id.localeCompare(b.recipe.id),
          )
          .map((meal, index) => mapMeal(meal, userMap, unknownLabel, dateIso, definition.slotId, index)) ?? [];

        return {
          slotId: definition.slotId,
          slotName: definition.slotName,
          timeOfDay: definition.timeOfDay,
          meals,
        } satisfies PlannerSlotVM;
      });

      return {
        dateIso,
        label: dayFormatter.format(dayDate),
        fullLabel: fullDayFormatter.format(dayDate),
        slots,
      } satisfies PlannerDayVM;
  });

  return {
    days,
    slots: slotDefinitions,
    slotProgress: computeSlotProgress(days, slotDefinitions),
  };
};
