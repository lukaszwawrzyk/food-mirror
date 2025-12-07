# View Implementation Plan — Recipe Templates List

## 1. Overview

Browse and search recipe templates, optimized for quick planning from the list. The view supports debounced name search, optional allowed-slot context when navigated from the Planner, stable sorting by name (asc), and infinite scrolling with a sentinel and an accessible "Load more" fallback. Each template card presents name, notes excerpt, and nutrients per portion. A contextual "Plan This" action lets users plan a template directly.

## 2. View Routing

- Path: `/recipes/templates`
- Guarding: Protected route (requires authentication), wrapped by the app’s guarded layout.
- Inbound context (optional): `?allowed_slot_id=<MealSlotId>` when linked from the Planner’s slot. Render an applied-filter chip with readable slot name (from prefetched `['mealSlots']`).

## 3. Component Structure

- `TemplatesListPage`
  - `PageHeader` (title, `Create Template` button → `/recipes/templates/new`)
  - `ControlsBar`
    - `SearchBar` (debounced text input, syncs to URL `name`)
    - `SortControl` (fixed Name asc; present for future extensibility)
    - `AppliedFilters` (chip for `allowed_slot_id`, clearable)
    - `RefetchSpinner` (top-right, shows only after first load)
  - `TemplateList`
    - `TemplateCard` × N (name, notes excerpt, `NutrientsSummary`, `PlanThisMenu`)
    - `InfiniteScrollSentinel` + `LoadMoreButton` fallback
  - `EmptyState`, `ErrorState`, `LoadingSkeletons`

## 4. Component Details

### TemplatesListPage

- Description: Top-level container for the list view; manages routing params, queries, and layout.
- Main elements: Header, ControlsBar, TemplateList, states (empty/error/loading), subtle refetch spinner.
- Handled interactions:
  - Read/Write URL search params: `name`, optional `allowed_slot_id`, fixed `sort=name:asc`.
  - Navigate to create detail (`/recipes/templates/new`) and existing detail (`/recipes/templates/:templateId`).
- Validation:
  - Trim `name` input before querying. Accept empty string as no filter.
  - If `allowed_slot_id` not found in `['mealSlots']`, show raw UUID in chip but don’t block fetching.
- Types:
  - Route params: none
  - Search params: `{ name?: string; allowedSlotId?: string; }`
- Props: none

### SearchBar

- Description: Debounced text input bound to `name` search param.
- Main elements: Labelled input, clear button (X), visually hidden description for SR with debounce note.
- Interactions: `onChange` updates local state; debounced effect syncs to URL, invalidates list query.
- Validation: Max length 200; trim whitespace; do not send empty-string value.
- Types: `{ value: string; onChange: (v: string) => void; }`
- Props: `value`, `onChange`, `placeholder`.

### SortControl

- Description: Sorting selector. For MVP, fixed to Name (asc); UI present for extensibility.
- Main elements: Select with one option; disabled other options unless/until added.
- Interactions: No-Op for MVP; still included in layout for consistency.
- Validation: N/A.
- Types: `{ field: 'name'; order: 'asc'; }`
- Props: Optional `onChange`, currently unused.

### AppliedFilters

- Description: Displays active filters as chips; here only `allowed_slot_id` when present.
- Main elements: Chip with slot name; dismiss (clear) button.
- Interactions: Clear chip → remove `allowed_slot_id` from URL → refetch.
- Validation: Slot label resolved from `['mealSlots']` (fallback to UUID if missing).
- Types: `{ allowedSlotId?: string; slotLabel?: string; onClear(): void; }`
- Props: `allowedSlotId`, `slotLabel`, `onClear`.

### TemplateList

- Description: Infinite, paginated list of templates using TanStack Query v5 `useInfiniteQuery` with `keepPreviousData` semantics.
- Main elements: List of `TemplateCard`; sentinel for intersection observer; fallback `LoadMoreButton`.
- Interactions: Sentinel visibility triggers `fetchNextPage`; button click loads next page; keyboard navigation (roving focus) within items.
- Validation: Stable keys `template.templateId`; fetch next page only if `hasNextPage`.
- Types: `RecipeTemplateSearchResult` (items + pagination) per page; flattened `RecipeTemplateListItemViewOutput[]` for render.
- Props: `{ queryKey, filters, onPlanThis(templateId) }`.

