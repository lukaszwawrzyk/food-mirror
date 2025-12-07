import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { NewProductPage } from '../../features/products/create';

export const Route = createFileRoute('/products/new')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: NewProductPage,
});
