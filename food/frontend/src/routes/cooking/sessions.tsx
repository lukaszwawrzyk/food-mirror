import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { CookingSessionsPage } from '../../features/cooking_sessions';

export const Route = createFileRoute('/cooking/sessions')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: CookingSessionsPage,
});


