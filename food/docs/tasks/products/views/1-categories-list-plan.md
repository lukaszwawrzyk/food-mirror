## Categories List & CRUD — Implementation Plan

### Scope and route

- **Path**: `products/categories`
- **Purpose**: Manage categories (create, rename, delete) and see product counts.
- **Backend alignment**:
  - List: GET `/api/products/categories` supports `page`, `page_size`, `query`, `with_counts` (backend default True).
  - Read one (preflight delete): GET `/api/products/categories/{category_id}?with_counts=true`.
  - Create: POST `/api/products/categories`.
  - Update: PATCH `/api/products/categories/{category_id}`.
  - Delete: DELETE `/api/products/categories/{category_id}`.
  - Sort: Backend fixes sort to name asc; UI reflects name-asc only (no toggle for MVP).

### Files and structure (frontend)

- `frontend/src/features/product_categories/routes/CategoriesPage.tsx` (page route)
- `frontend/src/features/product_categories/components/CategoriesTable.tsx`
- `frontend/src/features/product_categories/components/EditableCell.tsx`
- `frontend/src/features/product_categories/components/AddCategoryRow.tsx`
- `frontend/src/features/product_categories/components/CategoryDeleteDialog.tsx`
- `frontend/src/features/product_categories/hooks/categories.queries.ts`
- `frontend/src/features/product_categories/services/categories.api.ts`
- `frontend/src/features/product_categories/utils/nameNormalization.ts`
- `frontend/src/shared/components/feedback/InfiniteLoader.tsx` (shared component)

### API and types

- Use generated types from `frontend/src/api/gen/types.gen.ts`:
  - `Paginated_ProductCategoryView_`
  - `ProductCategoryView`
  - `CreateProductCategoryRequest`
  - `UpdateProductCategoryRequest`
- `ProductCategoryView` fields: `id: string`, `name: string`, `productCount?: number | null`.
- List query params: `page`, `page_size`, `query`, `with_counts=true`.
- Preflight delete: read category with `with_counts=true` for up-to-date `productCount`.

### TanStack Query hooks

- Query keys:
  - `['categories', { pageSize, query }]` (infinite query)
  - `['category', id, { withCounts: true }]`
- Mutations invalidate `['categories']` on success.
- **Infinite scroll**: Use `useInfiniteQuery` with `keepPreviousData` (via `placeholderData`) to preserve old data during fetch.
- Legacy `useCategoriesList` hook retained for other consumers (e.g., product filters).

```ts
// frontend/src/features/product_categories/hooks/categories.queries.ts
import {
  keepPreviousData,
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/categories.api";
import type {
  PaginatedProductCategoryView,
  ProductCategoryView,
  CreateProductCategoryRequest,
  UpdateProductCategoryRequest,
} from "../../../api/gen/types.gen";

// Legacy hook for other consumers (e.g., product filters)
export function useCategoriesList(params: {
  page: number;
  pageSize: number;
  query?: string | null;
}) {
  return useQuery({
    queryKey: ["categories", params],
    queryFn: () => listCategories({ ...params, withCounts: true }),
    staleTime: 30_000,
  });
}

// Infinite scroll hook for categories page
export function useCategoriesInfinite(params: {
  pageSize: number;
  query?: string | null;
}) {
  return useInfiniteQuery<
    PaginatedProductCategoryView,
    Error,
    InfiniteData<PaginatedProductCategoryView, number>,
    ['categories', typeof params],
    number
  >({
    queryKey: ['categories', params],
    queryFn: ({ pageParam }) =>
      listCategories({
        page: typeof pageParam === 'number' ? pageParam : 1,
        pageSize: params.pageSize,
        query: params.query ?? undefined,
        withCounts: true,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const { page, pageSize, total } = lastPage.pagination;
      const loaded = page * pageSize;
      return loaded < total ? page + 1 : undefined;
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useCategoryById(id: string, withCounts = true) {
  return useQuery({
    queryKey: ["category", id, { withCounts }],
    queryFn: () => getCategory(id, { withCounts }),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProductCategoryRequest) => createCategory(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; body: UpdateProductCategoryRequest }) =>
      updateCategory(args.id, args.body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
  });
}
```

### API client wrappers

```ts
// frontend/src/features/product_categories/services/categories.api.ts
import { client } from "@/api/gen/client.gen";
import type {
  Paginated_ProductCategoryView_,
  ProductCategoryView,
  CreateProductCategoryRequest,
  UpdateProductCategoryRequest,
} from "@/api/gen/types.gen";

export async function listCategories(params: {
  page: number;
  pageSize: number;
  query?: string | null;
  withCounts?: boolean;
}): Promise<Paginated_ProductCategoryView_> {
  const { page, pageSize, query, withCounts } = params;
  const res = await client.GET("/api/products/categories", {
    params: {
      query: {
        page,
        page_size: pageSize,
        query,
        with_counts: withCounts ?? true,
      },
    },
  });
  return res.data!;
}

export async function getCategory(
  id: string,
  opts?: { withCounts?: boolean }
): Promise<ProductCategoryView> {
  const res = await client.GET("/api/products/categories/{category_id}", {
    params: {
      path: { category_id: id },
      query: { with_counts: opts?.withCounts ?? true },
    },
  });
  return res.data!;
}

export async function createCategory(
  body: CreateProductCategoryRequest
): Promise<ProductCategoryView> {
  const res = await client.POST("/api/products/categories", { body });
  return res.data!;
}

export async function updateCategory(
  id: string,
  body: UpdateProductCategoryRequest
): Promise<ProductCategoryView> {
  const res = await client.PATCH("/api/products/categories/{category_id}", {
    params: { path: { category_id: id } },
    body,
  });
  return res.data!;
}

export async function deleteCategory(id: string): Promise<void> {
  await client.DELETE("/api/products/categories/{category_id}", {
    params: { path: { category_id: id } },
  });
}
```

