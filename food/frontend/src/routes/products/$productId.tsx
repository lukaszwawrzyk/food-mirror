import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { ProductDetailsPage } from '../../features/products/details';

export const Route = createFileRoute('/products/$productId')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: ProductDetailsPage,
});
