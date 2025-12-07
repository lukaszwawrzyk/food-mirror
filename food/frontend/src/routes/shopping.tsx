import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../core/auth/requireAuth';
import { ShoppingLatestListPage } from '../features/shopping';

export interface ShoppingRouteSearch {
  add?: '1';
  item?: string;
}

const sanitizeFlag = (value: unknown): '1' | undefined => {
  return value === '1' ? '1' : undefined;
};

const sanitizeItem = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  return trimmed;
};

export const Route = createFileRoute('/shopping')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): ShoppingRouteSearch => ({
    add: sanitizeFlag(search.add),
    item: sanitizeItem(search.item),
  }),
  component: ShoppingLatestListPage,
});
