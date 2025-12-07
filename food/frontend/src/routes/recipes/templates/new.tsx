import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../../core/auth/requireAuth';
import { TemplateCreatePage } from '../../../features/recipes/templates';

export const Route = createFileRoute('/recipes/templates/new')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: TemplateCreatePage,
});
