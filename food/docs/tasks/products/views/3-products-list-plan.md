## Products List — Implementation Plan

### Scope and route

- **Path**: `/products`
- **Purpose**: Discover, scan, and act on products quickly; jump to create/edit; manage archive visibility.
- **Backend alignment**:
  - List: GET `/api/products` supports `page`, `page_size`, `sort_by`, `sort_order`, `query`, `category_id[]`, `include_archived`.
  - CRUD and lifecycle: `POST /api/products`, `GET /api/products/{id}`, `PATCH /api/products/{id}`, `DELETE /api/products/{id}`, `POST /api/products/{id}/archive`, `POST /api/products/{id}/unarchive`.

### Files and structure (frontend)

- `frontend/src/features/products/routes/ProductsPage.tsx` (page route)
- `frontend/src/features/products/components/FiltersBar.tsx`
- `frontend/src/features/products/components/ProductsTable.tsx`
- `frontend/src/features/products/components/ProductsCardsList.tsx`
- `frontend/src/features/products/components/RowActionsMenu.tsx`
- `frontend/src/features/products/components/InfiniteLoader.tsx`
- `frontend/src/features/products/hooks/products.queries.ts`
- `frontend/src/features/products/services/products.api.ts`
- `frontend/src/features/products/utils/listState.url.ts` (URL <-> state helpers)

Related (from global dialogs plan):

- `frontend/src/features/products/components/DuplicateConflictDialog.tsx`
- `frontend/src/features/products/components/RestrictDeleteDialog.tsx`

### API and types

- Use generated types from `frontend/src/api/gen/types.gen.ts`:
  - `PaginatedProductView`
  - `ProductView`
  - `ProductSortBy` = `'name' | 'kcal' | 'protein' | 'fat' | 'carbs'`
  - `SortingOrder` = `'asc' | 'desc'`
- List query params: `{ page, page_size, sort_by, sort_order, query, category_id: string[], include_archived }`.

### List state and URL

- URL querystring mirrors list state (camelCase): `page`, `pageSize`, `sortBy`, `sortOrder`, `query`, `categoryIds`, `includeArchived`.
- Parse on mount; push/replace on change with debouncing for `query`.
- Preserve scroll position and loaded pages on back navigation.

### TanStack Query hooks

- Query keys:
  - `['products', { page, pageSize, sortBy, sortOrder, query, categoryIds, includeArchived }]`
- Strategy: offset-based pagination from backend with infinite load behavior on the UI.
  - Base list uses `useInfiniteQuery` with `getNextPageParam` derived from server `pagination` to request `page + 1`.
  - Keep a “Load more” button fallback if `IntersectionObserver` is not supported.

```ts
// frontend/src/features/products/hooks/products.queries.ts
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  listProducts,
  archiveProduct,
  unarchiveProduct,
  deleteProduct,
} from "../services/products.api";
import type {
  PaginatedProductView,
  ProductSortBy,
  SortingOrder,
} from "@/api/gen/types.gen";

export function useProductsInfinite(params: {
  pageSize: number;
  sortBy: ProductSortBy;
  sortOrder: SortingOrder;
  query?: string | null;
  categoryIds?: string[];
  includeArchived?: boolean;
}) {
  return useInfiniteQuery<PaginatedProductView>({
    queryKey: ["products", params],
    queryFn: ({ pageParam }) =>
      listProducts({
        page: pageParam ?? 1,
        pageSize: params.pageSize,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
        query: params.query ?? undefined,
        categoryIds: params.categoryIds ?? [],
        includeArchived: params.includeArchived ?? false,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, pageSize, total } = lastPage.pagination;
      const loaded = page * pageSize;
      return loaded < total ? page + 1 : undefined;
    },
    keepPreviousData: true,
    staleTime: 30_000,
  });
}

export function useArchiveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archiveProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useUnarchiveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unarchiveProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
  });
}
```

### API client wrappers

```ts
// frontend/src/features/products/services/products.api.ts
import { client } from "@/api/gen/client.gen";
import type {
  PaginatedProductView,
  ProductView,
  ProductSortBy,
  SortingOrder,
} from "@/api/gen/types.gen";

export async function listProducts(params: {
  page: number;
  pageSize: number;
  sortBy: ProductSortBy;
  sortOrder: SortingOrder;
  query?: string;
  categoryIds?: string[];
  includeArchived?: boolean;
}): Promise<PaginatedProductView> {
  const res = await client.GET("/api/products", {
    params: {
      query: {
        page: params.page,
        page_size: params.pageSize,
        sort_by: params.sortBy,
        sort_order: params.sortOrder,
        query: params.query,
        // OpenAPI generator supports repeated params via array
        category_id: params.categoryIds ?? [],
        include_archived: params.includeArchived ?? false,
      },
    },
  });
  return res.data!;
}

export async function getProduct(id: string): Promise<ProductView> {
  const res = await client.GET("/api/products/{product_id}", {
    params: { path: { product_id: id } },
  });
  return res.data!;
}

export async function archiveProduct(id: string): Promise<ProductView> {
  const res = await client.POST("/api/products/{product_id}/archive", {
    params: { path: { product_id: id } },
  });
  return res.data!;
}

export async function unarchiveProduct(id: string): Promise<ProductView> {
  const res = await client.POST("/api/products/{product_id}/unarchive", {
    params: { path: { product_id: id } },
  });
  return res.data!;
}

export async function deleteProduct(id: string): Promise<void> {
  await client.DELETE("/api/products/{product_id}", {
    params: { path: { product_id: id } },
  });
}
```

