import { Outlet, createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../core/auth/requireAuth';
import { parsePlannerSearch, type PlannerSearchState } from '../features/planner/shared/utils/searchParams';

const PlannerLayout: React.FC = () => <Outlet />;

export const Route = createFileRoute('/planner')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): PlannerSearchState => parsePlannerSearch(search),
  component: PlannerLayout,
});