### Name normalization utility (UI-only)

- Use for duplicate checks and no-op detection; keep visible value case-preserving.

```ts
// frontend/src/features/product_categories/utils/nameNormalization.ts

export function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeForCompare(value: string): string {
  return collapseWhitespace(value).toLowerCase();
}
```

### Page and state flow

- `CategoriesPage.tsx` holds `query` state (debounced 300 ms).
- Uses `useCategoriesInfinite({ pageSize: 50, query })` for infinite scroll.
- Flattens `categoriesData.pages` to single array of items.
- Delayed spinner (500 ms) shows while fetching, preserving previous data.
- Render `AddCategoryRow`, `CategoriesTable`, `InfiniteLoader` (shared component from `shared/components/feedback`).

```tsx
// frontend/src/features/product_categories/routes/CategoriesPage.tsx
export default function CategoriesPage() {
  // state: searchInput, debouncedQuery, isSpinnerVisible
  // useCategoriesInfinite({ pageSize: 50, query: debouncedQuery })
  // categories = pages.flatMap(page => page.items)
  // render SearchInput, AddCategoryRow, delayed spinner, CategoriesTable, InfiniteLoader
  return null;
}
```

### Components and behaviors

- **SearchInput** (debounced)
  - Props: `value`, `onChange`, `placeholder`, debounce 300 ms; Enter triggers immediate search; Escape clears.
- **AddCategoryRow**
  - Inline row above table: input + "Add".
  - On submit: collapse whitespace; block empty; client-side duplicate check by normalized compare; call create; on success clear and focus input; toast "Created".
  - Errors: 409 → inline duplicate error; others → toast.
- **CategoriesTable**
  - Columns: Name (EditableCell), Product count, Delete action.
  - Optional props: `isLoading?: boolean`, `isFetching?: boolean` (default false).
  - Shows delayed spinner (500ms) in top-right corner while `isFetching && !isLoading`.
  - Sort indicator: Name asc only (no toggle in MVP).
  - States: loading skeletons; empty states for no results.
- **EditableCell**
  - Click (or affordance) to edit; Enter save, Escape cancel, blur save; disable while saving.
  - Validation: collapse whitespace; no-op if normalized unchanged; block if normalized collides; inline error.
  - Success: toast "Saved"; exit edit mode, keep focus management.
- **CategoryDeleteDialog**
  - Open → fetch `productCount` via read-one with `with_counts=true`.
  - Copy: if `productCount > 0`, warn about detachment to "(uncategorized)"; else generic confirm.
  - Confirm → delete; on success close and toast "Deleted".
- **InfiniteLoader** (shared component: `shared/components/feedback/InfiniteLoader.tsx`)
  - Props: `hasNextPage`, `isFetchingNextPage`, `onLoadMore`, `loadingKey`, `loadMoreKey`.
  - Auto-loads on scroll (IntersectionObserver with 200px margin).
  - Shows manual "Load more" button as fallback.
  - Translation keys: `productCategories.list.loader.loading`, `productCategories.list.loader.loadMore`.

### Infinite scroll (replaces pagination)

- Use `useInfiniteQuery` with fixed `pageSize: 50`.
- Flatten pages: `categories = categoriesData.pages.flatMap(page => page.items)`.
- `getNextPageParam` calculates if more pages exist based on `loaded < total`.
- `InfiniteLoader` component handles scroll detection and "Load more" button.
- No page size selector or pagination controls in UI.

### Search behavior

- Debounced input; backend handles case/space/diacritics-insensitive matching.
- Do not alter query text; only normalize in client for duplicate checks.

### Error handling and edge cases

- Duplicate create/rename: prefer server truth; surface 409 inline.
- Validation: mirror server 1–140 char post-collapse; rely on backend enforcement.
- Network errors: toast; keep inputs and edit mode.
- Preflight failures on delete: show fallback confirmation without count or allow retry.

### Accessibility (a11y)

- Keyboard: Tab order search → add → table; EditableCell Enter/Escape; announce errors with `aria-live="polite"`.
- Dialog: `role="dialog"`, `aria-modal="true"`, labeled title, focus trap; restore focus to trigger on close.
- Focus: after create focus input; after rename keep focus on cell; after delete move to next row or header if empty.

### Internationalization (i18n)

- All strings through existing translations; pluralization-friendly copy for counts.
- Required translation keys for infinite scroll:
  - `productCategories.list.loader.loading` - "Loading more categories…"
  - `productCategories.list.loader.loadMore` - "Load more"
  - `productCategories.list.states.loading` - "Loading categories…"
- Keys available in both English (`en.ts`) and Polish (`pl.ts`).

### Performance

- `placeholderData: keepPreviousData` for smooth infinite scroll transitions; `staleTime` 30s.
- Delayed spinner (500ms) prevents flickering on fast fetches.
- Memoize rows and cells; key by `id`.
- Categories array memoized via `useMemo` from pages flatten.

### Testing

- Unit: `nameNormalization` utils; `EditableCell` interactions; `AddCategoryRow` duplicate checks.
- Integration: page fetch & render, infinite scroll, search debounce, delete preflight paths.
- E2E (per `docs/rules/e2e.md`): create appears in list; rename persists and order remains asc; delete shows warning when products exist and refreshes list; scroll loads more categories.

### Known constraints and decisions

- Sort: name asc only until backend exposes sort/order for categories.
- Counts: rely on `with_counts=true` in list and preflight GET in dialog.
- Duplicate detection: client is UX sugar; backend is source of truth.
