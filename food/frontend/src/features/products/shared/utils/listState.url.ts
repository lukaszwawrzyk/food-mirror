import type { ProductSortBy, SortingOrder } from '../../../../api/gen/types.gen';

export interface ProductsListSearchState {
  page: number;
  pageSize: number;
  sortBy: ProductSortBy;
  sortOrder: SortingOrder;
  query: string | null;
  categoryIds: string[];
  includeArchived: boolean;
}

export const DEFAULT_PRODUCTS_SEARCH: ProductsListSearchState = {
  page: 1,
  pageSize: 25,
  sortBy: 'name',
  sortOrder: 'asc',
  query: null,
  categoryIds: [],
  includeArchived: false,
};

const SORT_FIELDS: ProductSortBy[] = ['name', 'kcal', 'protein', 'fat', 'carbs'];

const toNumber = (value: unknown, fallback: number, options?: { min?: number; max?: number }) => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return clamp(value, options);
  }

  if (typeof value === 'string') {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      return clamp(parsed, options);
    }
  }

  return clamp(fallback, options);
};

const clamp = (value: number, options?: { min?: number; max?: number }) => {
  if (!options) {
    return value;
  }
  const { min, max } = options;
  if (typeof min === 'number' && value < min) {
    return min;
  }
  if (typeof max === 'number' && value > max) {
    return max;
  }
  return value;
};

const toBoolean = (value: unknown, fallback: boolean) => {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    if (value === 'true') {
      return true;
    }
    if (value === 'false') {
      return false;
    }
  }
  return fallback;
};

const toStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string' && item.length > 0);
  }

  if (typeof value === 'string' && value.length > 0) {
    return [value];
  }

  return [];
};

const isProductSortBy = (value: unknown): value is ProductSortBy =>
  typeof value === 'string' && SORT_FIELDS.includes(value as ProductSortBy);

export const parseProductsSearch = (
  search: Record<string, unknown>,
): ProductsListSearchState => {
  const page = toNumber(search.page, DEFAULT_PRODUCTS_SEARCH.page, { min: 1 });
  const pageSize = toNumber(search.pageSize, DEFAULT_PRODUCTS_SEARCH.pageSize, { min: 1 });
  const sortBy = isProductSortBy(search.sortBy) ? search.sortBy : DEFAULT_PRODUCTS_SEARCH.sortBy;
  const sortOrder = search.sortOrder === 'desc' ? 'desc' : DEFAULT_PRODUCTS_SEARCH.sortOrder;
  const query = typeof search.query === 'string' && search.query.trim().length > 0 ? search.query : null;
  const categoryIds = toStringArray(search.categoryIds);
  const includeArchived = toBoolean(search.includeArchived, DEFAULT_PRODUCTS_SEARCH.includeArchived);

  return {
    page,
    pageSize,
    sortBy,
    sortOrder,
    query,
    categoryIds,
    includeArchived,
  };
};

export const mergeProductsSearch = (
  current: ProductsListSearchState,
  updates: Partial<ProductsListSearchState>,
): ProductsListSearchState => {
  return sanitizeProductsSearch({
    ...current,
    ...updates,
  });
};

export const sanitizeProductsSearch = (
  state: Partial<ProductsListSearchState>,
): ProductsListSearchState => {
  const page = toNumber(state.page, DEFAULT_PRODUCTS_SEARCH.page, { min: 1 });
  const pageSize = toNumber(state.pageSize, DEFAULT_PRODUCTS_SEARCH.pageSize, { min: 1 });
  const sortBy = isProductSortBy(state.sortBy) ? state.sortBy : DEFAULT_PRODUCTS_SEARCH.sortBy;
  const sortOrder = state.sortOrder === 'desc' ? 'desc' : DEFAULT_PRODUCTS_SEARCH.sortOrder;
  const query = typeof state.query === 'string' && state.query.trim().length > 0 ? state.query : null;
  const categoryIds = Array.isArray(state.categoryIds)
    ? (() => {
        // Filter invalid ids; preserve reference when nothing changes
        let didChange = false;
        const result: string[] = [];
        for (let i = 0; i < state.categoryIds.length; i++) {
          const id = state.categoryIds[i];
          if (typeof id === 'string' && id.length > 0) {
            result.push(id);
          } else {
            didChange = true;
          }
        }
        if (!didChange && result.length === state.categoryIds.length) {
          return state.categoryIds as string[];
        }
        return result;
      })()
    : [];
  const includeArchived = typeof state.includeArchived === 'boolean'
    ? state.includeArchived
    : DEFAULT_PRODUCTS_SEARCH.includeArchived;

  return {
    page,
    pageSize,
    sortBy,
    sortOrder,
    query,
    categoryIds,
    includeArchived,
  };
};

export const toProductsSearchParams = (
  state: ProductsListSearchState,
): Partial<ProductsListSearchState> => {
  return {
    page: state.page > DEFAULT_PRODUCTS_SEARCH.page ? state.page : undefined,
    pageSize: state.pageSize !== DEFAULT_PRODUCTS_SEARCH.pageSize ? state.pageSize : undefined,
    sortBy: state.sortBy !== DEFAULT_PRODUCTS_SEARCH.sortBy ? state.sortBy : undefined,
    sortOrder: state.sortOrder !== DEFAULT_PRODUCTS_SEARCH.sortOrder ? state.sortOrder : undefined,
    query: state.query ?? undefined,
    categoryIds: state.categoryIds.length > 0 ? state.categoryIds : undefined,
    includeArchived: state.includeArchived !== DEFAULT_PRODUCTS_SEARCH.includeArchived ? state.includeArchived : undefined,
  };
};
