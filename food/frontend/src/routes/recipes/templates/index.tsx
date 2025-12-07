import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../../core/auth/requireAuth';
import { TemplatesListPage } from '../../../features/recipes';
import {
  parseTemplatesSearch,
  type TemplatesListSearchState,
} from '../../../features/recipes/templates/list/utils/searchParams';

export const Route = createFileRoute('/recipes/templates/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): TemplatesListSearchState =>
    parseTemplatesSearch(search),
  component: TemplatesListPage,
});
