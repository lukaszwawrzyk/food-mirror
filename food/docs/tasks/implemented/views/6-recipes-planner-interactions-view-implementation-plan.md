# View Implementation Plan – Planner Interactions + Recipe Detail (materialized) + Ad‑hoc

## 1. Overview

This milestone extends the Planner with interactive operations and a focused materialized Recipe detail view. Users can: adjust individual portions inline (optimistic), split a single participant out of a shared meal, remove a participant’s entry, delete an entire shared meal group, add an ad‑hoc meal, and optionally open/edit a materialized recipe. All actions integrate with existing backend endpoints, use concise toasts and a polite live region for feedback, and respect route guards and accessibility.

## 2. View Routing

- Planner page: `/planner?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD`
- Optional recipe detail route: `/recipes/:recipeId`
- Unified Meal Editor remains contextual to Planner (modal/drawer). Ad‑hoc creation is added under an “Ad‑hoc” tab.

## 3. Component Structure

- PlannerPage
  - WeekHeader
  - PlannerGrid (ARIA grid)
    - DayColumn × SlotSection
      - GroupedMealCard
        - OriginBadge
        - NutrientsSummary
        - ParticipantList
          - ParticipantRow × N
            - PortionInlineEditor
            - ParticipantMenu (Split, Remove)
        - ActionsMenu (Delete group)
  - UnifiedMealEditor (Modal/Drawer)
    - Tabs: Template | Ad‑hoc
    - ParticipantsPanel
    - IngredientEditor
- RecipeDetailPage (optional deep-link)
  - RecipeForm (view==edit) → Name, Notes, IngredientEditor, NutrientsSummary, OriginBadge

## 4. Component Details

### PortionInlineEditor

- Component description: Inline numeric editor for a participant’s `portion`. Submits on blur or Enter, with optimistic PATCH and rollback on error.
- Main elements: labeled numeric/text input, visually minimal; spinner state while saving.
- Handled interactions:
  - Change: local state only (formatted decimal string).
  - Submit (blur/Enter): validates > 0; triggers mutation; optimistic cache update.
  - Escape: revert to last committed value.
- Validation conditions:
  - Portion must be a positive decimal; clamp display precision (e.g., 2–3 dp) without affecting server precision.
  - Reject empty/NaN; show inline error; do not call API.
- Types:
  - Request: `AdjustPortionRequest` from `frontend/src/api/gen/types.gen.ts` `{ newPortion: number | string }`.
  - Response: `EatingPlanEntry`.
- Props:
  - `entryId: string`
  - `initialPortion: string | number`
  - `onSaved?(newPortion: string | number): void`
  - `onError?(message: string): void`

### ParticipantMenu

- Component description: Context menu per participant with actions Split and Remove. Emits toasts and invalidates Planner on success.
- Main elements: trigger button (ellipsis), dropdown menu with two items.
- Handled interactions:
  - Split → `POST /api/eating-plan/entries/{entry_id}/split`
  - Remove → `DELETE /api/eating-plan/entries/{entry_id}`
  - Both show success/failure toasts; disable during in-flight.
- Validation conditions: none client-side; guard with confirm only where destructive (Remove: no confirm; Split: no confirm per UX plan).
- Types:
  - Split response: `EatingPlanEntry`.
  - Remove response: `204 No Content`.
- Props:
  - `entryId: string`
  - `userName: string` (for menu copy and toasts)
  - `onCompleted?(action: 'split' | 'remove'): void`

### GroupedMealCard + ActionsMenu

- Component description: Card for a shared meal (`GroupedMealViewOutput`). Shows recipe name, origin badge, aggregated nutrients, participants. Contains card-level ActionsMenu with “Delete group”, and an affordance to open Recipe detail.
- Main elements: header (recipe name + OriginBadge + actions), body (NutrientsSummary + ParticipantList).
- Handled interactions:
  - Delete group → confirm, then `DELETE /api/eating-plan/meals/{recipe_id}`.
  - Open Recipe detail → navigate to `/recipes/:recipeId`.
- Validation conditions:
  - Confirm dialog before group delete.
- Types:
  - Input: `GroupedMealViewOutput` with `participants: ParticipantViewOutput[]`.
  - Delete response: `204 No Content`.
- Props:
  - `group: GroupedMealViewOutput`
  - `onDeleted?(recipeId: string): void`
  - `onOpenDetail?(recipeId: string): void`

### RecipeDetailPage → RecipeForm

