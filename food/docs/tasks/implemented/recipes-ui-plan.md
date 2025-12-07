# UI Architecture for Food Assistant: Recipes & Meal Planning

## 1. UI Structure Overview

The UI is a React 19 + TypeScript 5 single-page application using TanStack Router 1 for routing, TanStack Query 5 for data fetching/caching, Tailwind CSS 4 and shadcn/ui for theming and components. Routes are gated behind an auth guard. Two primary functional areas exist: the weekly Planner and the Recipe Templates. Forms follow a view==edit model with explicit Save/Cancel and no unsaved-changes guard. Start-of-week preference is stored in localStorage and used to compute the visible planner week, which is synchronized to URL search params.

Data strategy: Prefetch `GET /api/meal-slots` and `GET /api/users` on app load with long `staleTime`. Core queries: `['planner', fromDate, toDate]`, `['templates', params]`, `['template', id]`, `['recipe', id]`, `['users']`, `['mealSlots']`. Lists use `keepPreviousData` and show a lightweight top-right refetch spinner after the first load; Planner uses skeletons on initial load and keeps previous data during refetch. Mutations invalidate the minimal affected queries (e.g., planner week, specific template/recipe).

Responsiveness and accessibility: Planner adapts from single-day stack on mobile to 7-column grid on desktop; the unified meal editor appears as a modal on desktop and full-screen drawer on mobile. Keyboard support (arrows, Enter, Esc, PageUp/Down), ARIA grid semantics, roving tabindex, and a polite live region announce mutations. Color tokens meet WCAG AA in light/dark.

Security: All feature routes require authentication (guarded layout). Token storage, refresh, and 401 handling are out of scope here but are already implemented and integrated.

Open items acknowledged: display an origin badge for meals created from templates using `source_template_id` when available; show “Ad‑hoc” when not present. Default portion in add flow will be omitted or defaulted to 1.0 per server behavior; portions are edited per-user post-creation.

## 2. View List

### Planner (Weekly Planner)

- View path: `/planner?from_date=&to_date=`
- Main purpose: Manage and visualize a weekly eating plan across three slots/day (breakfast, dinner, supper), grouped by shared meals with per-user portions.
- Key information to display:
  - Week header, date range controls, start-of-week toggle (localStorage-backed)
  - Per-day columns with three time slots (ordered by timeOfDay)
  - Grouped meals within a slot: recipe name, origin badge, group nutrients, participants
  - Participant rows: user avatar/name, portion value, per-entry nutrients
- Key view components:
  - WeekHeader (date range/URL sync, start-of-week toggle)
  - PlannerGrid (ARIA grid): DayColumn × SlotSection × GroupedMealCard
  - GroupedMealCard: OriginBadge, NutrientsSummary, ParticipantList, ActionsMenu
  - ParticipantList: PortionInlineEditor (optimistic PATCH), SplitForUser action
  - AddMealButton per slot (opens Unified Meal Editor)
  - Skeletons (initial) and subtle refetch spinner (subsequent)
- UX, accessibility, and security considerations:
  - Keyboard navigation through grid cells; roving tabindex per GroupedMealCard
  - Live region updates on add/remove/split/adjust with concise messages
  - Confirm dialog for group delete; single-entry removal has no undo (toast only)
  - Route-guarded; 401-safe fallback to login shell handled by app shell

### Unified Meal Editor (Modal/Drawer)

- View path: Planner contextual UI (modal on desktop, drawer on mobile); optional state param `?editor=open` for deep-linking
- Main purpose: Add a meal to a specific day/slot for multiple users, either from a template or ad‑hoc; also used to edit a materialized recipe when invoked from a meal card
- Key information to display:
  - Target date(s) and slot (pre-filled from invocation context; allow selecting multiple dates, e.g., Today + Tomorrow)
  - Participants picker (defaults to all users)
  - Tabs: Template | Ad‑hoc
  - Template tab: name-only search (with `allowed_slot_id` when invoked from a slot), infinite results
  - Ad‑hoc tab: name, notes, ingredient lines (product picker with grams input)
  - Action buttons: Save, Save & Add another, Cancel
