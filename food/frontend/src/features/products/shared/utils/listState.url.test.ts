import { describe, expect, it } from 'vitest';

import {
  DEFAULT_PRODUCTS_SEARCH,
  mergeProductsSearch,
  parseProductsSearch,
  sanitizeProductsSearch,
} from './listState.url';

describe('products list state url helpers', () => {
  it('parses raw search values into typed state', () => {
    const state = parseProductsSearch({
      page: '2',
      pageSize: '50',
      sortBy: 'protein',
      sortOrder: 'desc',
      query: ' oats ',
      categoryIds: ['cat-1', 'cat-2'],
      includeArchived: 'true',
    });

    expect(state).toEqual({
      page: 2,
      pageSize: 50,
      sortBy: 'protein',
      sortOrder: 'desc',
      query: ' oats ',
      categoryIds: ['cat-1', 'cat-2'],
      includeArchived: true,
    });
  });

  it('falls back to defaults when values invalid', () => {
    const state = parseProductsSearch({ page: '-1', sortBy: 'invalid', sortOrder: 'up' });

    expect(state).toEqual({
      ...DEFAULT_PRODUCTS_SEARCH,
      page: 1,
      sortBy: 'name',
      sortOrder: 'asc',
    });
  });

  it('merges partial state and sanitises values', () => {
    const current = {
      ...DEFAULT_PRODUCTS_SEARCH,
      page: 3,
      categoryIds: ['cat-1'],
    };

    const merged = mergeProductsSearch(current, {
      page: -5,
      categoryIds: ['cat-2', ''],
      includeArchived: true,
    });

    expect(merged).toEqual({
      ...DEFAULT_PRODUCTS_SEARCH,
      page: 1,
      pageSize: DEFAULT_PRODUCTS_SEARCH.pageSize,
      sortBy: DEFAULT_PRODUCTS_SEARCH.sortBy,
      sortOrder: DEFAULT_PRODUCTS_SEARCH.sortOrder,
      query: null,
      categoryIds: ['cat-2'],
      includeArchived: true,
    });
  });

  it('sanitises values while preserving defaults', () => {
    const state = sanitizeProductsSearch({
      page: undefined,
      categoryIds: ['cat-1', 123 as unknown as string],
      includeArchived: false,
    });

    expect(state).toEqual({
      ...DEFAULT_PRODUCTS_SEARCH,
      categoryIds: ['cat-1'],
      includeArchived: false,
    });
  });
});