- Component description: Optional deep-link page to view/edit a materialized `Recipe`. Changes affect all participants of that shared meal.
- Main elements: Name, Notes, IngredientEditor, NutrientsSummary, OriginBadge, Save/Cancel.
- Handled interactions:
  - Load detail → `GET /api/recipes/{recipe_id}`.
  - Save edits → `PATCH /api/recipes/{recipe_id}` with partial fields; refresh Planner week minimally if visible.
- Validation conditions:
  - Name required (≥1 char).
  - Ingredient lines must have valid `productId` and `grams > 0`.
- Types:
  - Request: `EditRecipeRequest`.
  - Response: `RecipeDetailView`.
- Props: driven by router; no external props.

### UnifiedMealEditor (Ad‑hoc tab only in this milestone)

- Component description: Add a meal ad‑hoc for multiple users; creates a shared `Recipe` and entries.
- Main elements: DateSlotContextBar, ParticipantsPanel (defaults to all users), IngredientEditor, Name/Notes, Save/Cancel.
- Handled interactions:
  - Save → `POST /api/eating-plan/ad-hoc`.
  - On success: toast; invalidate current Planner week; close modal.
- Validation conditions:
  - Name required.
  - At least one participant.
  - Each ingredient grams > 0.
- Types:
  - Request: `AddAdHocMealRequest`.
  - Response: `EatingPlanEntry[]`.
- Props: contextual to Planner (date, slot prefilled).

## 5. Types

Use generated OpenAPI types from `frontend/src/api/gen/types.gen.ts` and define minimal ViewModels for UI state.

- API DTOs (imported):
  - `AdjustPortionRequest`, `EatingPlanEntry`, `GroupedMealViewOutput`, `ParticipantViewOutput`, `RecipeDetailView`, `EditRecipeRequest`, `AddAdHocMealRequest`, `UserView`.

- ViewModels (new, frontend-only):
  - `ParticipantItemVM`:
    - `entryId: string`
    - `user: UserView`
    - `portionDisplay: string` (locale-formatted)
    - `portionNumeric?: number` (parsed for editing)
    - `isSaving: boolean`
    - `error?: string`
  - `GroupedMealCardVM`:
    - `recipeId: string`
    - `recipeName: string`
    - `participants: ParticipantItemVM[]`
    - `nutrientsForGroup?: NutrientsOutput`
  - `RecipeFormValues`:
    - `name: string`
    - `notes?: string`
    - `ingredients: { productId: string; grams: string }[]`
  - `AdHocEditorFormValues`:
    - `date: string`
    - `slotId: string`
    - `userIds: string[]`
    - `name: string`
    - `notes?: string`
    - `ingredients: { productId: string; grams: string }[]`
    - `defaultPortion?: string | number` (omitted or 1.0 by default)

## 6. State Management

- Queries (TanStack Query 5):
  - `['planner', fromDate, toDate]` → `EatingPlanView`.
  - `['recipe', recipeId]` → `RecipeDetailView`.
  - `['users']` → `UserView[]` (prefetched, long `staleTime`).
  - `['mealSlots']` → `MealSlot[]` (prefetched, long `staleTime`).

- Mutations:
  - Adjust portion (optimistic): `PATCH /api/eating-plan/entries/{entry_id}/portion`.
    - onMutate: cancel `['planner', from, to]`, snapshot previous; shallow update participant `portion` for the `entryId`; optionally clear nutrients to avoid lying; set saving flag.
    - onError: rollback snapshot; show error toast; announce via live region.
    - onSuccess: either merge returned `EatingPlanEntry` or invalidate `['planner', from, to]` for server-truth.
  - Split entry: `POST /api/eating-plan/entries/{entry_id}/split` → invalidate `['planner', from, to]`; toast “Split for {name}”.
  - Remove entry: `DELETE /api/eating-plan/entries/{entry_id}` → invalidate `['planner', from, to]`; toast.
  - Delete group: `DELETE /api/eating-plan/meals/{recipe_id}` (with confirm) → invalidate; toast.
  - Edit recipe: `PATCH /api/recipes/{recipe_id}` → update `['recipe', id]` from response; invalidate current `['planner', from, to]` if visible.
  - Add ad‑hoc: `POST /api/eating-plan/ad-hoc` → invalidate current `['planner', from, to]`; toast.

- Local state:
  - `PortionInlineEditor`: input value, dirty flag, isSaving.
  - UnifiedMealEditor (Ad‑hoc): controlled form values, validation errors.
  - Confirm dialog open state for group delete.

- Custom hooks (optional):
  - `usePortionMutation(entryId, fromDate, toDate)` encapsulates optimistic logic and validation.
  - `useParticipantActions(fromDate, toDate)` exposes `split`, `remove` with toasts and invalidation.
  - `useGroupDelete(fromDate, toDate)` handles confirm flow and deletion.
  - `useRecipeDetail(recipeId)` wraps query + save.

