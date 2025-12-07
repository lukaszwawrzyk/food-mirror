import { createFileRoute } from '@tanstack/react-router';

import { SessionsPage } from '../../features/users';
import { requireAuth } from '../../core/auth/requireAuth';

export const Route = createFileRoute('/me/sessions')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: SessionsPage,
});
