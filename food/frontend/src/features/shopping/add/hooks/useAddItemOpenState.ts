import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import type { ShoppingRouteSearch } from '../../../../routes/shopping';

interface ShoppingSearchState extends ShoppingRouteSearch {
  item?: string;
  [key: string]: unknown;
}

const normalizeSearchState = (search: unknown): ShoppingSearchState => {
  if (search && typeof search === 'object') {
    const candidate = search as Record<string, unknown>;
    const result: ShoppingSearchState = {};
    if (candidate.add === '1') {
      result.add = '1';
    }
    if (typeof candidate.item === 'string') {
      result.item = candidate.item;
    }
    return { ...candidate, ...result };
  }

  return {};
};

const cleanSearchState = (state: ShoppingSearchState): ShoppingSearchState => {
  const nextState: ShoppingSearchState = { ...state };
  if (nextState.add == null) {
    delete nextState.add;
  }

  return nextState;
};

export const useAddItemOpenState = () => {
  const navigate = useNavigate();
  const search = useSearch({ from: '/shopping' });
  const normalized = React.useMemo(() => normalizeSearchState(search), [search]);

  const isOpen = normalized.add === '1';

  const setOpen = React.useCallback(
    (open: boolean) => {
      void navigate({
        to: '/shopping',
        replace: true,
        search: (current) => {
          const currentState = cleanSearchState(normalizeSearchState(current));
          if (open) {
            return { ...currentState, add: '1' } as ShoppingRouteSearch;
          }
          const nextState = { ...currentState };
          delete nextState.add;
          return nextState as ShoppingRouteSearch;
        },
      });
    },
    [navigate],
  );

  return {
    open: isOpen,
    setOpen,
  } as const;
};
