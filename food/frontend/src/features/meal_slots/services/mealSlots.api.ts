import {
  createMealSlotApiMealSlotsPost,
  deleteMealSlotApiMealSlotsSlotIdDelete,
  listMealSlotsApiMealSlotsGet,
  updateMealSlotApiMealSlotsSlotIdPatch,
} from '../../../api/gen/sdk.gen';
import type { CreateMealSlotRequest, MealSlot, UpdateMealSlotRequest } from '../../../api/gen/types.gen';

export const listMealSlots = async (): Promise<MealSlot[]> => {
  const result = await listMealSlotsApiMealSlotsGet({ throwOnError: true });
  return result.data;
};

export const createMealSlot = async (payload: CreateMealSlotRequest): Promise<MealSlot> => {
  const result = await createMealSlotApiMealSlotsPost({ body: payload, throwOnError: true });
  return result.data;
};

export const updateMealSlot = async (
  id: string,
  payload: UpdateMealSlotRequest,
): Promise<MealSlot> => {
  const result = await updateMealSlotApiMealSlotsSlotIdPatch({
    path: { slot_id: id },
    body: payload,
    throwOnError: true,
  });

  return result.data;
};

export const deleteMealSlot = async (id: string): Promise<void> => {
  await deleteMealSlotApiMealSlotsSlotIdDelete({
    path: { slot_id: id },
    throwOnError: true,
  });
};
