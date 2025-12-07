import React from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { HistoryState } from '@tanstack/react-router';

import {
  DEFAULT_PRODUCTS_SEARCH,
  sanitizeProductsSearch,
  type ProductsListSearchState,
} from '../../shared/utils/listState.url';
import {
  type ProductsHistoryState,
} from '../../shared/utils/historyState.utils';

interface UseHighlightNewProductProps {
  routerState: ProductsHistoryState | null | undefined;
}

export const useHighlightNewProduct = ({ routerState }: UseHighlightNewProductProps) => {
  const navigate = useNavigate();
  const [highlightedProductId, setHighlightedProductId] = React.useState<string | null>(null);
  const highlightTimeoutRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    const newId = routerState?.newId;

    if (typeof newId !== 'string' || newId.length === 0) {
      return;
    }

    // Clear previous timeout if exists
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }

    setHighlightedProductId(newId);

    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedProductId(null);
      highlightTimeoutRef.current = null;
    }, 3000);

    void navigate({
      to: '/products',
      search: (current) =>
        sanitizeProductsSearch(
          (current as ProductsListSearchState | undefined) ?? DEFAULT_PRODUCTS_SEARCH,
        ),
      state: (previous: HistoryState | undefined) => {
        const nextState =
          previous && typeof previous === 'object'
            ? { ...(previous as ProductsHistoryState) }
            : ({} as ProductsHistoryState);
        delete nextState.newId;
        return nextState;
      },
      replace: true,
    });
  }, [navigate, routerState?.newId]);

  // Cleanup timeout on unmount
  React.useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  return { highlightedProductId };
};
