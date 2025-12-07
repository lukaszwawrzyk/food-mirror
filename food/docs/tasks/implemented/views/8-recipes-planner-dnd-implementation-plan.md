# View Implementation Plan: Planner DnD (List→Grid & Grid→Grid)

## 1. Overview

This milestone implements drag-and-drop functionality for the meal planner, enabling two key workflows:
1.  **List→Grid DnD**: Drag recipe templates from the library panel into planner cells (add or replace)
2.  **Grid→Grid DnD**: Drag meal cards between cells (swap or copy)

The implementation follows the PRD requirements for modifier-based behaviors (Alt=copy linked, Ctrl=copy independent, default=swap/move) and leverages the existing backend API for tile-based operations.

**Key Features:**
- Drag recipe templates from library sidebar → drop into planner cells
- Drop on empty cell: add meal with auto-linking logic
- Drop on occupied cell: replace existing meal
- Drag meal cards within grid: swap positions by default
- Modifier keys: Alt (copy linked), Ctrl (copy independent)
- Optimistic UI updates with error rollback
- Mobile: defer complex DnD, use action buttons instead

## 2. View Routing

No new routes. All changes enhance the existing `/planner` page.

## 3. Component Structure

```
PlannerPage
├── WeekHeader (existing, no changes)
├── PlannerDnDLayer (NEW: DndContext wrapper)
│   ├── RecipeTemplateLibraryPanel (enhanced with drag sources)
│   │   └── RecipeTemplateList
│   │       └── PlannerRenderer (enhanced: draggable cards)
│   └── PlannerGrid (enhanced with drop zones)
│       └── SlotSection (enhanced: droppable cells)
│           └── GroupedMealCard (enhanced: draggable within grid)
└── UnifiedMealEditor (existing, no changes)
```

## 4. Component Details

### PlannerDnDLayer (Enhanced)

**Current State:** Just a flex layout wrapper
**New Functionality:** Full DnD context provider

- **Component description**: Wraps planner content with `DndContext` from `@dnd-kit/core`, manages drag state, renders drag overlay.
- **Main elements**:
  - DndContext with sensors (pointer, keyboard)
  - DragOverlay for visual feedback during drag
  - Collision detection strategy (closest center for cells)
- **Handled interactions**:
  - `onDragStart`: Capture drag source data (template ID or meal info)
  - `onDragOver`: Highlight valid drop zones
  - `onDragEnd`: Execute appropriate mutation based on source/target types
  - Modifier key detection (Alt, Ctrl, Shift)
- **Validation conditions**:
  - Validate drop target is valid slot
  - Check for existing meal in target cell (determines replace vs add)
  - Prevent dropping template on incompatible slots (respect `allowed_slot_ids`)
- **Props**:
  - `children: ReactNode`

### RecipeTemplateLibraryPanel (Enhanced)

- **Component description**: Sidebar panel with recipe templates, now with drag capability.
- **Main elements**: Collapsible panel wrapping `RecipeTemplateList` with `PlannerRenderer`.
- **Handled interactions**:
  - Each template card is wrapped with `useDraggable` hook
  - Drag handle covers entire card (except action icons)
  - Shows drag overlay during drag
- **Props**: Existing props + `enableDrag?: boolean` (default true).

### PlannerRenderer (Enhanced)

- **Component description**: Individual template card renderer for planner library, now draggable.
- **Main elements**: Card wrapper with drag attributes, name, "last eaten" badge, action icons.
- **Handled interactions**:
  - Wrapped with `useDraggable` providing drag attributes
  - Action icons (calendar, wand) stop propagation to prevent drag
- **Props**: Existing + `dragHandleProps?: DraggableSyntheticListeners`.

### SlotSection (Enhanced)

- **Component description**: Planner cell representing a time slot for a specific date, now a drop zone.
- **Main elements**: Cell wrapper with `useDroppable`, empty state or meal cards.
- **Handled interactions**:
  - Wrapped with `useDroppable` providing drop attributes
  - Highlights on drag over (visual feedback with border color)
  - Shows "Replace" indicator when dragging over occupied cell
- **Validation conditions**:
  - Accept drops from templates matching `slot.slotId` allowed slots
  - Accept drops from any meal card (for grid→grid)
- **Props**: Existing + `dropZoneProps?: UseDroppableArguments`.

### GroupedMealCard (Enhanced)

