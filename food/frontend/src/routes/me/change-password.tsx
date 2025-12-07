import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { ChangePasswordPage } from '../../features/users';

export const Route = createFileRoute('/me/change-password')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: ChangePasswordPage,
});
