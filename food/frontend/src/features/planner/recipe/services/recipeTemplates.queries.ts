import { useTemplatesInfiniteQueryGeneric } from '../../../recipes/templates/services/templates.queries';
import { searchEatingPlanRecipeTemplates } from './recipeTemplates.api';
import type { RecipeTemplateQuery } from '../../../recipes/templates/shared/types';
import type { EatingPlanRecipeTemplateViewOutput } from '../../../../api/gen/types.gen';

interface UseEatingPlanRecipeTemplatesInfiniteOptions {
  query: RecipeTemplateQuery;
  pageSize?: number;
}

export const useEatingPlanRecipeTemplatesInfiniteQuery = ({
  query,
  pageSize,
}: UseEatingPlanRecipeTemplatesInfiniteOptions) =>
  useTemplatesInfiniteQueryGeneric<EatingPlanRecipeTemplateViewOutput>({
    query,
    pageSize,
    searchFn: searchEatingPlanRecipeTemplates,
    queryKeyBase: 'eating-plan-templates',
  });
