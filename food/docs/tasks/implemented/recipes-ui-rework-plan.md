# UI Rework Plan: Planner-first UX for Recipes & Meal Planning

## 1. Objectives

- Simplify weekly planning via slot-first workflow with a minimal grid.
- Leverage a reusable RecipeTemplateList as a library surface for planning and management.
- Introduce multi-insert (mini‑selector), auto‑placement (wand), DnD swap/clone semantics, and weekly auto‑linking.

## 2. Component Inventory (aligned with current code)

- Planner
  - `PlannerPage` (route `/planner`): range sync, prefetch, editor control.
  - `PlannerGrid`: ARIA grid, days×slots layout; desktop grid + mobile stacked.
  - `SlotSection`: empty state with Add button (opens Unified editor), lists `GroupedMealCard`.
  - `GroupedMealCard`: name, avatars with per‑participant portion badges, actions menu.
  - `WeekHeader`: range controls, start‑of‑week toggle, subtle refetch spinner.
  - New: `PlannerDnDLayer` (wrapper) – integrates dnd‑kit for list→grid and grid→grid.
  - New: `SlotProgressBar` – optional 5/7 progress per slot column header.
  - New: `MiniSelectorDialog` – 7×3 multi‑select modal, replace semantics.

- Recipe Templates
  - `RecipeTemplateListPage` with `RecipeTemplateList`, `RecipeTemplateCard`, `RecipeTemplatePlanMenu`.
  - New: `RecipeTemplateList` (shared): debounced search by name, optional slot filter, ingredient multi‑filter, sort; render‑prop for item.
  - New: Planner‑library item renderer for Recipe Template (name + “last eaten X” badge, mockable initially).

- Unified Meal Editor
- `UnifiedMealEditor`: Recipe Template tab (search), Ad‑hoc tab (ingredients), participants panel.
  - Enhancement: optional Participants & Portions step (Shift‑activated from triggers).

## 3. Data and APIs

- Queries: `['mealSlots']`, `['users']`, `['planner', from,to]`, `['recipeTemplates', params]`.
- Mutations (existing): plan from recipe template/ad‑hoc, adjust portion, split, remove entry, delete meal.
- Mutations (new):
  - `bulkPutFromTemplate` (mini‑selector, list→cell replace).
  - `autoPlaceFromTemplate` (wand).
  - `moveCell`, `swapCells`, `copyCell` (grid interactions; linkMode linked/independent/auto).

## 4. Interaction Semantics

- List→Grid DnD: drop on occupied cell = replace. Modifiers: Ctrl→independent, Alt→linked, default→auto.
- Grid→Grid DnD: default drop = swap; Alt/ Ctrl while dragging = copy (linked / independent) into target.
- Weekly auto‑linking: adding same template in visible week prefers reusing existing `recipe_id`.
- Auto‑placement: scans visible range for first free compatible cell (respects allowed slots).

## 5. Accessibility

- Keep current ARIA grid roles; maintain roving focus on cards; announce operations via polite live region.
- Keyboard: arrows move focus across cells/cards; Enter opens editor; modifiers preserved for copy behaviors.

## 6. Implementation Milestones (incremental, end‑to‑end)

1. Planner Read‑only polish
   - Add `SlotProgressBar` to `PlannerGrid` slot headers.
   - Minor card visual tweaks per rework (portion × when != 1.0 only).

2. Recipe Template List refactor (manage view)
   - Implement modular `RecipeTemplateList` with search, slot filter, ingredient multi‑filter, sort; render‑prop.
   - Use in `RecipeTemplateListPage` with manage renderer (`RecipeTemplateCard`, `RecipeTemplatePlanMenu`).

3. Recipe Template Library Panel for Planner
   - Create `RecipeTemplateLibraryPanel` using the shared `RecipeTemplateList` with planner renderer.
   - Wire prefilters (optional `allowed_slot_id`) and long `staleTime`.

4. DnD: List→Grid and Grid→Grid
   - `PlannerDnDLayer` accepts draggables from `RecipeTemplateLibraryPanel`; drop on occupied cell replaces. Modifiers: Alt=linked, Ctrl=independent, default=auto.
   - Grid→Grid: default drop → `swapCells`; with Alt/Ctrl → `copyCell` (linked/independent) into target.

5. Mini‑selector (bulk put)
   - `MiniSelectorDialog` with 7×3 selectable cells, occupancy indicators, replace semantics.
   - Wire to `bulkPutFromTemplate` mutation; auto‑linking via `linkMode=auto`.

6. Auto‑placement (wand)
   - Quick action on Recipe Template item; call `autoPlaceFromTemplate`; toast with resolved target.

7. Unified Meal Editor: Shift step
   - Add optional Participants & Portions step when invoked with `{ shift: true }` context.

8. Actions menu updates
   - Ensure Split, Remove entry, Group delete are surfaced as now; add Unlink (clone recipe and repoint this group/day).

## 7. View Models and Utilities

- Extend Recipe Template item VM with optional `lastEatenAt`, `timesEaten` to enable sorts (“Last eaten”, “Most frequent”).
- Color grouping helper `colorFor(recipeId, sourceTemplateId)` with deterministic palette; apply to `GroupedMealCard` background/outline.

## 8. Validation Criteria

- Mini‑selector fills multiple cells and replaces existing entries.
- Wand finds first free compatible cell in current range and reports location.
- DnD list→grid replaces; grid→grid swaps; Alt/Ctrl perform copy with linked/independent semantics.
- Weekly re‑adding same template links to existing shared recipe unless forced independent.

## 9. Tech Notes

- DnD: `@dnd-kit/core` + virtualization‑friendly approach; drag overlay for list cards.
- Optimistic UI: reflect swaps/replacements immediately; refetch planner on settle; show toast with undo stub (optional).
- Query invalidation: minimally invalidate `['planner', from,to]`; keep reference data cached with long `staleTime`.