- **Component description**: Meal card in planner grid, now draggable within grid.
- **Main elements**: Card with drag handle (entire card except actions menu).
- **Handled interactions**:
  - Wrapped with `useDraggable` for grid-to-grid moves
  - Shows dragging state (opacity 0.5)
  - Actions menu stops drag propagation
- **Props**: Existing + `isDragging?: boolean`, `dragHandleProps?: DraggableSyntheticListeners`.

## 5. API Contract

The frontend will interact with the following pre-existing backend endpoints and types defined in `backend/src/foodapp/features/eating_plan/`.

### Core Data Types

```typescript
// From: eating_plan/domain.py

type LinkMode = 'auto' | 'linked' | 'independent';

interface LinkInfo {
  mode: LinkMode;
  start: string; // ISO date
  end: string;   // ISO date
}

interface CellCoord {
  date: string; // ISO date
  slot_id: string; // MealSlotId
}

interface TileIdentifier {
  cell: CellCoord;
  recipe_id?: string; // RecipeId
}
```

### Endpoints and Request Payloads

**1. Add/Replace from Template (List → Grid)**
- **Endpoint**: `POST /api/eating-plan/bulk-put-from-template`
- **Payload**: `BulkPutFromTemplateRequest`
  ```typescript
  interface BulkPutFromTemplateRequest {
    template_id: string; // RecipeTemplateId
    cells: CellCoord[]; // For DnD, this will be an array with one cell
    user_ids: string[]; // Empty array for all users
    default_portion: string; // e.g., "1.00"
    link_info: LinkInfo;
  }
  ```
- **Response**: `EatingPlanEntry[]`

**2. Move Tile (Grid → Grid, to empty cell)**
- **Endpoint**: `POST /api/eating-plan/move`
- **Payload**: `MoveTileRequest`
  ```typescript
  interface MoveTileRequest {
    source_tile: TileIdentifier;
    target_cell: CellCoord;
  }
  ```
- **Response**: `EatingPlanEntry[]`

**3. Swap Tiles (Grid → Grid, to occupied cell)**
- **Endpoint**: `POST /api/eating-plan/swap`
- **Payload**: `SwapTilesRequest`
  ```typescript
  interface SwapTilesRequest {
    tile_a: TileIdentifier; // Source tile
    tile_b: TileIdentifier; // Target tile
  }
  ```
- **Response**: `{ a: EatingPlanEntry[], b: EatingPlanEntry[] }`

**4. Copy Tile (Grid → Grid, with Alt/Ctrl)**
- **Endpoint**: `POST /api/eating-plan/copy`
- **Payload**: `CopyTileRequest`
  ```typescript
  interface CopyTileRequest {
    source_tile: TileIdentifier;
    target_cell: CellCoord;
    link_info: LinkInfo; // mode will be 'linked' or 'independent'
  }
  ```
- **Response**: `EatingPlanEntry[]`

## 6. Frontend Types

The following types will be used internally by the DnD system to manage state.

```typescript
// Drag source identification
type DragSourceType = 'template' | 'mealCard';

type TemplateDragData = {
  type: 'template';
  templateId: string;
  templateName: string;
  allowedSlotIds: string[];
};

type MealCardDragData = {
  type: 'mealCard';
  recipeId: string;
  recipeName: string;
  sourceCell: CellCoord;
};

type DragData = TemplateDragData | MealCardDragData;

// Drop target identification
type DropZoneData = {
  cell: CellCoord;
  hasExistingMeal: boolean;
  existingRecipeId?: string;
};

// Modifier states
type DragModifiers = {
  alt: boolean;    // Copy linked
  ctrl: boolean;   // Copy independent
  shift: boolean;  // Open participants dialog
};
```

## 7. State Management

### Queries

- `['eating-plan', fromDate, toDate]` → `EatingPlanView` (existing, invalidated after mutations)
- `['templates', filters]` → `InfiniteData<RecipeTemplateSearchResult>` (existing, no changes)

### Mutations

Frontend mutation hooks will wrap the API calls defined in the contract.

- `usePlanFromTemplate()`: Calls `bulk-put-from-template`.
- `useMoveTile()`: Calls `move`.
- `useSwapTiles()`: Calls `swap`.
- `useCopyTile()`: Calls `copy`.

