# View Implementation Plan Unified Meal Editor (Modal/Drawer)

## 1. Overview

The Unified Meal Editor is a contextual UI (modal on desktop, drawer on mobile) invoked from the Planner to add a meal for a specific date and slot for multiple users, or to edit a materialized recipe. It supports two creation modes via tabs: selecting an existing recipe template, or creating an ad‑hoc recipe by specifying a name, optional notes, and ingredient lines. It defaults participant selection to all users, and on submit creates one shared Recipe and one EatingPlanEntry per selected user. It is accessible and keyboard-friendly, and supports deep-linking with an `editor=open` search param.

## 2. View Routing

- Contextual UI within the Planner route (no separate page). Exposed via search param for deep-linking/state restoration:
  - Search param: `editor?: 'open'`
  - Example: `/planner?editor=open&date=2025-01-07&slotId=<uuid>`
- The editor reads the invocation context from Planner state: `date: string (YYYY-MM-DD)`, `slotId: string`, optional `allowedSlotId: string` for server-side template filtering.
- On close, remove `editor` from search params and restore focus to the invoking control.

## 3. Component Structure

- UnifiedMealEditorContainer
  - ModalOrDrawer (responsive wrapper)
    - DateSlotContextBar
    - ParticipantsPanel
    - EditorTabs
      - TemplateTab
        - TemplateSearchBar
        - TemplateList (infinite scroll)
        - PlanThisAction (per row)
      - AdHocTab
        - AdHocForm
          - NameInput, NotesTextarea
          - IngredientEditor
            - IngredientRow[]
              - ProductPicker (debounced `/api/products`)
              - GramsInput (localized decimals)
          - AddIngredientButton
    - FormActions
    - ValidationErrors

## 4. Component Details

### UnifiedMealEditorContainer

- Description: Orchestrates modal/drawer, state, and mutations. Receives `date`, `slotId`, optional `allowedSlotId`. Loads users for participants.
- Main elements: responsive wrapper, child panels, actions.
- Handled interactions: open/close, tab switching, submit actions, keyboard focus management (focus trap), Esc to close.
- Validation: require `date`, `slotId`, at least one participant selected; then per-tab validation (see TemplateTab/AdHocTab).
- Types: `MealSlot`, `UserView`, `AddMealFromTemplateRequest`, `AddAdHocMealRequest`, `EatingPlanEntry`.
- Props:
  - `date: string`
  - `slotId: string`
  - `allowedSlotId?: string`
  - `initialParticipants?: string[]` (defaults to all users)
  - `onClose(): void`
  - `onSaved?(entries: EatingPlanEntry[], options: { addAnother: boolean }): void`

### ModalOrDrawer

- Description: Responsive shell using shadcn/ui primitives (`Dialog` on md+, `Drawer` on <md). Applies focus trap and ARIA labels.
- Elements: title, description, content, footer.
- Interactions: Esc to close, tab stops contained.
- Validation: N/A (container only).
- Props: `isOpen`, `onOpenChange`, `title: string`, `children`.

### DateSlotContextBar

- Description: Shows target date and slot; read-only context. Optionally link back to change selection in Planner.
- Elements: date badge, slot badge.
- Interactions: none (read-only) or link to Planner slot selector.
- Validation: N/A.
- Props: `date: string`, `slot: MealSlot | { id: string; name: string }`.

### ParticipantsPanel

- Description: Multi-select of `UserView` options; defaults to all users.
- Elements: list with checkboxes/avatars; select all/none; filter by name.
- Interactions: toggle user, select all/none.
- Validation: must have ≥1 selected user; show inline error on submit otherwise.
- Types: `UserView`.
- Props: `users: UserView[]`, `selectedUserIds: string[]`, `onChange(ids: string[]): void`.

### EditorTabs

- Description: Two tabs: Template | Ad‑hoc. Maintains active tab state.
- Elements: tablist, tabpanels.
- Interactions: keyboard navigation, click to switch.
- Validation: delegates to active tab panel.
- Props: `active: 'template' | 'adHoc'`, `onChange(tab): void`.

### TemplateTab

- Description: Search and select from recipe templates, filtered by name and optional `allowed_slot_id`.
- Elements: `TemplateSearchBar`, `TemplateList`, per-row `PlanThisAction`.
- Interactions: type to search (debounced), infinite scroll, select a template and trigger save.
- Validation: a template must be selected; server supports `allowed_slot_id` filter.
- Types:
  - `RecipeTemplateSearchResult` with `items: RecipeTemplateListItemViewOutput[]`
  - `RecipeTemplateListItemViewOutput` { `templateId`, `name`, `notes?`, `nutrientsPerPortion` }
