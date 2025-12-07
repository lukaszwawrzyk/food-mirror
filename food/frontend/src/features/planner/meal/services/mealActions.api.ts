import {
  removeEntryApiEatingPlanEntriesEntryIdDelete,
  adjustPortionApiEatingPlanEntriesEntryIdPortionPatch,
  splitMealApiEatingPlanEntriesEntryIdSplitPost,
  deleteMealInCellApiEatingPlanMealsInCellDelete,
  deleteAllOccurrencesApiEatingPlanMealsRecipeIdDelete,
} from '../../../../api/gen/sdk.gen';
import type {
  AdjustPortionRequest,
  DeleteMealInCellRequest,
  EatingPlanEntry,
} from '../../../../api/gen/types.gen';

export const removeEntry = async (entryId: string): Promise<void> => {
  await removeEntryApiEatingPlanEntriesEntryIdDelete({
    path: { entry_id: entryId },
    throwOnError: true,
  });
};

export const adjustPortion = async (
  entryId: string,
  portionSize: string,
): Promise<EatingPlanEntry> => {
  const payload: AdjustPortionRequest = {
    newPortion: portionSize,
  };

  const result = await adjustPortionApiEatingPlanEntriesEntryIdPortionPatch({
    path: { entry_id: entryId },
    body: payload,
    throwOnError: true,
  });

  return result.data;
};

export const splitMeal = async (entryId: string): Promise<EatingPlanEntry> => {
  const result = await splitMealApiEatingPlanEntriesEntryIdSplitPost({
    path: { entry_id: entryId },
    throwOnError: true,
  });

  return result.data;
};

export const deleteMealInCell = async (
  recipeId: string,
  date: string,
  slotId: string,
): Promise<void> => {
  const payload: DeleteMealInCellRequest = {
    recipeId,
    date,
    slotId,
  };

  await deleteMealInCellApiEatingPlanMealsInCellDelete({
    body: payload,
    throwOnError: true,
  });
};

export const deleteAllOccurrences = async (recipeId: string): Promise<void> => {
  await deleteAllOccurrencesApiEatingPlanMealsRecipeIdDelete({
    path: { recipe_id: recipeId },
    throwOnError: true,
  });
};
