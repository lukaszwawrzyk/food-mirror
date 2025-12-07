import {
  editRecipeApiRecipesRecipeIdPatch,
  getRecipeDetailApiRecipesRecipeIdGet,
  getRecipeUsageApiEatingPlanRecipesRecipeIdUsageGet,
} from "../../../../api/gen/sdk.gen";
import type {
  EditRecipeRequest,
  RecipeViewOutput,
  RecipeUsageView,
} from "../../../../api/gen/types.gen";

export interface GetRecipeParams {
  recipeId: string;
}

export const getRecipe = async ({
  recipeId,
}: GetRecipeParams): Promise<RecipeViewOutput> => {
  const result = await getRecipeDetailApiRecipesRecipeIdGet({
    path: { recipe_id: recipeId },
    throwOnError: true,
  });

  return result.data;
};

export interface GetRecipeUsageParams {
  recipeId: string;
  fromDate: string;
  toDate: string;
}

export const getRecipeUsage = async ({
  recipeId,
  fromDate,
  toDate,
}: GetRecipeUsageParams): Promise<RecipeUsageView> => {
  const result = await getRecipeUsageApiEatingPlanRecipesRecipeIdUsageGet({
    path: { recipe_id: recipeId },
    query: { from_date: fromDate, to_date: toDate },
    throwOnError: true,
  });

  return result.data;
};

export interface UpdateRecipeParams {
  recipeId: string;
  payload: EditRecipeRequest;
}

export const updateRecipe = async ({
  recipeId,
  payload,
}: UpdateRecipeParams): Promise<RecipeViewOutput> => {
  const result = await editRecipeApiRecipesRecipeIdPatch({
    path: { recipe_id: recipeId },
    body: payload,
    throwOnError: true,
  });

  return result.data;
};

