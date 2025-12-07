import { listMealSlotsApiMealSlotsGet, listUsersApiUsersGet } from '../../../../api/gen/sdk.gen';
import type { MealSlot, UserView } from '../../../../api/gen/types.gen';

export const listMealSlots = async (): Promise<MealSlot[]> => {
  const result = await listMealSlotsApiMealSlotsGet({
    throwOnError: true,
  });

  return result.data;
};

export const listUsers = async (): Promise<UserView[]> => {
  const result = await listUsersApiUsersGet({
    throwOnError: true,
  });

  return result.data;
};