- Props: `allowedSlotId?: string`, `onPlan(templateId: string): void`.

### TemplateSearchBar

- Description: Debounced text input bound to query `name`.
- Elements: input, clear button.
- Interactions: debounce 300ms, clear resets list.
- Validation: N/A.
- Props: `value: string`, `onChange(v: string): void`, `onClear(): void`.

### TemplateList

- Description: Virtualized/infinite list of templates using TanStack Query `useInfiniteQuery`.
- Elements: list items with name, notes, per-portion macros, CTA.
- Interactions: scroll to load more, keyboard nav, row action triggers `onPlan`.
- Validation: N/A.
- Props: `results: RecipeTemplateListItemViewOutput[]`, `isFetching: boolean`, `hasNextPage: boolean`, `loadMore(): void`, `onPlan(templateId: string): void`.

### PlanThisAction

- Description: Primary action on a template row to submit add-from-template flow.
- Elements: button.
- Interactions: click submits `AddMealFromTemplateRequest`.
- Validation: disabled when no participants selected.
- Props: `onClick(): void`, `disabled?: boolean`.

### AdHocTab

- Description: Form for name, notes, and ingredient lines with product picker and grams input.
- Elements: `NameInput`, `NotesTextarea`, `IngredientEditor`, `AddIngredientButton`.
- Interactions: add/remove ingredient row, pick product (debounced search), enter grams (localized, e.g., 1,5 → 1.5), reorder optional.
- Validation: name required; ≥1 ingredient; each row requires product and grams > 0; grams supports number or localized string; optional `defaultPortion`.
- Types:
  - `RecipeIngredientInput` { `productId: string`, `mass: { grams: number | string }` }
  - `ProductView` { `id`, `name`, `categoryId?`, `nutrients`, `isArchived` }
- Props: `value`, `onChange`, and form handlers from `react-hook-form`.

### IngredientEditor / IngredientRow

- Description: Manages array of ingredient rows.
- Elements: rows with ProductPicker + GramsInput + remove.
- Interactions: add/remove rows, change product, input grams.
- Validation: each row must be valid; show per-row error messages.
- Props: `rows: IngredientFormRow[]`, `onRowsChange(rows): void`.

### ProductPicker

- Description: Async combobox using `/api/products` with debounced `query`.
- Elements: input, dropdown list.
- Interactions: type to search, arrow keys, Enter to select.
- Validation: selected product required.
- Props: `value?: ProductView`, `onChange(product?: ProductView): void`.

### GramsInput

- Description: Numeric input that accepts localized decimals; stores canonical string.
- Interactions: type and normalize on blur; prevent negative.
- Validation: > 0; format to `string` with dot for API.
- Props: `value: string`, `onChange(v: string): void`.

### FormActions

- Description: Footer actions.
- Elements: Save (primary), Save & Add another (secondary), Cancel.
- Interactions: Save submits and closes; Save & Add another submits and keeps the editor open with reset form; Cancel closes without saving.
- Validation: disabled while submitting or invalid.
- Props: `onSave()`, `onSaveAndAddAnother()`, `onCancel()`.

### ValidationErrors

- Description: Aggregated error area mapping server and client errors to readable messages.
- Props: `errors: string[]`.

## 5. Types

- AddMealFromTemplateRequest (from OpenAPI):
  - `{ date: string; slotId: string; userIds: string[]; templateId: string; defaultPortion?: number | string }`
- AddAdHocMealRequest (from OpenAPI):
  - `{ date: string; slotId: string; userIds: string[]; name: string; notes?: string | null; ingredients: RecipeIngredientInput[]; defaultPortion?: number | string }`
- RecipeIngredientInput (from OpenAPI):
  - `{ productId: string; mass: { grams: number | string } }`
- EatingPlanEntry (response):
  - `{ id: string; date: string; slotId: string; userId: string; recipeId: string; portion: { value: string } }`
- RecipeTemplateSearchResult (search results): `{ items: RecipeTemplateListItemViewOutput[]; pagination: Pagination }`
- RecipeTemplateListItemViewOutput: `{ templateId: string; name: string; notes?: string | null; nutrientsPerPortion: NutrientsOutput }`
- ProductView: `{ id: string; name: string; categoryId?: string | null; nutrients: NutrientsOutput; isArchived: boolean }`
- UserView: `{ id: string; name: string; avatar?: Avatar | null }`
- MealSlot: `{ id: string; name: string; timeOfDay: string }`

New view models:

- UnifiedMealEditorState
  - `activeTab: 'template' | 'adHoc'`
  - `selectedUserIds: string[]`
  - `defaultPortion?: string` (canonical string to avoid locale issues)
  - `templateSearch: { name: string }`
  - `adHocForm: { name: string; notes?: string; ingredients: IngredientFormRow[] }`