### TemplateCard

- Description: Compact card/row with core template info and actions.
- Main elements: Name (click → detail), optional notes excerpt (first 120 chars), `NutrientsSummary` (kcal, protein, fat, carbs), `PlanThisMenu` action.
- Interactions: Click name → navigate to detail; open `PlanThisMenu` → plan.
- Validation: None beyond display formatting; nutrients rounded for UI (no loss of server precision intent).
- Types: `RecipeTemplateListItemViewOutput`.
- Props: `{ template: RecipeTemplateListItemViewOutput; onPlanThis(templateId) }`.

### PlanThisMenu

- Description: Contextual action to plan directly from a template.
- Main elements: Trigger button; popover/dialog with Date picker, Slot select (from `['mealSlots']`), summary text; primary action button.
- Interactions: Submit → `POST /api/eating-plan/from-template`; default participants = all users (from `['users']`); success toast; optional link to open Planner.
- Validation: Date required; Slot required; When no users present, show error with guidance.
- Types: Request `AddMealFromTemplateRequest` (`date`, `slot_id`, `user_ids`, `template_id`, `default_portion?` → default 1.0); Response `EatingPlanEntry[]`.
- Props: `{ templateId: string; onPlanned?: () => void }`.

### RefetchSpinner

- Description: Small spinner in top-right to indicate background refetch after first load.
- Logic: Show when `isFetching && !isLoading` for the list query.

### EmptyState / ErrorState / LoadingSkeletons

- EmptyState: Friendly message when query succeeds with zero results for `name`/filters.
- ErrorState: Error banner with retry button; SSR-friendly and accessible.
- LoadingSkeletons: Shimmer rows on initial load only.

## 5. Types

- API types (from `frontend/src/api/gen/types.gen.ts`):
  - `RecipeTemplateListItemViewOutput`:
    - `templateId: string`
    - `name: string`
    - `notes?: string | null`
    - `nutrientsPerPortion: NutrientsOutput` where `NutrientsOutput` has `kcal`, `protein`, `fat`, `carbs: number`
  - `RecipeTemplateSearchResult`:
    - `items: RecipeTemplateListItemViewOutput[]`
    - `pagination: Pagination` with `{ page: number; pageSize: number; total: number }`
  - `MealSlot`:
    - `{ id: string; name: string; timeOfDay: string }`

- View model types (new, internal to view):
  - `TemplateQueryParams`:
    - `{ name?: string; allowedSlotId?: string; page?: number }`
  - `TemplateListItemVM`:
    - `{ id: string; name: string; notesExcerpt?: string; nutrients: { kcal: number; protein: number; fat: number; carbs: number } }`
  - `InfiniteTemplatesPage`:
    - `{ items: TemplateListItemVM[]; page: number; pageSize: number; total: number }`
  - `PlanThisFormState`:
    - `{ date?: string; slotId?: string; userIds: string[] }`

## 6. State Management

- Query keys:
  - Templates list: `['templates', { name, allowedSlotId, sort: 'name:asc' }]`
  - Meal slots: `['mealSlots']` (prefetched at app shell with long `staleTime`)
  - Users: `['users']` (prefetched; used by `PlanThisMenu`)

- `useInfiniteQuery` for templates:
  - `queryFn`: calls `GET /api/recipe-templates` with `page`, `page_size`, `name?`, `allowed_slot_id?`, `sort_field=name`, `sort_order=asc`.
  - `initialPageParam`: 1
  - `getNextPageParam`: if `last.pagination.page * last.pagination.pageSize < last.pagination.total`, return `last.pagination.page + 1`; else `undefined`.
  - Options: `keepPreviousData: true`, `staleTime: 10_000`, `refetchOnWindowFocus: false`.

- URL search param binding:
  - Local `name` state debounced (300–400ms) → sync to URL → query refetch.
  - On mount, parse URL to seed `name` and `allowed_slot_id`.

- Local UI state:
  - `PlanThisMenu` controlled open/close per `templateId`.
  - Spinner visibility derived from query meta flags.

