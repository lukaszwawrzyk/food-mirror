import { createFileRoute } from '@tanstack/react-router';

import { ProfilePage } from '../../features/users';
import { requireAuth } from '../../core/auth/requireAuth';

export const Route = createFileRoute('/me/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: ProfilePage,
});
