# View Implementation Plan Shopping — Latest List

## 1. Overview

- Purpose: Display the latest calculated shopping list for the most recent planned period, reflecting meal-plan aggregation plus user deltas. Provide quick “bought” toggles, access to create/add/detail flows, and management actions (reset, delete).
- Key content: Date range header, categorized items with sticky headers, inline bought toggle, edited (overridden) indicator, collapsible “Purchased” section, and an empty state with CTA to create a list.
- Accessibility and UX: Keyboard navigation (Up/Down to move, Space to toggle, Enter to open detail), screen reader announcements for overridden/bought states, immediate sinking of toggled items into Purchased section (collapsed by default).

## 2. View Routing

- Route: `/shopping`
- Router: TanStack Router file route via `createFileRoute('/shopping')` → component `ShoppingLatestListPage`.
- Guards: Requires authenticated session (use existing auth guard pattern used in other protected routes).

## 3. Component Structure

- Page: `ShoppingLatestListPage`
- Header: `ShoppingHeader` (date range + kebab actions: Reset, Delete)
- Add control: `AddItemControl` (combobox-with-create entry point; navigates to add flow)
- List container: `CategoryGroups` (renders multiple `CategoryGroup`)
- Group: `CategoryGroup` (sticky header + list of `ItemRow`)
- Item: `ItemRow` (name, quantity, overridden badge, checkbox toggle, detail affordance)
- Purchased: `PurchasedSection` (collapsible; contains bought items grouped flat)
- Zero state: `ShoppingEmptyState` (CTA to create latest list)

## 4. Component Details

### ShoppingLatestListPage

- Component description: Top-level page that loads data, splits items into active vs purchased, renders header, add control, groups, and purchased section or empty state.
- Main elements: `Page`, `PageHeader`, `ShoppingHeader`, `AddItemControl`, `CategoryGroups`, `PurchasedSection`, fallback `ShoppingEmptyState`.
- Handled interactions: Initial data fetch; keyboard focus ring scope; refresh after mutations; navigation to detail/add.
- Handled validation: Ensures data shape; handles `null` list by showing empty state; guards mutations when no list exists.
- Types: `ShoppingListViewOutput`, `ShoppingListVM` (custom), `ItemVM`, `CategoryGroupVM`.
- Props: none (page-level; receives nothing from parent).

### ShoppingHeader

- Component description: Displays date range and contextual actions in a kebab menu.
- Main elements: `PageHeader` with title “Shopping — {start} → {end}”, `DropdownMenu` with actions; uses `HStack` for layout.
- Handled interactions: “Reset List” (confirm → POST reset), “Delete List” (confirm → DELETE latest).
- Handled validation: Disable actions while pending; show confirmation dialogs with explicit warnings.
- Types: `DateRange` (from API), `HeaderActionsVM` (pending flags, enabled states).
- Props: `{ dateRange: DateRange; onReset(): void; onDelete(): void; pending: { reset: boolean; del: boolean } }`.

### AddItemControl

- Component description: Entry point to add items (combobox-with-create). For this view, it navigates to the dedicated Add Item flow (view 2) to handle quantity and creation; optional inline quick-add can be added later.
- Main elements: `Command` + `Popover` or a simple `Button` that routes to `/shopping/add`.
- Handled interactions: Open add flow; optionally accept text to create uncatalogued item.
- Handled validation: Only enabled when a latest list exists.
- Types: none specific for navigation; for future inline add: `AddItemRequest`.
- Props: `{ disabled?: boolean }`.

### CategoryGroups

- Component description: Renders all non-bought items grouped by category in display order; delegates group details.
- Main elements: container `<section>` with a list of `CategoryGroup` children.
- Handled interactions: None directly.
- Handled validation: Ensures stable keys; empty guard.
- Types: `CategoryGroupVM[]`.
- Props: `{ groups: CategoryGroupVM[]; onOpenDetail(id: ItemIdVM): void; onToggleBought(id: ItemIdVM, next: boolean): void }`.

### CategoryGroup

- Component description: Category header with sticky positioning and item list.
- Main elements: sticky header (`div.sticky.top-0.bg-background`), items list (`ul` of `ItemRow`).
- Handled interactions: Delegates item row events upward.
- Handled validation: N/A.
- Types: `CategoryGroupVM`.
- Props: `{ group: CategoryGroupVM; onOpenDetail(id: ItemIdVM): void; onToggleBought(id: ItemIdVM, next: boolean): void }`.

### ItemRow

- Component description: Interactive list row for a single item with bought toggle, name, quantity, overridden badge, and a “details” affordance.
- Main elements: `ListItemCard interactive` containing: left `Checkbox` (bought), main label (name), sublabel (formatted grams), right “Edited” badge if overridden, and chevron or button for detail.
- Handled interactions: Click/Space on checkbox toggles bought; Enter on row opens detail; Up/Down moves focus via roving tabindex.
- Handled validation: Prevent toggling while mutation pending for this item; aria-checked reflects checkbox; sr-only text announces “overridden” and “bought” states.
- Types: `ItemVM`, `ItemIdVM`.
- Props: `{ item: ItemVM; onToggleBought(id: ItemIdVM, next: boolean): void; onOpenDetail(id: ItemIdVM): void; pending?: boolean }`.