All mutation hooks will use a shared `useApiMutation` utility, implement optimistic updates based on the action, and handle rollbacks on error.

### Custom Hooks

- `usePlannerDnD()`: Main DnD orchestration hook. Translates UI drag events (source, target, modifiers) into the appropriate domain mutation (`moveTile`, `swapTiles`, etc.) and invokes it.
  - Returns `{ handleDragEnd, activeDrag }`

## 8. API Integration

### Frontend API Wrappers

A new file, `frontend/src/features/planner/services/plannerDnd.api.ts`, will contain wrappers for the DnD-related endpoints.

```typescript
import {
  // Generated API methods will need regeneration if not already up to date
  eatingPlanBulkPutFromTemplate,
  eatingPlanMove,
  eatingPlanSwap,
  eatingPlanCopy,
} from '../../../api/gen/client';
import type {
  BulkPutFromTemplateRequest,
  MoveTileRequest,
  SwapTilesRequest,
  CopyTileRequest,
  EatingPlanEntry,
  // ... other required types
} from '../../../api/gen/types.gen';

export const planFromTemplate = (
  payload: BulkPutFromTemplateRequest,
): Promise<EatingPlanEntry[]> => {
  return eatingPlanBulkPutFromTemplate({ body: payload });
};

export const moveTile = (
  payload: MoveTileRequest,
): Promise<EatingPlanEntry[]> => {
  return eatingPlanMove({ body: payload });
};

export const swapTiles = (
  payload: SwapTilesRequest,
): Promise<{ a: EatingPlanEntry[], b: EatingPlanEntry[] }> => {
  return eatingPlanSwap({ body: payload });
};

export const copyTile = (
  payload: CopyTileRequest,
): Promise<EatingPlanEntry[]> => {
  return eatingPlanCopy({ body: payload });
};
```

## 9. User Interactions

The frontend translates user drag-and-drop actions into calls to the specific backend endpoints.

### List→Grid DnD Flow (Template to Planner)

1.  User drags a recipe template card over a target cell.
2.  **Frontend Logic on Drop**:
    - Get `templateId` from drag source.
    - Get `targetCell` (`date`, `slotId`) from drop target.
    - Determine `link_mode` from modifier keys (`Alt` -> `linked`, `Ctrl` -> `independent`, otherwise `auto`).
    - Determine `user_ids` (if `Shift` is held, show user selection modal; otherwise `[]` for all users).
    - Construct `link_info` with the mode and the current view's date range.
    - Call `planFromTemplate()` mutation with a `BulkPutFromTemplateRequest`. The `cells` array will contain only the `targetCell`. This single endpoint handles both adding to an empty cell and replacing an existing meal.
3.  Grid updates optimistically, then refetches on success.

### Grid→Grid DnD Flow

1.  User drags a meal card from a source cell to a target cell.
2.  **Frontend Logic on Drop**:
    - Construct `source_tile: TileIdentifier` from the dragged item (`cell` + `recipe_id`).
    - Construct a target identifier from the drop target.
    - **Determine Action**:
      - **No Modifiers & Target Occupied → SWAP**:
        - Construct `target_tile: TileIdentifier` from the drop zone.
        - Call `swapTiles({ tile_a: source_tile, tile_b: target_tile })`.
      - **No Modifiers & Target Empty → MOVE**:
        - Get `target_cell: CellCoord` from the drop zone.
        - Call `moveTile({ source_tile, target_cell })`.
      - **`Alt` key held → COPY LINKED**:
        - Get `target_cell: CellCoord` from the drop zone.
        - Construct `link_info` with `mode: 'linked'`.
        - Call `copyTile({ source_tile, target_cell, link_info })`.
      - **`Ctrl` key held → COPY INDEPENDENT**:
        - Get `target_cell: CellCoord` from the drop zone.
        - Construct `link_info` with `mode: 'independent'`.
        - Call `copyTile({ source_tile, target_cell, link_info })`.
3.  Grid updates optimistically based on the action performed.

## 10. Implementation Steps

### Step 1: Frontend Dependencies
1.  Install `@dnd-kit` packages: `@dnd-kit/core`, `@dnd-kit/utilities`.
2.  Update `frontend/package.json`, `BUILD.bazel` files, and run `pnpm install`.
3.  Regenerate OpenAPI client if the new endpoints are not yet available.

