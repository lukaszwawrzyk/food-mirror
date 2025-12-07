# Frontend Data Layer

Guide for data fetching, caching, and state management using TanStack Query.

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│ Component                                       │
│ ↓ uses                                          │
│ Custom Data Hook (e.g., useProductsListData)   │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ Query Hook (e.g., useProductsInfinite)          │
│ ↓ from services/*.queries.ts                    │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ API Wrapper (e.g., listProducts)                │
│ ↓ from services/*.api.ts                        │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ Generated SDK (e.g., listProductsApiProductsGet)│
│ ↓ from api/gen/sdk.gen.ts                       │
└─────────────────────────────────────────────────┘
```

---

## 3-Layer API Pattern

### Layer 1: Generated SDK (Never Edit)

**Location**: `api/gen/sdk.gen.ts`

Auto-generated from OpenAPI spec. **Never edit manually.**

```typescript
// Auto-generated
export const listProductsApiProductsGet = ({ query, ...options }) => {
  return client.GET("/api/products", { query, ...options });
};
```

**Regenerate**: `./frontend/update_openapi_client.sh`

---

### Layer 2: API Wrapper

**Location**: `features/{feature}/services/{feature}.api.ts`

Provides clean, typed interface and parameter mapping.

```typescript
import { listProductsApiProductsGet } from '../../../api/gen/sdk.gen';

export type ListProductsParams = {
  page: number;
  pageSize: number;
  search?: string;
  categoryIds?: string[];
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
};

export const listProducts = async (params: ListProductsParams) => {
  const result = await listProductsApiProductsGet({
    query: {
      page: params.page,
      page_size: params.pageSize,
      search: params.search,
      category_ids: params.categoryIds?.join(','),
      sort_by: params.sortBy,
      sort_direction: params.sortDirection,
    },
    throwOnError: true,
  });

  return result.data;
};

export const getProduct = async (id: string) => {
  const result = await getProductApiProductsProductIdGet({
    path: { product_id: id },
    throwOnError: true,
  });

  return result.data;
};

export const createProduct = async (data: CreateProductRequest) => {
  const result = await createProductApiProductsPost({
    body: data,
    throwOnError: true,
  });

  return result.data;
};
```

**Why this layer?**
- Decouples from SDK implementation details
- Provides stable interface even if SDK changes
- Centralized error handling (`throwOnError: true`)
- Clean parameter mapping (camelCase ↔ snake_case)

---

### Layer 3: Query Hooks

**Location**: `features/{feature}/services/{feature}.queries.ts`

Wraps API calls with TanStack Query for caching, invalidation, and React integration.

```typescript
import { useQuery, useMutation, useInfiniteQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import * as api from './products.api';

// Query key factory
type ProductsQueryKey = ["products", Omit<api.ListProductsParams, "page">];

export const useProductsInfinite = (params: Omit<api.ListProductsParams, "page"> & { initialPage?: number }) => {
  const { initialPage = 1, ...queryParams } = params;

  return useInfiniteQuery({
    queryKey: ["products", queryParams] as ProductsQueryKey,
    queryFn: ({ pageParam }) => api.listProducts({ ...queryParams, page: pageParam }),
    initialPageParam: initialPage,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.has_more) return undefined;
      return allPages.length + 1;
    },
    staleTime: 30_000,                // 30 seconds
    placeholderData: keepPreviousData, // Prevent flickering during pagination
  });
};

export const useProduct = (id: string) => {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => api.getProduct(id),
    staleTime: 60_000, // 1 minute
  });
};

export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.createProduct,
    onSuccess: (newProduct) => {
      // Invalidate list queries
      queryClient.invalidateQueries({ queryKey: ["products"] });

      // Optimistically set the new product in cache
      queryClient.setQueryData(["product", newProduct.id], newProduct);
    },
  });
};

export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: api.UpdateProductRequest }) =>
      api.updateProduct(id, data),
    onSuccess: (updated) => {
      // Update cached item
      queryClient.setQueryData(["product", updated.id], updated);

      // Invalidate list to refresh
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: (_, deletedId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: ["product", deletedId] });

      // Invalidate list
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};
```

---

## Query Key Conventions

**Hierarchical array structure** for targeted invalidation:

```typescript
// Entity-level
["products"]                                    // All products queries
["product", id]                                 // Single product
["products", { search: "apple" }]               // Filtered products
["products", { categoryIds: ["1", "2"] }]       // Category-filtered products

// Invalidation examples
queryClient.invalidateQueries({ queryKey: ["products"] });           // All product lists
queryClient.invalidateQueries({ queryKey: ["product", "123"] });     // Single product
queryClient.invalidateQueries({ queryKey: ["products", { search: "apple" }] }); // Specific search
```

**Pattern**:
```typescript
type EntityQueryKey = [
  string,              // Entity name
  Record<string, any>? // Optional parameters
];
```

---

## Query Client Configuration

**Location**: `core/query/queryClient.ts`

```typescript
import { QueryClient } from '@tanstack/react-query';

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,              // 1 minute - data considered fresh
        gcTime: 5 * 60_000,             // 5 minutes - garbage collection time
        refetchOnWindowFocus: false,    // Don't refetch on window focus
        retry: 1,                       // Retry failed queries once
      },
      mutations: {
        retry: 0,                       // Don't retry mutations
      },
    },
  });
```

**Used in `main.tsx`**:
```typescript
import { createQueryClient } from './core/query/queryClient';

const queryClient = createQueryClient();

root.render(
  <QueryClientProvider client={queryClient}>
    {/* ... */}
  </QueryClientProvider>
);
```

---

## Custom Data Hooks

For complex data transformations, loading logic, or side effects, create custom hooks that wrap query hooks.

**Pattern**: Query execution → Data transformation → Side effects → Clean interface

**Example**: `products/list/hooks/useProductsListData.ts`

```typescript
import React from 'react';
import { useProductsInfinite } from '../../services/products.queries';
import { mapPaginatedProductsToListItems } from '../../shared/utils/mappers';

