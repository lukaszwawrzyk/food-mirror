import type { UseMutationOptions, UseMutationResult } from '@tanstack/react-query';

import type { RecipeViewOutput } from '../../../../api/gen/types.gen';
import { useApiMutation } from '../../../../core/query/useApiMutation';
import { updateRecipe, type UpdateRecipeParams } from '../services/recipe.api';

export const useUpdateRecipeMutation = (
  options?: UseMutationOptions<RecipeViewOutput, Error, UpdateRecipeParams, UpdateRecipeParams>,
): UseMutationResult<RecipeViewOutput, Error, UpdateRecipeParams, UpdateRecipeParams> =>
  useApiMutation(
    () => ({
      mutationFn: updateRecipe,
    }),
    (variables) => variables,
    options,
  );

