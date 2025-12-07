import { createFileRoute } from '@tanstack/react-router';

import { requireAuth } from '../../core/auth/requireAuth';
import { CreateShoppingListOverlay } from '../../features/shopping';

export interface ShoppingNewSearch {
  from?: string;
  to?: string;
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const sanitizeDate = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  if (!ISO_DATE_PATTERN.test(trimmed)) {
    return undefined;
  }

  return trimmed;
};

export const Route = createFileRoute('/shopping/new')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: (search: Record<string, unknown>): ShoppingNewSearch => {
    return {
      from: sanitizeDate(search.from),
      to: sanitizeDate(search.to),
    };
  },
  component: CreateShoppingListOverlay,
});