- Key view components:
  - DateSlotContextBar (with multi-date selector), ParticipantsPanel, EditorTabs
  - TemplateSearchBar (debounced), TemplateList (infinite), PlanThisAction
  - IngredientEditor (ProductPicker with debounced `/api/products` name search; grams input with localized decimals)
  - FormActions (primary/secondary), ValidationErrors
- UX, accessibility, and security considerations:
  - Focus trap within modal/drawer, Esc to close, keyboard navigation in lists
  - Required fields validation; localized number formatting for decimals
  - Omit defaultPortion or set to 1.0 by default; portions adjusted after creation

### Recipe Templates List

- View path: `/recipes/templates`
- Main purpose: Browse and search templates by name, with optional slot filtering when navigated from a slot; infinite scrolling; plan directly from list
- Key information to display:
  - Search by name input; sort by name (asc)
  - Optional `allowed_slot_id` chip when linked from a slot
  - Cards/rows: template name, notes excerpt, nutrients per portion, Plan This action
- Key view components:
  - SearchBar (debounced), SortControl, AppliedFilters
  - TemplateList (infinite, keepPreviousData), TemplateCard with PlanThisMenu
  - Top-right small refetch spinner post-first load
- UX, accessibility, and security considerations:
  - SR-friendly search/filters; infinite scroll sentinel with fallback Load More button
  - Keyboard support in list (roving focus) and action menus
  - Route-guarded

### Recipe Template Detail (View == Edit)

- View path: `/recipes/templates/:templateId`
- Main purpose: Create and edit a template’s name, notes, allowed slots, and ingredients
- Key information to display:
  - Name, notes, allowed slot multi-select
  - Ingredient lines (product + grams), nutrients per portion summary
- Key view components:
  - TemplateForm (controlled), AllowedSlotsMultiSelect, IngredientEditor
  - Sticky FormActions (Save, Cancel), DeleteTemplateButton
- UX, accessibility, and security considerations:
  - Form fields labeled and grouped; keyboard navigable ingredient grid
  - Delete confirmation; prevent accidental destructive actions
  - Route-guarded

### Recipe Detail (Materialized Recipe)

- View path: optional `/recipes/:recipeId` (deep-link for shared meal editing); primarily edited via Planner’s context
- Main purpose: Inspect or edit a materialized recipe used by meals; changes affect all participants in that shared meal
- Key information to display:
  - Name, notes, ingredient lines, nutrients per portion, origin badge (template link if available)
- Key view components:
  - RecipeForm (view==edit), IngredientEditor, OriginBadge
- UX, accessibility, and security considerations:
  - Make impact scope clear: edits affect group; show participants count
  - Route-guarded

### App Shell & Support Views

- View path: Layout with protected area; NotFound `*` and ErrorBoundary
- Main purpose: Provide top-level navigation and route protection
- Key information to display:
  - AppHeader: nav links to Planner and Templates, user menu
- Key view components:
  - ProtectedLayout (auth guard), AppHeader, Breadcrumbs, Outlet
  - NotFoundView, ErrorBoundary with retry
- UX, accessibility, and security considerations:
  - Semantic landmarks (header, nav, main) and skip-to-content
  - Guard redirects to login when unauthenticated

## 3. User Journey Map

Main use case: Plan a meal for multiple users

1. Navigate to Planner → choose a day/slot → press Add Meal.
2. Unified Meal Editor opens with date/slot context; all users preselected.
3. Choose Template tab → type to search; results filter by name and `allowed_slot_id` if invoked from a slot.
4. Pick a template → optionally adjust participants → Save.
5. Planner refreshes (optimistically adds or refetches) showing a grouped meal with participants.
6. Adjust portions inline per participant as needed; success toasts confirm changes.

