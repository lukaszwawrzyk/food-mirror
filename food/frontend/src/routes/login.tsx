import { createFileRoute, redirect } from '@tanstack/react-router';

import { LoginPage } from '../features/users';
import { getSafeReturnTo } from '../core/navigation/returnTo';
import { tokenStorage } from '../core/auth/tokenStorage';

export const Route = createFileRoute('/login')({
  beforeLoad: ({ search }) => {
    if (tokenStorage.hasSession()) {
      const target = getSafeReturnTo(search.returnTo) ?? '/';
      throw redirect({ to: target });
    }
  },
  validateSearch: (search: Record<string, unknown>) => ({
    returnTo: getSafeReturnTo(search.returnTo as string | undefined),
  }),
  component: LoginPage,
});