### PurchasedSection

- Component description: Collapsible section listing bought items, collapsed by default; items sink here immediately after toggle.
- Main elements: `Collapsible` header showing count; content as `ul` of compact `ItemRow` or non-interactive rows (with unchecked disabled checkbox to “unbuy”).
- Handled interactions: Expand/collapse; toggling to unmark as bought moves item back to its category.
- Handled validation: Respect keyboard and screen reader expectations (`aria-expanded`, focus management on toggle moves item and preserves navigability).
- Types: `ItemVM[]`.
- Props: `{ items: ItemVM[]; onToggleBought(id: ItemIdVM, next: boolean): void }`.

### ShoppingEmptyState

- Component description: Empty state for “no latest list yet”. Offers CTA to create the latest list for the most recent planned period.
- Main elements: `EmptyStateCard` with message and `Button` “Create latest list”.
- Handled interactions: Click → create list flow; on success, navigate back/stay and refresh list.
- Handled validation: If no eating plan exists (no date range), link to Planner.
- Types: `DateRange` (computed from eating plan) for create request.
- Props: `{ onCreate(dateRange: DateRange): void; dateRange?: DateRange | null; }`.

## 5. Types

- API DTOs (generated):
  - `ShoppingListViewOutput` → server view of the list.
  - `DateRange` → `{ startDate: string; endDate: string }`.
  - `ShoppingListCategoryViewOutput`, `ShoppingListItemViewOutput`, `ProductShoppingListItem`, `UncataloguedShoppingListItem`, `MassOutput`.
  - Mutations: `ChangeItemBoughtStatusRequest`, `ResetShoppingListApiShoppingLatestResetPostData`, `DeleteShoppingListApiShoppingLatestDeleteData`, `CreateShoppingListRequest` (for empty state), optional `AddItemRequest` (forward link or future inline add).

- ViewModels (custom):
  - `ItemIdVM` (discriminated union; serializable):
    - `{ type: 'product'; productId: string } | { type: 'uncatalogued'; rawText: string }`.
  - `ItemVM`:
    - `id: ItemIdVM`
    - `name: string`
    - `grams: string` (formatted from `MassOutput`)
    - `isBought: boolean`
    - `isOverridden: boolean`
    - `sources: { recipeName: string; plannedDate: string; grams: string }[]`
    - Derived A11y fields: `ariaLabel: string` (e.g., “Milk, 750 grams, overridden”)
  - `CategoryGroupVM`:
    - `categoryId?: string | null` (missing → Other)
    - `categoryName: string` (fallback “Other”)
    - `items: ItemVM[]`
  - `ShoppingListVM`:
    - `dateRange: DateRange`
    - `groups: CategoryGroupVM[]` (only non-bought items)
    - `purchased: ItemVM[]` (flattened items with `isBought: true`)

- Helpers:
  - `serializeShoppingItemId(id: ItemIdVM): string` and `parseShoppingItemId(s: string): ItemIdVM` (for routing to details view).
  - `formatMass(m: MassOutput): string` → e.g., “125 g”.

## 6. State Management

- Async state via TanStack Query.
- Queries:
  - `useShoppingLatestListQuery()`
    - key: `['shopping', 'latest']`
    - fetcher: `getShoppingListApiShoppingLatestGet`
    - returns `ShoppingListVM | null` (map server → VM, split purchased items)
    - `staleTime: 30_000`, `gcTime: default`
  - `useEatingPlanRangeQuery()` (for empty state create CTA)
    - key: `['planner', 'range']`
    - fetcher: `getEatingPlanApiEatingPlanGet`, map to `{ startDate, endDate }` by min/max of returned days

- Mutations:
  - `useToggleBoughtMutation()` → `changeItemBoughtStatusApiShoppingLatestItemsBoughtPost`
    - Payload: `{ id, isBought: boolean }`
    - Optimistic update: onMutate, update cached `['shopping','latest']` → move item between `groups` and `purchased` while preserving group membership for un-bought.
    - On error: revert cache, show toast; on success: optional refetch or keep optimistic.
  - `useResetListMutation()` → `resetShoppingListApiShoppingLatestResetPost`
    - On success: invalidate `['shopping','latest']`, toast success.
  - `useDeleteListMutation()` → `deleteShoppingListApiShoppingLatestDelete`
    - On success: invalidate `['shopping','latest']` (will become null), toast success.
  - `useCreateLatestListMutation()` → `createShoppingListApiShoppingPost`
    - Variables: `{ dateRange, carryOverUnpurchased?: boolean }`
    - On success: invalidate `['shopping','latest']`.

- Local UI state:
  - `activeIndex` for roving tabindex across visible non-bought items (maintained per group or global list order).
  - `purchasedOpen` boolean (default false).
  - Pending flags per mutation (reset/delete/toggle) surfaced to components.

