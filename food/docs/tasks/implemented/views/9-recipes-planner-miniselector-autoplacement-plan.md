# View Implementation Plan: Planner Mini-Selector & Auto-Placement

## 1. Overview

This document outlines the implementation plan for two features designed to accelerate meal planning:
1.  **Mini-Selector**: A bulk-placement tool for adding a single recipe template to multiple planner cells at once.
2.  **Auto-Placement ("Wand")**: A one-click action to place a recipe template into the next available, compatible slot.

These features directly address steps 5 and 6 of the UI Rework Plan, building upon the existing planner grid and API.

**Key Features:**
- **Mini-Selector**: A dialog with a 7×3 grid representing the visible week, allowing multi-selection of cells for bulk replacement.
- **Auto-Placement**: A "magic wand" icon on recipe template cards that triggers an API call to find and fill a free slot.
- Both features will use existing, dedicated backend endpoints.
- User feedback will be provided via optimistic updates and toast notifications.

## 2. View Routing

No new routes. All changes enhance the existing `/planner` page and its components.

## 3. Component Structure

```
PlannerPage
├── RecipeTemplateLibraryPanel
│   └── RecipeTemplateList
│       └── PlannerRenderer (Enhanced with "wand" action)
├── PlannerGrid (existing)
└── MiniSelectorDialog (NEW)
```

## 4. Component Details

### PlannerRenderer (Enhanced)

- **Component description**: The renderer for a recipe template card in the planner's library sidebar (`PlannerTemplateRenderer.tsx`).
- **Existing Functionality**: The component already renders two action icons:
  - A `CalendarIcon` that calls the `onOpenMiniSelector` prop.
  - A `SparklesIcon` ("wand") that calls the `onQuickAutoPlace` prop.
- **Task**: The main task is to implement the logic within the parent component (`PlannerPage` or `RecipeTemplateLibraryPanel`) that passes down the functions for `onOpenMiniSelector` and `onQuickAutoPlace` to handle opening the dialog and triggering the mutation, respectively.

### MiniSelectorDialog (New)

- **Component description**: A modal dialog, triggered by the `CalendarIcon` on a recipe template, for placing that recipe in multiple slots. It will be built using the existing `shadcn/ui` `Dialog` component.
- **Main elements**:
  - **Dialog Title**: "Place '{templateName}' in multiple slots".
  - **Dynamic Grid**: A grid of checkboxes or toggle buttons. The grid dimensions are determined by the planner's context:
    - **Rows**: One row for each day in the planner's currently visible date range. Rows will be labeled with the day of the week (e.g., "Monday", "Tuesday").
    - **Columns**: One column for each available `MealSlot` provided to the component. Columns will be labeled with the slot name (e.g., "Breakfast", "Lunch").
    - Each cell corresponds to a `(date, slotId)` coordinate.
    - Cells already containing a meal will be visually distinct (e.g., different color, icon) to indicate an overwrite will occur.
  - **Action Buttons**: "Place", "Cancel".
- **Handled interactions**:
  - Users can select/deselect multiple cells in the grid.
  - Clicking "Place" triggers the `useBulkPutFromTemplate` mutation with the array of selected `CellCoord`.
  - Clicking "Cancel" or closing the dialog dismisses it.
- **State Management**:
  - The dialog will need access to the planner's date range (`fromDate`, `toDate`) and the list of all `MealSlot[]` to build the grid.
  - It also requires the `EatingPlanView` data to render the occupancy status of each cell.
- **Props**:
  - `isOpen: boolean`
  - `onOpenChange: (isOpen: boolean) => void`
  - `template: RecipeTemplate`
  - `plannerView: EatingPlanView`
  - `dateRange: { from: string, to: string }`
  - `mealSlots: MealSlot[]`

## 5. API Contract

