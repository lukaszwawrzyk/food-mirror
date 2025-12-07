import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { ProductsPage } from '../../features/products';
import { parseProductsSearch } from '../../features/products/shared/utils/listState.url';

export const Route = createFileRoute('/products/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>) => parseProductsSearch(search),
  component: ProductsPage,
});
