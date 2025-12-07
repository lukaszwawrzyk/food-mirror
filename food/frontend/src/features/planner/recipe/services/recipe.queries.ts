import { useQuery, type UseQueryOptions, type UseQueryResult } from '@tanstack/react-query';

import type { RecipeViewOutput, RecipeUsageView } from '../../../../api/gen/types.gen';
import { getRecipe, getRecipeUsage, type GetRecipeParams, type GetRecipeUsageParams } from './recipe.api';

type RecipeQueryKey = ['recipe', string];

export const useRecipeQuery = (
  { recipeId }: GetRecipeParams,
  options?: Omit<UseQueryOptions<RecipeViewOutput, Error, RecipeViewOutput, RecipeQueryKey>, 'queryKey' | 'queryFn'>,
): UseQueryResult<RecipeViewOutput, Error> =>
  useQuery<RecipeViewOutput, Error, RecipeViewOutput, RecipeQueryKey>({
    queryKey: ['recipe', recipeId],
    queryFn: () => getRecipe({ recipeId }),
    staleTime: 30_000,
    ...options,
  });

type RecipeUsageQueryKey = ['recipe', string, 'usage', { fromDate: string; toDate: string }];

export const useRecipeUsageQuery = (
  { recipeId, fromDate, toDate }: GetRecipeUsageParams,
  options?: Omit<
    UseQueryOptions<RecipeUsageView, Error, RecipeUsageView, RecipeUsageQueryKey>,
    'queryKey' | 'queryFn'
  >,
): UseQueryResult<RecipeUsageView, Error> =>
  useQuery<RecipeUsageView, Error, RecipeUsageView, RecipeUsageQueryKey>({
    queryKey: ['recipe', recipeId, 'usage', { fromDate, toDate }],
    queryFn: () => getRecipeUsage({ recipeId, fromDate, toDate }),
    staleTime: 30_000,
    ...options,
  });