### Page and state flow

- `ProductsPage.tsx` holds URL-synced state: `query`, `pageSize`, `sortBy`, `sortOrder`, `categoryIds`, `includeArchived`.
- Debounce `query` by 300 ms; `/` keyboard shortcut focuses search input.
- Fetch with `useProductsInfinite`; flatten pages to items for table/cards.
- Render `FiltersBar`, desktop `ProductsTable` or mobile `ProductsCardsList`, and `InfiniteLoader`.
- Maintain loaded pages and scroll when navigating to details and back.

```tsx
// frontend/src/features/products/routes/ProductsPage.tsx
export default function ProductsPage() {
  // derive state from URL and local UI controls
  // useProductsInfinite(params)
  // render FiltersBar + Table/Cards + InfiniteLoader + Empty/Error states
  return null;
}
```

### Components and behaviors

- **FiltersBar**
  - `SearchInput` (debounced 300 ms). Enter triggers immediate search; Escape clears; `/` focuses.
  - `CategoryMultiSelect` (selection only; no creation here). Options from categories list endpoint; include a synthetic “(uncategorized)” option in UI only (see Known constraints).
  - `IncludeArchivedToggle` (default off). Appends archived items to results; never “only archived”.
- **ProductsTable** (desktop)
  - TanStack Table; columns: Name, Category (empty when uncategorized), kcal, Protein, Fat, Carbs, Actions.
  - Sortable headers for name and nutrients. Persist sort to URL and query params.
  - Archived rows render with reduced opacity while remaining interactive.
  - Last column `RowActionsMenu`: Edit, Archive/Unarchive, Delete.
- **ProductsCardsList** (mobile)
  - Card with name (primary), category (sublabel), nutrients line: `kcal | P/F/C`.
  - Overflow menu for actions.
- **RowActionsMenu**
  - Edit → navigate to `/products/:id` (form not in this plan).
  - Archive/Unarchive → call mutations; optimistic UI optional; disable during pending.
  - Delete → confirm; on 409 RESTRICT, open `RestrictDeleteDialog` with archive CTA.
- **InfiniteLoader**
  - `IntersectionObserver` sentinel after list; auto-fetch next page; fallback “Load more” button.
- **Empty/Error/Loading states**
  - Loading skeletons for rows/cards; toast on 5xx/network; inline on 409/validation.

### Table setup (desktop)

```tsx
// frontend/src/features/products/components/ProductsTable.tsx
// - Define ColumnDef<ProductView>[] with accessors for name, category, nutrients
// - Use useReactTable with getCoreRowModel + getSortedRowModel
// - Sort state lifted to page and synced with URL/query
```

### Accessibility (a11y)

- Keyboard: `/` focuses search; Arrow keys/Tab navigate rows/actions; Enter opens details (row click navigates).
- Visible focus states; row actions reachable via keyboard.
- Dialogs follow `role="dialog"`, focus trap, labeled title/description; restore focus on close.

### Internationalization (i18n)

- Use `products` namespace. Keys for filters, table headers, actions, states (loading, empty, error), and dialogs reused from the global dialogs plan.

### Performance

- `keepPreviousData` for smooth pagination.
- Memoize rows/cells; key by `id`.
- Avoid re-creating columnDefs; wrap in `useMemo`.

### Testing

- Unit: FiltersBar behaviors (debounce, toggle), RowActionsMenu callbacks.
- Integration: infinite loading, sorting propagation to URL and server, includeArchived behavior, archived styling.
- Error paths: delete 409 → Restrict dialog; network toasts; list preserves inputs on error.

### Known constraints and decisions

- **Uncategorized filter**: PRD requires targeting uncategorized items. Current API lacks an explicit `include_uncategorized` flag. UI will show a synthetic “(uncategorized)” option but will require backend support (e.g., `include_uncategorized=true`) to function; until exposed by backend, hide this option behind a feature flag.
- **Archive visibility**: `includeArchived=false` by default; no “only archived” mode.
- **Mobile vs desktop**: breakpoint-driven switch between table and cards, mirroring the users’ sessions view pattern.
