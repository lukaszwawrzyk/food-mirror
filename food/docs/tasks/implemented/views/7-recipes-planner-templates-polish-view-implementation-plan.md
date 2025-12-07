# View Implementation Plan: Planner & Templates Polish (Steps 1-3)

## 1. Overview

This milestone implements the foundational polish for the planner-first UX, focusing on read-only improvements and reusable template list infrastructure. Step 1 adds progress tracking to planner slots and refines card visuals. Steps 2-3 create a shared, modular RecipeTemplateList component with render-prop pattern, enabling different renderers for manage vs. planner contexts.

**UnifiedMealEditor** is the existing modal that opens when clicking "Add meal" buttons in the planner grid. It provides two ways to add meals: selecting from recipe templates (with search) or creating ad-hoc meals from scratch.

The **RecipeTemplateLibraryPanel** is integrated into the PlannerPage as a sidebar/panel, providing a browsable recipe library for drag-and-drop planning. This enables the core workflow of dragging recipes directly into planner slots.

## 2. View Routing

- Planner: `/planner?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD` (existing route)
- Templates manage: `/recipes/templates` (existing route)
- No new routes; all changes enhance existing pages

## 3. Component Structure

- PlannerPage
  - WeekHeader
  - PlannerDnDLayer (new wrapper, enables DnD from library to grid)
    - PlannerGrid
      - SlotProgressBar (new, per slot column)
      - SlotSection × N
        - GroupedMealCard (polished visuals)
          - ParticipantAvatars (portion × only when != 1.0)
    - RecipeTemplateLibraryPanel (new sidebar/panel)
      - RecipeTemplateList (shared component)
        - PlannerRenderer × N (name + "last eaten X" badge + action icons)
  - UnifiedMealEditor (existing modal for adding meals)

- TemplatesListPage (refactored)
  - TemplatesListHeader
  - SearchBar + SortControl + AppliedFilters
  - RecipeTemplateList (new shared component)
    - ManageRenderer: RecipeTemplateCard + RecipeTemplatePlanMenu
  - TemplatesListSkeleton + TemplatesListErrorState + TemplatesListEmptyState

- RecipeTemplateLibraryPanel (new, for future DnD integration)
  - RecipeTemplateList (shared)
    - PlannerRenderer (name + "last eaten X" badge, icons for mini-selector + wand)

## 4. Component Details

### SlotProgressBar

- Component description: Shows progress indicator in planner slot headers (e.g., "5/7" for days planned in that slot).
- Main elements: Small progress text/badge in each slot column header.
- Handled interactions: None (read-only).
- Validation conditions: None.
- Types: Takes `plannedCount: number, totalDays: number`.
- Props:
  - `plannedDays: number`
  - `totalDays: number`
  - `labelFormat?: (planned: number, total: number) => string`

### GroupedMealCard (Polished)

- Component description: Minimal card for shared meals with refined portion display logic.
- Main elements: Recipe name, participant avatars with selective portion badges.
- Handled interactions: Existing overflow menu actions.
- Validation conditions: Portion badge only shows when portion != 1.0 and != 1.00.
- Types: Existing `PlannerMealVM` + `PlannerParticipantVM`.
- Props: Existing props + refined portionBadgeLabel logic.

### ParticipantAvatars (Polished)

- Component description: Avatar stack with conditional portion badges.
- Main elements: Avatar stack, portion badges only for non-default portions.
- Handled interactions: None.
- Validation conditions:
  - Show portion badge only if portion != 1.0 and != 1.00 (exact string comparison)
  - Handle both string and numeric portion values
- Types: Existing `PlannerParticipantWithAvatar[]`.
- Props: Existing + refined filtering logic for badges.

### RecipeTemplateList (New Shared Component)

- Component description: Reusable list component with search, filters, and render-prop for different contexts.
- Main elements: Search bar, slot filter, ingredient multi-filter, sort dropdown, virtualized list with render-prop items.
- Handled interactions:
  - Search debounced (350ms)
  - Slot filter dropdown
  - Ingredient multi-select (AND logic)
  - Sort dropdown (fixed to name asc for now)
  - Infinite scroll with sentinel
- Validation conditions:
  - Search input trimmed, max 200 chars
  - Filters applied to query
- Types:
  - Props: `{ query, onQueryChange, renderItem, onLoadMore, hasNextPage, isFetchingNextPage }`
  - Query: `{ text?, slotIds?, ingredientIds?, sort }`
- Props:
  - `data: RecipeTemplateListItemViewOutput[]`
  - `query: RecipeTemplateQuery`
  - `onQueryChange(query): void`
  - `renderItem(item, index): ReactNode`
  - `hasNextPage?: boolean`
  - `isFetchingNextPage?: boolean`
  - `onLoadMore(): void`
  - `loadingKey: TranslationKey`
  - `loadMoreKey: TranslationKey`

### ManageRenderer (for TemplatesListPage)

- Component description: Template card renderer for manage context with nutrients and actions.
- Main elements: Name, nutrients pills, allowed slots chips, plan menu.
- Handled interactions: Plan menu opens, navigate to detail.
- Validation conditions: None.
- Types: `RecipeTemplateListItemViewOutput`.
- Props: `{ template, onPlan(templateId) }`

### PlannerRenderer (for RecipeTemplateLibraryPanel)

- Component description: Minimal template renderer for planner library with "last eaten" badge and action icons.
- Main elements: Name, "last eaten X ago" badge (mock for now), calendar icon (mini-selector), wand icon (auto-place).
- Handled interactions:
  - Calendar icon → `onOpenMiniSelector(template)`
  - Wand icon → `onQuickAutoPlace(template, { shift? })`