- IngredientFormRow
  - `{ product?: ProductView; grams: string }` (product chosen via picker; grams canonical string)

## 6. State Management

- Use `react-hook-form` for Ad‑hoc form state with a `zod` schema to validate fields and coerce localized decimals.
- Use TanStack Query for data:
  - `GET /api/users` (participants) — query key: `['users']`.
  - `GET /api/recipe-templates` (infinite) — key: `['recipe-templates', { name, allowed_slot_id }]`.
  - `GET /api/products` (debounced) — key: `['products-search', { q }]`.
  - Mutations: `POST /api/eating-plan/from-template`, `POST /api/eating-plan/ad-hoc`.
- On success, invalidate `GET /api/eating-plan` queries for the relevant date range and close or reset depending on action.

## 7. API Integration

- Template flow:
  - Build `AddMealFromTemplateRequest` from context and selections.
  - Call `addMealFromTemplateApiEatingPlanFromTemplatePost`.
  - Inputs: `date`, `slotId`, `userIds`, `templateId`, optional `defaultPortion`.
  - Returns: `EatingPlanEntry[]`.
- Ad‑hoc flow:
  - Build `AddAdHocMealRequest` with `name`, `notes?`, `ingredients` mapped to `{ productId, mass: { grams } }` where grams is canonical decimal string; optional `defaultPortion`.
  - Call `addAdHocMealApiEatingPlanAdHocPost`.
  - Returns: `EatingPlanEntry[]`.
- Supporting reads:
  - Templates search: `searchRecipeTemplatesApiRecipeTemplatesGet` with `name?`, `allowed_slot_id?`, `page`, `page_size`.
  - Products search: `listProductsApiProductsGet` with `query`.
  - Users: `listUsersApiUsersGet` for participants.

## 8. User Interactions

- Open editor (via FAB/menu/button) -> modal/drawer opens, focus on first interactive control.
- Switch tabs with keyboard or mouse.
- Participants: toggle individuals; Select All/None.
- Template tab: type to search (debounced 300ms), scroll to load more, press Enter on row to plan, or click Plan.
- Ad‑hoc tab: add/remove ingredient rows, search and select product, input grams, validate on blur and submit.
- Actions:
  - Save: submit current tab; close on success.
  - Save & Add another: submit, reset form, keep open and keep participants selection.
  - Cancel: close without changes.

## 9. Conditions and Validation

- Common:
  - `date` and `slotId` required (from invocation context).
  - `selectedUserIds.length >= 1`.
  - `defaultPortion` optional; if provided, must parse to positive decimal; otherwise omit (server defaults to 1.0 or handles later adjustments).
- Template tab:
  - Must have a `templateId` selected.
  - When invoked from a slot, pass `allowed_slot_id` to template search.
- Ad‑hoc tab:
  - `name` required (trimmed non-empty).
  - Ingredients: at least one row; each requires `productId` and `grams > 0`.
  - Localized decimals accepted in UI; convert to canonical dot string for API.

## 10. Error Handling

- Network/API errors: show toast and inline `ValidationErrors` with server messages (422) when present.
- Empty states: Templates/products "No results" messaging; suggest clearing filters.
- Debounce and cancel stale requests to avoid race conditions.
- Participants fetch failure: show retry action; disable Save until loaded when initial selection cannot be computed.
- Prevent duplicate submissions via loading state; idempotent UI.

## 11. Implementation Steps

1. Create `UnifiedMealEditorContainer` and responsive `ModalOrDrawer` shell; wire `editor` search param.
2. Implement `ParticipantsPanel` with users query; default-select all.
3. Implement `EditorTabs` with Template and Ad‑hoc panels.
4. Template tab: `TemplateSearchBar`, `TemplateList` with infinite scroll; per-row `PlanThisAction` submits add-from-template mutation.
5. Ad‑hoc tab: build `AdHocForm` with `react-hook-form` + `zod`; implement `IngredientEditor` with `ProductPicker` (debounced `/api/products`) and `GramsInput` (localized handling).
6. Implement `FormActions` to support Save and Save & Add another; wire mutation handlers and planner invalidation.
7. Add accessibility: focus trap, ARIA roles, keyboard navigation for lists and tabs; Esc to close.
8. Hook into Planner to open/close via `editor` search param; ensure state restoration and focus return on close.
9. Add unit tests for form validation parsing and interaction logic; add integration tests around successful API calls (mocked).
10. QA with various locales (decimal comma) and participants selection edge cases; ensure defaultPortion omitted when empty.
