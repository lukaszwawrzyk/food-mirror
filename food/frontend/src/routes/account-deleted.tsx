import { createFileRoute } from '@tanstack/react-router';

import { AccountDeletedPage } from '../features/users';

export const Route = createFileRoute('/account-deleted')({
  component: AccountDeletedPage,
});
