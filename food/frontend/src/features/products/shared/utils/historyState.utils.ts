import type { HistoryState } from '@tanstack/react-router';

import type { ProductsListSearchState } from './listState.url';

export type ProductsHistoryState = (HistoryState & Record<string, unknown>) & {
  fromProducts?: {
    search?: ProductsListSearchState;
  };
};

const cloneProductsHistoryState = (
  state: HistoryState | undefined,
): ProductsHistoryState => {
  if (state && typeof state === 'object') {
    return { ...(state as ProductsHistoryState) };
  }

  return {};
};

export const getProductsOriginState = (
  state: HistoryState | undefined,
): { search?: ProductsListSearchState } | undefined => {
  if (!state || typeof state !== 'object') {
    return undefined;
  }

  const historyState = state as ProductsHistoryState;
  const fromProducts = historyState.fromProducts;

  if (!fromProducts || typeof fromProducts !== 'object') {
    return undefined;
  }

  const search = fromProducts.search;
  if (!search || typeof search !== 'object') {
    return {};
  }

  return { search: search as ProductsListSearchState };
};

export const stripProductsOriginState = (
  state: HistoryState | undefined,
): ProductsHistoryState => {
  const nextState = cloneProductsHistoryState(state);
  delete nextState.fromProducts;
  return nextState;
};

export const setProductsOriginState = (
  state: HistoryState | undefined,
  search: ProductsListSearchState,
): ProductsHistoryState => {
  const nextState = cloneProductsHistoryState(state);
  nextState.fromProducts = { search };
  return nextState;
};

export const asProductsHistoryState = (
  state: unknown,
): ProductsHistoryState | undefined => {
  if (!state || typeof state !== 'object') {
    return undefined;
  }

  return state as ProductsHistoryState;
};