Related flows

- Split meal for one user: Participant menu → Split → toast; meal ungrouped for that user.
- Split meal for one day: GroupedMealCard → Actions → Edit just for today → toast; entries on that day repointed to new recipe.
- Delete entire meal group: Group Actions → Delete → confirm → meal removed for all.
- Remove single entry: Participant menu → Remove → toast; no undo, group remains for others.
- Create a new template: Go to Templates → Create → fill form → Save → appears in list.
- Plan from Templates list: Click Plan This → date/slot picker → confirm → returns to Planner (optional), toast confirms.

## 4. Layout and Navigation Structure

Navigation

- AppHeader with primary links: Planner (`/planner`), Templates (`/recipes/templates`).
- Planner maintains `from_date`/`to_date` in URL; Start-of-week toggle updates computed range and URL.
- Unified Meal Editor is a modal/drawer tied to Planner context; optional state param to open via deep-link.
- Route protection wraps Planner, Templates, Recipe detail; redirects unauthenticated users.

Layouts

- ProtectedLayout → Section layout per route:
  - PlannerPage: WeekHeader + PlannerGrid
  - TemplatesPage: Search/Sort bar + Infinite TemplateList
  - TemplateDetailPage: TemplateForm
  - Optional RecipeDetailPage: RecipeForm

## 5. Key Components

Cross-cutting

- AuthGuardedLayout: wraps protected routes; handles 401 via app-level logic
- AppHeader/Nav: primary navigation; user profile menu
- ErrorBoundary + Retry; NotFoundView; GlobalToaster; LiveRegion (polite)

Planner

- WeekHeader: range controls + start-of-week toggle (localStorage) + URL sync
- PlannerGrid (ARIA grid): DayColumn, SlotSection, GroupedMealCard
- GroupedMealCard: OriginBadge, RecipeName, NutrientsSummary, ParticipantList, ActionsMenu
- ParticipantList: PortionInlineEditor (optimistic), ParticipantMenu (Split, Remove)
- AddMealButton: opens Unified Meal Editor

Unified Meal Editor

- DateSlotContextBar; ParticipantsPanel; EditorTabs (Template|Ad‑hoc)
- TemplateSearchBar (debounced), TemplateList (infinite), PlanThisAction
- IngredientEditor: ProductPicker (debounced `/api/products`), GramsInput (localized decimals)
- FormActions: Save, Save & Add another, Cancel

Templates

- SearchBar + SortControl; AppliedFilters; Infinite TemplateList
- TemplateCard: Name, notes excerpt, nutrients/portion, PlanThis menu
- TemplateForm: Name, notes, AllowedSlotsMultiSelect, IngredientEditor, StickyActions

Recipe

- RecipeForm: Name, notes, IngredientEditor, NutrientsSummary, OriginBadge

## 6. Edge Cases and Error States

- Authentication: If 401 on any protected fetch, guard redirects to login shell; show friendly message.
- Network latency: Planner keeps previous data; lists show subtle refetch spinner; Template list uses infinite scroll with sentinel and a fallback Load More button.
- Decimal inputs: Localized parsing/formatting for grams and portions; clamp display precision without losing server precision.
- Concurrency: Ignored per scope; last-wins updates; UI relies on server single-source-of-truth refetch.
- Product deletion used by template: Show server error explaining RESTRICT; keep template intact.
- Origin badge: If `source_template_id` absent, show “Ad‑hoc”. When server adds this field, link to template.
- Sorting: Slot meals sorted by recipeName asc; tie-break by id asc for stability.
- Default portion: Add requests omit or use 1.0; UI expects per-user edits post-creation.
- LocalStorage unavailable: Default start-of-week to Monday; do not block planner.
- Delete confirmations: Group delete requires confirm; single-entry removal has toast without undo.

## 7. API Compatibility Mapping