The frontend will use the following existing backend endpoints.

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
```

### Endpoints and Request Payloads

**1. Mini-Selector: Bulk Put from Template**
- **Endpoint**: `POST /api/eating-plan/bulk-put-from-template`
- **Payload**: `BulkPutFromTemplateRequest`
  ```typescript
  interface BulkPutFromTemplateRequest {
    template_id: string; // RecipeTemplateId
    cells: CellCoord[]; // The array of selected cells from the dialog
    user_ids: string[]; // Default to [] for all users
    default_portion: string; // e.g., "1.00"
    link_info: LinkInfo; // mode will be 'auto'
  }
  ```
- **Response**: `EatingPlanEntry[]`

**2. Auto-Placement: Auto-Place from Template**
- **Endpoint**: `POST /api/eating-plan/auto-place-from-template`
- **Payload**: `AutoPlaceFromTemplateRequest`
  ```typescript
  interface AutoPlaceFromTemplateRequest {
    template_id: string; // RecipeTemplateId
    allowed_slot_ids: string[] | null; // From template domain object
    user_ids: string[]; // Default to [] for all users
    default_portion: string; // e.g., "1.00"
    link_info: LinkInfo; // mode will be 'auto'
  }
  ```
- **Response**: `EatingPlanEntry[]` (will contain the single new entry)

## 6. State Management

### Queries

- `['eating-plan', fromDate, toDate]`: This existing query will be the source of truth for the planner grid and the mini-selector's occupancy view. It will be invalidated after successful mutations to reflect the changes.

### Mutations

New TanStack Query mutation hooks will be created to wrap the API calls.

- `useBulkPutFromTemplate()`:
  - Calls the `bulk-put-from-template` endpoint.
  - On success, it will invalidate the main planner query.
  - Implements optimistic updates by adding/replacing entries in the query cache.
- `useAutoPlaceFromTemplate()`:
  - Calls the `auto-place-from-template` endpoint.
  - On success, it will invalidate the planner query and show a toast notification (e.g., "Recipe placed in Tuesday's Lunch").
  - Optimistic update is possible if the response is predictable, but a simple invalidation is sufficient for MVP.

## 7. Implementation Steps

### Step 1: API Client & Hooks
1.  Ensure the OpenAPI client is up-to-date with the `bulkPutFromTemplate` and `autoPlaceFromTemplate` endpoints. If not, run `./update_openapi_client.sh`.
2.  Create `frontend/src/features/planner/hooks/useBulkPutFromTemplate.ts`.
3.  Create `frontend/src/features/planner/hooks/useAutoPlaceFromTemplate.ts`.
4.  Implement the mutation logic, including `onMutate` for optimistic updates and `onSettled` for query invalidation.

### Step 2: Mini-Selector Implementation
1.  Create the `MiniSelectorDialog.tsx` component in `frontend/src/features/planner/components/`.
2.  Build the 7×3 grid using CSS Grid. The data will be derived from the current week's dates and the 3 standard meal slots.
3.  Use the `plannerView` prop to check if `plan.entries[date][slotId]` exists to determine the "occupied" state for each cell.
4.  Manage the selected cells in a local component state (e.g., `useState<CellCoord[]>([])`).
5.  On "Place" button click, call the `useBulkPutFromTemplate` mutation with the selected cells and the template ID.
6.  Wire up the dialog to an action button on the `PlannerRenderer` card.

### Step 3: Auto-Placement (Wand) Implementation
1.  Add a new `Wand2` icon button to the `PlannerRenderer.tsx` component.
2.  On click, invoke the `useAutoPlaceFromTemplate` mutation, passing the `template_id` and `allowed_slot_ids` from the template data.
3.  In the `onSuccess` callback of the mutation, use the `sonner` toast library to display a confirmation message indicating where the item was placed (e.g., by inspecting the returned `EatingPlanEntry[]`).

### Step 4: Testing and Validation
1.  Manually test the mini-selector:
    - Verify that occupied cells are visually distinct.
    - Select multiple empty cells and confirm they are filled.
    - Select multiple occupied cells and confirm they are replaced.
    - Select a mix of empty and occupied cells.
2.  Manually test the auto-placement wand:
    - Use on a template with no slot restrictions; verify it fills the first available slot (e.g., Monday Breakfast).
    - Use on a template restricted to "Dinner"; verify it finds the first free dinner slot.
    - Verify a toast message appears with the correct location.
3.  Write Playwright E2E tests for both features.

## 8. Validation Criteria

- ✅ Mini-selector dialog opens and correctly displays the current week's grid.
- ✅ Occupied slots in the mini-selector are clearly marked.
- ✅ Clicking "Place" in the mini-selector calls `bulkPutFromTemplate` and correctly updates the planner.
- ✅ Clicking the "wand" icon calls `autoPlaceFromTemplate`.
- ✅ The "wand" places the recipe in the correct slot according to availability and restrictions.
- ✅ A success toast is shown after auto-placement.
- ✅ Optimistic updates are smooth, and errors correctly roll back the UI state.