### Step 2: Frontend DnD Infrastructure
1.  Create `plannerDnd.types.ts` with internal frontend DnD type definitions (`DragData`, etc.).
2.  Create `plannerDnd.api.ts` with API wrappers as described above.
3.  Create `usePlannerDnD.ts` hook with `onDragStart`, `onDragEnd` handlers.
4.  Create mutation hooks: `usePlanFromTemplate.ts`, `useMoveTile.ts`, `useSwapTiles.ts`, `useCopyTile.ts`.
5.  Enhance `PlannerDnDLayer.tsx` with `DndContext` and drag overlay logic.

### Step 3: Integrate DnD into Components
1.  Enhance `PlannerRenderer.tsx`: wrap with `useDraggable`, add drag handle props.
2.  Enhance `GroupedMealCard.tsx`: wrap with `useDraggable` for grid moves.
3.  Enhance `SlotSection.tsx`: wrap with `useDroppable`, add visual feedback for `isOver`.
4.  Wire drag/drop handlers in `PlannerDnDLayer` to the appropriate mutations based on source, target, and modifiers.

### Step 4: Optimistic Updates & Error Handling
1.  Implement optimistic updates in each mutation hook by manipulating the `['eating-plan', from, to]` query data.
2.  Add `onError` rollback logic to restore previous data from the `onMutate` context.
3.  Add user-facing toast notifications for success and failure scenarios.

### Step 5: Modifier Keys & Polish
1.   reliably detect Alt/Ctrl/Shift state in the `onDragEnd` handler.
2.  Pass modifier state to the `usePlannerDnD` hook to inform mutation calls.
3.  Add keyboard sensor to `DndContext` for accessibility.
4.  Add ARIA live region announcements for drag operations (e.g., "Moved item from Monday Breakfast to Tuesday Lunch").

### Step 6: Mobile Adaptations
1.  Use a `useMobileLayout()` hook to detect touch devices.
2.  Disable DnD functionality on mobile.
3.  Ensure the "Move" action in the `GroupedMealCard` actions menu is visible and functional as a fallback.

### Step 7: Testing & Validation
1.  Manually test all DnD flows: list→grid (add/replace), grid→grid (move/swap), and all modifier key variations (copy linked/independent).
2.  Verify optimistic updates are smooth and rollbacks work correctly on simulated API errors.
3.  Write Playwright E2E tests covering the main DnD user stories.

## 11. Validation Criteria (Acceptance Tests)

### List→Grid DnD
- ✅ Can drag a recipe template from the library panel.
- ✅ Drop on an empty cell calls `bulk-put-from-template`.
- ✅ Drop on an occupied cell calls `bulk-put-from-template`, replacing the existing meal.
- ✅ Auto-linking is handled by the backend via `link_mode: 'auto'` for a default drop.
- ✅ Alt key sends `link_mode: 'linked'`.
- ✅ Ctrl key sends `link_mode: 'independent'`.
- ✅ Shift key opens the participants dialog before dispatching the API call.

### Grid→Grid DnD
- ✅ Can drag a meal card to another cell.
- ✅ Drop on an occupied cell calls `swap`.
- ✅ Drop on an empty cell calls `move`.
- ✅ Alt key calls `copy` with `link_mode: 'linked'`.
- ✅ Ctrl key calls `copy` with `link_mode: 'independent'`.

### Error Handling
- ✅ Network/API errors correctly roll back optimistic updates.
- ✅ A 409 Conflict error shows a specific toast message (e.g., "Target cell is not empty").
- ✅ A 404 Not Found error shows a message and prompts a refresh.

### Accessibility & Mobile
- ✅ Keyboard navigation allows picking up and dropping items.
- ✅ ARIA live regions announce successful operations.
- ✅ DnD is disabled on mobile, with menu actions providing alternative functionality.

## 12. Tech Notes

### DnD Library Choice: @dnd-kit
- **Why**: Modern, hook-based, accessible, and supports modifiers.
- **Sensors**: Configure `PointerSensor` with a distance activation constraint to distinguish clicks from drags, and `KeyboardSensor` for a11y.

### Optimistic Updates Pattern
Use the standard `onMutate`/`onError`/`onSettled` pattern with `useMutation` from TanStack Query. Snapshot data in `onMutate`, apply the optimistic change, and use the snapshot to roll back in `onError`. Always invalidate in `onSettled` to ensure eventual consistency.
