import { createFileRoute } from '@tanstack/react-router';

import { CategoriesPage } from '../../features/product_categories';
import { requireAuth } from '../../core/auth/requireAuth';

export const Route = createFileRoute('/products/categories')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  component: CategoriesPage,
});
