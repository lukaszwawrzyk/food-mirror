import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../../core/auth/requireAuth';
import { PlannerRecipeEditPage } from '../../../features/planner/recipe';
import type { PlannerSearchState } from '../../../features/planner/shared/utils/searchParams';
import { parsePlannerSearch } from '../../../features/planner/shared/utils/searchParams';

export const Route = createFileRoute('/planner/recipes/$recipeId/edit')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): PlannerSearchState =>
    parsePlannerSearch(search),
  component: PlannerRecipeEditPage,
});