- Prefetch: `GET /api/meal-slots`, `GET /api/users`.
- Planner data: `GET /api/eating-plan?from_date=&to_date=`.
- Add meal (template): `POST /api/eating-plan/from-template` (multi-date).
- Add meal (ad‑hoc): `POST /api/eating-plan/ad-hoc` (multi-date).
- Adjust portion: `PATCH /api/eating-plan/entries/{entry_id}/portion` (optimistic UI, verify on settle).
- Split meal (user): `POST /api/eating-plan/entries/{entry_id}/split`.
- Split meal (day): `POST /api/eating-plan/entries/{entry_id}/split-by-day`.
- Remove entry: `DELETE /api/eating-plan/entries/{entry_id}`.
- Group delete: `DELETE /api/eating-plan/meals/{recipe_id}`.
- Template list/search: `GET /api/recipe-templates` (query params only; name, allowed_slot_id).
- Template CRUD: `POST /api/recipe-templates`, `GET /api/recipe-templates/{template_id}`, `PATCH /api/recipe-templates/{template_id}`, `DELETE /api/recipe-templates/{template_id}`.
- Recipe detail/edit (materialized): `GET /api/recipes/{recipe_id}`, `PATCH /api/recipes/{recipe_id}`.
- Product picker: `GET /api/products` (debounced name-only search, pagination; keepPreviousData).

## 8. User Stories → UI Mapping

- US-101 Create Template: `TemplateDetail` (new) → TemplateForm fields + Save
- US-102 Edit Template: `TemplateDetail` (existing) → TemplateForm + Save
- US-103 Delete Template: `TemplateDetail` → DeleteTemplateButton (confirm)
- US-104 List/Search Templates: `TemplatesList` → SearchBar, Infinite TemplateList
- US-105 Prevent Used Product Deletion: surfaced in `TemplateForm` save or product admin flows (error handling)
- US-106 View Weekly Plan: `Planner` → WeekHeader + PlannerGrid
- US-107 Add Meal for Multiple Users: `Planner` → AddMealButton → Unified Meal Editor
- US-108 Adjust Individual Portions: `Planner` → PortionInlineEditor per participant
- US-109 Edit Shared Meal: `Planner` GroupedMealCard → Edit (opens editor) or `RecipeDetail`
- US-110 Split a Meal: `Planner` ParticipantMenu → Split
- US-111 Delete Entire Shared Meal: `Planner` GroupedMealCard → Delete (confirm)
- US-112 View Macro Calculations: `TemplateList/Detail`, `Planner` NutrientsSummary
- US-113 Access User List: Unified Meal Editor → ParticipantsPanel (prefetched `GET /api/users`)
- US-114 Secure API Endpoints: ProtectedLayout guard

## 9. Requirements → UI Elements (Explicit Mapping)

- Start-of-week persisted: `WeekHeader` toggle + localStorage + URL range sync
- Template search by name only: `TemplatesList` SearchBar (debounced)
- Allowed slot filter when invoked from slot: `TemplateSearchBar` includes `allowed_slot_id`
- Infinite scroll for templates: `TemplateList` with sentinel + keepPreviousData
- Unified editor for planning: `Unified Meal Editor` with Template/Ad‑hoc tabs
- Portion edits inline, optimistic: `PortionInlineEditor` with PATCH on change
- Split meal without confirm, toast: `ParticipantMenu → Split`
- Group delete with simple confirm: `GroupedMealCard → Delete`
- Origin badge: `GroupedMealCard → OriginBadge`
- Localized decimals for grams/portions: `GramsInput` and `PortionInlineEditor`
- Accessibility grid and navigation: `PlannerGrid` with ARIA roles, roving tabindex, LiveRegion

## 10. Security, Accessibility, and Performance

