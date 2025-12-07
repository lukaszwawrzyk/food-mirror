import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../../core/auth/requireAuth';
import { TemplateDetailPage } from '../../../features/recipes/templates';

export const Route = createFileRoute('/recipes/templates/$templateId')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: TemplateDetailPage,
});
