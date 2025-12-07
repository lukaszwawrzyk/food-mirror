import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { ShopFormPage } from '../../features/shops';

export const Route = createFileRoute('/shops/new')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: () => <ShopFormPage mode="create" />,
});