- Security: Route protection for Planner, Templates, Recipe; rely on existing auth middleware; handle 401 by redirecting to login.
- Accessibility: ARIA grid semantics in planner; keyboard shortcuts; form labels; focus management in modal/drawer; live announcements on mutations.
- Performance: Query caching with long `staleTime` for reference data; adjacent week prefetch on idle; list `keepPreviousData`; optimistic updates for portion changes; selective invalidation.

## 11. Implementation Order (Six View‑Aligned Milestones)

Use this order to run `@ui-4-detailed-plan.md` once per view. Each milestone is end‑to‑end and independently verifiable.

1. App Shell & Support Views
   - **Scope**: `ProtectedLayout` (auth guard), routing for Planner/Templates/TemplateDetail/RecipeDetail, `AppHeader`, `NotFound`, `ErrorBoundary`, providers (Query, Toaster, LiveRegion).
   - **Depends on**: Auth middleware and 401 handling already integrated.
   - **Validate**: Unauth redirect works; base routes render; global error/toast wiring verified.

2. Recipe Templates List (with Create entrypoint)
   - **Scope**: `/recipes/templates` with debounced name search, infinite list (`keepPreviousData`), empty/error states; "Create Template" button linking to `/recipes/templates/new`.
   - **Depends on**: `GET /api/recipe-templates` (name-only filter). Optional minimal `POST` to support creation redirect.
   - **Validate**: Search + pagination behave; list cards render minimal fields; navigation to new/existing detail works.

3. Recipe Template Detail (Create/Edit full)
   - **Scope**: `/recipes/templates/:templateId` (and `new`), `TemplateForm` with Name, Notes, Allowed Slots, Ingredient Editor (product picker, grams), Nutrients/portion summary, Delete.
   - **Depends on**: `POST/GET/PATCH/DELETE /api/recipe-templates`, `GET /api/products` for picker.
   - **Validate**: Create → redirect to detail; edits persist; ingredients update and summary recalculates; delete confirms.

4. Planner (read‑only)
   - **Scope**: `/planner` with `WeekHeader` (start‑of‑week localStorage + URL sync), `PlannerGrid` rendering meals when present, ARIA grid, skeletons; prefetch `['users']`, `['mealSlots']` with long `staleTime`.
   - **Depends on**: `GET /api/meal-slots`, `GET /api/users`, `GET /api/eating-plan?from_date&to_date`.
   - **Validate**: Range controls adjust URL and refetch; stable ordering; accessibility roles present.

5. Unified Meal Editor (Template tab + Participants)
   - **Scope**: Add Meal from a slot opens modal/drawer; date/slot prefilled; participants default to all; Template tab with name search and optional `allowed_slot_id` filter; Save/Cancel.
   - **Depends on**: `POST /api/eating-plan/from-template`, `GET /api/recipe-templates`.
   - **Validate**: Adding a meal updates planner (optimistic or refetch); live region announces addition; minimal invalidation.

6. Planner Interactions + Recipe Detail (materialized) + Ad‑hoc
   - **Scope**: Inline portion editing (optimistic `PATCH portion`), Split entry, Remove entry, Group delete; Editor Ad‑hoc tab (`POST ad-hoc`); optional `/recipes/:recipeId` detail with edit; `OriginBadge`.
   - **Depends on**: `PATCH /api/eating-plan/entries/{id}/portion`, `POST /api/eating-plan/entries/{id}/split`, `DELETE /api/eating-plan/entries/{id}`, `DELETE /api/eating-plan/meals/{recipe_id}`, `POST /api/eating-plan/ad-hoc`, `GET/PATCH /api/recipes/{id}`.
   - **Validate**: Optimistic portions with rollback on failure; split/cleanup operations behave; ad‑hoc meals add; editing materialized recipe updates grouped meal with participants count clarity.

Notes

- Accessibility and performance polish runs alongside milestones (not blocking): ARIA roles/roving tabindex, focus management in modal/drawer, live announcements; adjacent‑week prefetch, selective invalidation, subtle refetch spinners.
