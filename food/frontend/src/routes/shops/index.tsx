import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { ShopsPage } from '../../features/shops';

export const Route = createFileRoute('/shops/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: ShopsPage,
});