## 7. API Integration

- Get latest list:
  - SDK: `getShoppingListApiShoppingLatestGet({ throwOnError: true })`
  - Response: `200 → ShoppingListViewOutput | null`
  - Map to `ShoppingListVM`.

- Toggle bought:
  - SDK: `changeItemBoughtStatusApiShoppingLatestItemsBoughtPost({ body: { id, isBought }, throwOnError: true })`
  - Request: `ChangeItemBoughtStatusRequest`
  - Response: `204`

- Reset current list:
  - SDK: `resetShoppingListApiShoppingLatestResetPost({ throwOnError: true })`
  - Response: `204`

- Delete latest list:
  - SDK: `deleteShoppingListApiShoppingLatestDelete({ throwOnError: true })`
  - Response: `204`

- Create latest list (empty state CTA):
  - SDK: `createShoppingListApiShoppingPost({ body: { dateRange, carryOverUnpurchased }, throwOnError: true })`
  - Response: `204`

- Optional add item entry point (navigational in this view):
  - Target: `/shopping/add` (handled in Add Item view).

## 8. User Interactions

- Load page: Fetch latest list; if null, render `ShoppingEmptyState`.
- Header actions:
  - Reset → confirm dialog → POST reset → invalidate list → toast.
  - Delete → confirm dialog → DELETE → invalidate list (now empty state) → toast.
- Add item:
  - Open Add flow via button/combobox; on success (in add view), return and refetch.
- Toggle bought (checkbox or Space):
  - Optimistically move item to Purchased; collapse section remains collapsed; count updates; announce via `aria-live`.
  - Unchecking from Purchased moves back to its original category group.
- Keyboard navigation:
  - Up/Down moves focus across item rows; Enter opens detail; Space toggles bought.
- Open detail:
  - Click row or press Enter → navigate to item detail route (e.g., `/shopping/items/$id`) using `serializeShoppingItemId`.

## 9. Conditions and Validation

- List existence:
  - `GET /api/shopping/latest` returns `null` → show empty state; disable header/add controls.
- Toggle bought request validity:
  - Ensure `id` matches item `id` from the list; prevent duplicate in-flight toggles per item; disable checkbox while pending.
- Reset/Delete availability:
  - Only visible/enabled when latest list exists. Confirm dialogs must state destructive outcome.
- Create list prerequisites:
  - Compute date range from eating plan; if no entries, navigate to Planner to create a plan.
- A11y validation:
  - Checkbox `aria-checked` mirrors state; rows have `tabIndex` per roving tabindex; screen reader text includes “overridden” when applicable.

## 10. Error Handling

- Network/API failures:
  - Use `useApiErrorToast` to show translated or generic errors.
- Toggle bought error:
  - Revert optimistic update; restore item to original section; focus remains on the same row.
- Reset/Delete errors:
  - Keep dialogs closed after attempt; show toast; re-enable actions.
- Create list errors:
  - Show toast; keep empty state visible; allow retry.
- Auth errors (401):
  - Global auth layer handles; route guard redirects to login per existing patterns.

## 11. Implementation Steps

1. Add route `frontend/src/routes/shopping.tsx` with `createFileRoute('/shopping')` rendering `ShoppingLatestListPage`.
2. Create feature slice `frontend/src/features/shopping/latest/` with components: `ShoppingLatestListPage`, `ShoppingHeader`, `AddItemControl`, `CategoryGroups`, `CategoryGroup`, `ItemRow`, `PurchasedSection`, `ShoppingEmptyState`.
3. Add service wrappers `frontend/src/features/shopping/services/shopping.api.ts` (wrap SDK calls) and queries `shopping.queries.ts` (`useShoppingLatestListQuery`, mutations as above) with query keys `['shopping','latest']`.
4. Build ViewModel mappers and helpers (`formatMass`, `serializeShoppingItemId`/`parseShoppingItemId`) in `frontend/src/features/shopping/shared/`.
5. Implement `ShoppingLatestListPage`: fetch, split into groups vs purchased, wire header/add controls, render groups and purchased section; include loading and error states.
6. Implement `ItemRow` with keyboard and a11y patterns: roving tabindex, Space toggles via mutation, Enter navigates to detail.
7. Implement `ShoppingHeader` with date range formatting and `DropdownMenu`; wire reset/delete with confirm dialogs (`ConfirmDialog`).
8. Implement `PurchasedSection` as `Collapsible` (default collapsed) with count badge; allow unchecking to move item back.
9. Implement `ShoppingEmptyState`: compute date range via `useEatingPlanRangeQuery()`, show create CTA; on success, refetch list.
10. Add toasts for success and error paths; ensure disabled states during pending mutations.
11. Verify accessibility: labels, focus order, `aria-live` announcements on move to Purchased, sticky headers not obscuring focused rows.
12. Wire navigation to Add Item (`/shopping/add`) and Item Detail (`/shopping/items/$id`) routes as placeholders if not yet implemented.