- Validation conditions: None (mock data for badges).
- Types: `RecipeTemplateListItemViewOutput`.
- Props: `{ template, onOpenMiniSelector?, onQuickAutoPlace? }`

### RecipeTemplateLibraryPanel (New Sidebar Component)

- Component description: Sidebar panel integrated into PlannerPage showing browsable recipe library for DnD into the planner grid.
- Main elements: Collapsible panel with RecipeTemplateList using PlannerRenderer, positioned alongside PlannerGrid.
- Handled interactions:
  - Expand/collapse toggle
  - Delegates mini-selector and wand actions to parent
  - Provides drag sources for DnD layer
- Validation conditions: None.
- Types: Wraps RecipeTemplateList with planner-specific props.
- Props:
  - `isCollapsed?: boolean`
  - `onToggleCollapse?: () => void`
  - `allowedSlotId?: string | null`
  - `onMiniSelector?: (templateId: string) => void`
  - `onAutoPlace?: (templateId: string, options: { shift?: boolean }) => void`

### PlannerDnDLayer (New DnD Wrapper)

- Component description: DnD context wrapper that enables dragging from RecipeTemplateLibraryPanel into PlannerGrid.
- Main elements: DndContext provider with drag overlay, handles drop zones on planner cells.
- Handled interactions:
  - Drag start from library items
  - Drop on planner cells (replace semantics)
  - Keyboard modifiers (Alt=linked, Ctrl=independent, default=auto)
- Validation conditions: Drop validation based on template allowed slots.
- Types: Uses @dnd-kit types and custom drag data.
- Props: `{ children: ReactNode, onDrop?: (templateId, cellId, modifiers) => void }`

## 5. Types

### New Frontend Types

- `RecipeTemplateQuery`:
  - `text?: string`
  - `slotIds?: string[]`
  - `ingredientIds?: string[]`
  - `sort?: 'name' | 'lastEaten' | 'mostFrequent' | 'recentlyAdded'`

- `SlotProgressVM`:
  - `slotId: string`
  - `plannedDays: number`
  - `totalDays: number`

### Existing API Types

- `RecipeTemplateListItemViewOutput` from `frontend/src/api/gen/types.gen.ts`
- `PlannerMealVM`, `PlannerParticipantVM` from `frontend/src/features/recipes/planner/view/types.ts`

## 6. State Management

### Queries

- `['templates', filters]` → `InfiniteData<RecipeTemplateSearchResult>` (existing, enhanced with new filters)
- `['planner', fromDate, toDate]` → `EatingPlanView` (existing)

### State Variables

- RecipeTemplateList: Debounced search input, selected slot filter, ingredient filters array, sort selection
- SlotProgressBar: Computed from planner data (count planned days per slot)

### Custom Hooks

- `useRecipeTemplateFilters()`: Manages search input, filters state, debouncing
- `useSlotProgress(plannerData, slotDefinitions)`: Computes progress per slot

## 7. API Integration

### New/Enhanced Endpoints

- `GET /api/recipe-templates` (enhanced query params)
  - Request: `SearchRecipeTemplatesQuery` with new filter fields
  - Response: `Paginated[RecipeTemplateListItemView]`

### Existing Endpoints

- `GET /api/eating-plan` → `EatingPlanView` (for progress calculation)

## 8. User Interactions

### Planner Polish

- View progress indicators in slot headers (read-only)
- See portion badges only when portions deviate from 1.0

### Template List Management

- Search templates by name (debounced)
- Filter by allowed slot
- Sort by name (asc, fixed)
- Infinite scroll through results
- Plan templates from manage view

### Template Library (Future DnD Prep)

- Browse templates with "last eaten" info
- Access mini-selector and auto-placement actions (wired later)

## 9. Conditions and Validation

### SlotProgressBar

- Progress shows actual planned days vs. visible week days
- Handles empty weeks gracefully (0/7)

### Portion Display

- Portion badge hidden when portion == 1.0 or == 1.00
- Handles string and numeric portion values consistently

### RecipeTemplateList

- Search input trimmed and sanitized (max 200 chars)
- Filters applied as AND conditions
- Sort defaults to name asc if not specified

## 10. Error Handling

### Template List

- Query errors show error state with retry
- Empty results show appropriate empty state
- Network issues handled by TanStack Query (retry, stale-while-revalidate)

### Planner Progress

- Graceful fallback if planner data unavailable (hide progress)
- No errors surface to user (read-only feature)

## 11. Implementation Steps

1. Create `SlotProgressBar` component and integrate into `PlannerGrid` slot headers
2. Refine `ParticipantAvatars` to conditionally show portion badges only when != 1.0
3. Extract `RecipeTemplateList` shared component with render-prop pattern
4. Implement `ManageRenderer` for existing `TemplatesListPage` usage
5. Create `PlannerRenderer` with mock "last eaten" badges and action icons
6. Create `PlannerDnDLayer` wrapper and integrate `RecipeTemplateLibraryPanel` sidebar into `PlannerPage` alongside `PlannerGrid`
7. Update `TemplatesListPage` to use new shared `RecipeTemplateList`
8. Add query enhancements for ingredient filtering (backend support needed)
9. Implement debounced search and filter state management
10. Add virtualized infinite scroll with sentinel pattern
11. Update component tests and add new test coverage
12. Polish responsive design and accessibility (ARIA labels, keyboard navigation)