## 7. API Integration

- Adjust portion
  - Endpoint: `PATCH /api/eating-plan/entries/{entry_id}/portion`
  - Request: `AdjustPortionRequest` `{ newPortion: number | string }`
  - Response: `EatingPlanEntry`

- Split meal for a single user
  - Endpoint: `POST /api/eating-plan/entries/{entry_id}/split`
  - Request: none
  - Response: `EatingPlanEntry` (entry re-pointed to new `recipeId`)

- Remove single entry
  - Endpoint: `DELETE /api/eating-plan/entries/{entry_id}`
  - Response: `204 No Content`

- Delete an entire shared meal
  - Endpoint: `DELETE /api/eating-plan/meals/{recipe_id}`
  - Response: `204 No Content`

- Recipe detail/edit
  - GET `/_api/recipes/{recipe_id}_` → `RecipeDetailView`
  - PATCH `/_api/recipes/{recipe_id}_` with `EditRecipeRequest` → `RecipeDetailView`

- Ad‑hoc add
  - Endpoint: `POST /api/eating-plan/ad-hoc`
  - Request: `AddAdHocMealRequest` `{ date, slotId, userIds, name, notes?, ingredients, defaultPortion? }`
  - Response: `EatingPlanEntry[]`

- Reference data (prefetch)
  - `GET /api/users` → `UserView[]`
  - `GET /api/meal-slots` → `MealSlot[]`

All endpoints require authentication; rely on existing guarded layout and 401 handling.

## 8. User Interactions

- Adjust Individual Portions (US-108):
  - User edits portion inline; on blur/Enter, optimistic update, then server PATCH. On failure, rollback and toast.
- Split a Meal for a Single User (US-110):
  - From ParticipantMenu → Split; server clones recipe and updates entry; UI refetches Planner; toast.
- Remove a Single Entry:
  - From ParticipantMenu → Remove; immediate DELETE; UI refetches; toast.
- Delete an Entire Shared Meal (US-111):
  - From ActionsMenu → Delete; confirm; DELETE group; UI refetches; toast.
- Edit a Shared Meal (US-109):
  - Open Recipe detail; edit form; PATCH; toast; UI refreshes group in Planner if visible.
- Add Ad‑hoc Meal:
  - From Add button (existing editor) → Ad‑hoc tab; fill form; POST; UI refetches; toast.

## 9. Conditions and Validation

- PortionInlineEditor
  - Portion must be > 0 (decimal). Reject empty/invalid input.
  - Localized decimal parsing/formatting on input.
- ParticipantMenu
  - No client validation; ensure disabled state during requests.
- Group delete
  - Confirm dialog required; cancel is safe.
- RecipeForm
  - Name required; ingredients must have valid `productId` and `grams > 0`.
- Ad‑hoc Editor
  - Name required; ≥1 participant; ingredient grams > 0; date and slot present.

## 10. Error Handling

- 401 Unauthorized: handled by protected routes; redirect to login shell.
- 422 Validation errors: show inline field errors (Portion, Ad‑hoc, RecipeForm); include server messages where relevant.
- 404 Not found (recipe/entry): show toast; navigate back to Planner; refetch.
- 409 Conflict (e.g., entry concurrently changed): show toast and refetch current Planner week.
- Network errors/timeouts: rollback optimistic changes; show retry affordance; polite live region announces failure.

## 11. Implementation Steps

1. Prefetch reference queries at app load if not already: `['users']`, `['mealSlots']` with long `staleTime`.
2. Implement `PortionInlineEditor` with validation, optimistic mutation, rollback, and a11y.
3. Wire `ParticipantMenu` with Split and Remove mutations; add toasts; invalidate `['planner', from, to]` on success.
4. Add `ActionsMenu` to `GroupedMealCard` with Delete group (confirm dialog); invalidate on success.
5. Implement `RecipeDetailPage` route and `RecipeForm` with GET/PATCH; reflect save with toast and minimal invalidation.
6. Extend Unified Meal Editor with an “Ad‑hoc” tab and form; call `POST /api/eating-plan/ad-hoc`; invalidate on success.
7. Add live region announcements for portion updates, split/remove, and group delete; ensure keyboard flows.
8. Add unit/component tests for validation and optimistic behavior; add E2E happy paths per `@e2e.md` for split, remove, delete, ad‑hoc add, and recipe edit.
9. Final polish: localized decimals, loading states, disabled controls during in-flight, and error surfaces.