## 7. API Integration

- List/search templates
  - Endpoint: `GET /api/recipe-templates`
  - Query params: `page`, `page_size`, `name?`, `ingredient_product_ids?` (unused here), `allowed_slot_id?`, `sort_field=name`, `sort_order=asc`
  - Response: `RecipeTemplateSearchResult`
  - Client mapping → `TemplateListItemVM`

- Plan directly from template
  - Endpoint: `POST /api/eating-plan/from-template`
  - Request: `AddMealFromTemplateRequest`
    - `date: string (YYYY-MM-DD)`
    - `slot_id: string`
    - `user_ids: string[]` (defaults to all users from `['users']`)
    - `template_id: string`
    - `default_portion?: number | string` (omit or 1.0)
  - Response: `EatingPlanEntry[]`
  - Success: toast + optional link to Planner; optionally invalidate `['planner', fromDate, toDate]` if Planner is open.

## 8. User Interactions

- Typing in SearchBar → debounce → URL `name` updates → list refetch.
- Clearing SearchBar → removes `name` → list refetch.
- Navigating with optional `allowed_slot_id` → chip visible; clearing chip removes param and refetches.
- Scrolling to sentinel or pressing `Load more` → fetches next page if available.
- Keyboard navigation: roving tabindex across `TemplateCard`s; Enter activates default action (open detail), `m` opens `PlanThisMenu`.
- Clicking `Plan This` → open menu → select date and slot → submit → success toast.

## 9. Conditions and Validation

- Backend query constraints:
  - `page >= 1`, `1 <= page_size <= 100` (use default 20).
  - `name` optional, unaccent/case-insensitive server-side; send trimmed value.
  - `allowed_slot_id` optional; when present, pass-through UUID.
  - Sorting limited to `name` asc for MVP.

- Component-level verification:
  - SearchBar enforces max length and trims whitespace.
  - PlanThis requires date and slot; disable submit until valid.
  - When `users` list empty, disable plan and show guidance.

## 10. Error Handling

- List fetch errors: show `ErrorState` with retry; maintain previous data when available.
- Empty results: `EmptyState` with suggestion text (try different search) and a `Create Template` CTA.
- Plan action errors: show toast with server message; keep menu open for correction.
- Auth errors (401): handled by guarded layout; view redirects to login shell.
- Network latency: keep previous data; show subtle refetch spinner; avoid layout shift.

## 11. Implementation Steps

1. Routing
   - Add `/recipes/templates` route under protected layout; set document title and breadcrumbs.
2. Data hooks
   - Implement `useTemplatesInfiniteQuery(params)` wrapping `useInfiniteQuery` with pagination logic and mapping to `TemplateListItemVM`.
   - Ensure app shell prefetches `['mealSlots']` and `['users']` with long `staleTime`.
3. View shell
   - Build `TemplatesListPage` with `PageHeader`, `ControlsBar`, and placeholders for list/states.
4. ControlsBar
   - Implement `SearchBar` with debounce + URL sync; add `SortControl` (fixed option) and `AppliedFilters` (chip for `allowed_slot_id`).
   - Add `RefetchSpinner` bound to query meta flags (hidden on first load).
5. List and items
   - Implement `TemplateList` rendering flattened pages; add `InfiniteScrollSentinel` using `IntersectionObserver` and an accessible `LoadMoreButton` fallback.
   - Implement `TemplateCard` (name → detail link, notes excerpt, `NutrientsSummary`, `PlanThisMenu`).
6. PlanThisMenu
   - Build popover/dialog with Date picker and Slot select from `['mealSlots']`; default `userIds` to all from `['users']`.
   - Wire `POST /api/eating-plan/from-template`; on success, toast and keep user on list (optional Planner link).
7. States & a11y
   - Implement `LoadingSkeletons`, `EmptyState`, `ErrorState`; add roving tabindex, ARIA labels, and keyboard shortcuts.
8. QA & polish
   - Verify infinite scroll, empty/error states, and chip labeling for slot filter.
   - Confirm types match generated API types; clamp nutrient display precision.
9. Documentation
   - Inline JSDoc for hooks and components; update UI architecture doc references if needed.