export const useProductsListData = ({ search, updateSearchState, categoryNameMap }) => {
  // 1. Memoize stable query parameters
  const queryParams = React.useMemo(() => ({
    search: search.query,
    categoryIds: search.categoryIds,
    sortBy: search.sortBy,
    sortDirection: search.sortDirection,
    pageSize: 20,
  }), [search]);

  // 2. Execute query
  const productsQuery = useProductsInfinite(queryParams);

  // 3. Transform data
  const products = React.useMemo<ProductListItem[]>(() => {
    if (!productsQuery.data) return [];
    return mapPaginatedProductsToListItems(productsQuery.data, categoryNameMap);
  }, [productsQuery.data, categoryNameMap]);

  // 4. Handle side effects
  React.useEffect(() => {
    // Sync current page to URL on successful load
    if (productsQuery.data) {
      const currentPage = productsQuery.data.pages.length;
      if (currentPage !== search.page) {
        updateSearchState({ page: currentPage });
      }
    }
  }, [productsQuery.data, search.page, updateSearchState]);

  // 5. Loading state management (delayed spinner to avoid flicker)
  const [isSpinnerVisible, setIsSpinnerVisible] = React.useState(false);

  React.useEffect(() => {
    if (productsQuery.isLoading) {
      const timer = setTimeout(() => setIsSpinnerVisible(true), 500);
      return () => clearTimeout(timer);
    } else {
      setIsSpinnerVisible(false);
    }
  }, [productsQuery.isLoading]);

  // 6. Return clean interface
  return {
    products,
    isLoading: productsQuery.isLoading,
    isSpinnerVisible,
    isError: productsQuery.isError,
    hasNextPage: productsQuery.hasNextPage,
    handleLoadMore: () => productsQuery.fetchNextPage(),
  };
};
```

**When to use**:
- Complex data transformations
- Side effects (URL sync, analytics)
- Delayed loading states
- Multiple query coordination

---

## Error Interceptor Setup

**Location**: `api/apiClientSetup.ts`

Must be called in `main.tsx` before rendering:

```typescript
import { setupApiClient } from './api/apiClientSetup';

setupApiClient(); // Configure error transformation

root.render(/* ... */);
```

**What it does**:
- Transforms API errors → `ApiError` instances
- Extracts `messageKey` for i18n
- Normalizes field errors for form mapping

---

## Mutation Patterns

### Standard Mutation

```typescript
export const useCreateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: api.createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
};
```

### Optimistic Update

```typescript
export const useUpdateProduct = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => api.updateProduct(id, data),
    onMutate: async ({ id, data }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["product", id] });

      // Snapshot previous value
      const previous = queryClient.getQueryData(["product", id]);

      // Optimistically update
      queryClient.setQueryData(["product", id], (old) => ({ ...old, ...data }));

      return { previous };
    },
    onError: (err, { id }, context) => {
      // Rollback on error
      queryClient.setQueryData(["product", id], context.previous);
    },
    onSettled: (_, __, { id }) => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: ["product", id] });
    },
  });
};
```

### Mutation with Loading State

```typescript
const useProductActions = () => {
  const deleteProduct = useDeleteProduct();
  const [disabledIds, setDisabledIds] = React.useState<Set<string>>(new Set());

  const handleDelete = React.useCallback(async (id: string) => {
    setDisabledIds(prev => new Set(prev).add(id));
    try {
      await deleteProduct.mutateAsync(id);
    } finally {
      setDisabledIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [deleteProduct]);

  return {
    disabledProductIds: Array.from(disabledIds),
    handleDelete,
  };
};
```

---

## Pagination Patterns

### Infinite Query (Scroll/Load More)

```typescript
export const useProductsInfinite = (params) => {
  return useInfiniteQuery({
    queryKey: ["products", params],
    queryFn: ({ pageParam }) => api.listProducts({ ...params, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      return lastPage.has_more ? allPages.length + 1 : undefined;
    },
    placeholderData: keepPreviousData, // Prevent content jump
  });
};
```

**Usage**:
```typescript
const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useProductsInfinite(params);

// Flatten pages
const allProducts = data?.pages.flatMap(page => page.items) ?? [];

// Load more button
<Button onClick={() => fetchNextPage()} disabled={!hasNextPage || isFetchingNextPage}>
  {isFetchingNextPage ? 'Loading...' : 'Load More'}
</Button>
```

### Standard Pagination

```typescript
export const useProducts = (params: { page: number; pageSize: number }) => {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => api.listProducts(params),
    placeholderData: keepPreviousData, // Keep old data while loading new page
  });
};
```

---

## Best Practices

### ✅ Do

- Always use the 3-layer pattern (SDK → wrapper → hooks)
- Use hierarchical query keys `["entity", params]`
- Invalidate related queries after mutations
- Use `placeholderData: keepPreviousData` for pagination
- Set appropriate `staleTime` based on data freshness needs
- Create custom data hooks for complex transformations
- Call `setupApiClient()` in `main.tsx`

### ❌ Don't

- Don't call generated SDK directly from components
- Don't hard-code query keys (use constants/factories)
- Don't forget to invalidate after mutations
- Don't retry mutations (set `retry: 0`)
- Don't use `useEffect` to fetch data (use queries)
- Don't bypass error interceptor

---

## Common Patterns Quick Reference

**List query**:
```typescript
useQuery({ queryKey: ["products"], queryFn: api.listProducts });
```

**Details query**:
```typescript
useQuery({ queryKey: ["product", id], queryFn: () => api.getProduct(id) });
```

**Create mutation**:
```typescript
useMutation({
  mutationFn: api.createProduct,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ["products"] })
});
```

**Update mutation**:
```typescript
useMutation({
  mutationFn: ({ id, data }) => api.updateProduct(id, data),
  onSuccess: (updated) => {
    queryClient.setQueryData(["product", updated.id], updated);
    queryClient.invalidateQueries({ queryKey: ["products"] });
  }
});
```

**Delete mutation**:
```typescript
useMutation({
  mutationFn: api.deleteProduct,
  onSuccess: (_, id) => {
    queryClient.removeQueries({ queryKey: ["product", id] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  }
});
```

---

## Examples from Codebase

**Reference Implementation**: `frontend/src/features/products/services/`
- `products.api.ts` - API wrappers
- `products.queries.ts` - Query hooks

**Complex Data Hook**: `frontend/src/features/products/list/hooks/useProductsListData.ts`
