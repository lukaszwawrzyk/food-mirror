# View Implementation Plan: Planner Actions Menu Updates

## 1. Overview

This document outlines the plan to update the `MealCardActionsMenu` component, as described in step 8 of the UI Rework Plan. The primary change is the addition of an "Unlink from week" action. This action will allow users to duplicate a shared meal recipe for a specific day, effectively isolating it from other occurrences in the same week.

This builds on the existing "Split" functionality, but provides a more explicit action for unlinking a meal that is shared across multiple days.

**Key Features:**
- A new "Unlink from week" action in the `MealCardActionsMenu`.
- The action will clone the underlying recipe for all participants of the meal on that specific day.
- The action will be disabled if the meal is not shared with any other day in the visible planner range.

## 2. View Routing

No new routes. All changes are on the `/planner` page.

## 3. Component Structure

```
PlannerPage
└── PlannerGrid
    └── SlotSection
        └── GroupedMealCard
            └── MealCardActionsMenu (Enhanced)
```

## 4. Component Details

### MealCardActionsMenu (Enhanced)

- **Component description**: The dropdown menu on each meal card in the planner.
- **New Functionality**:
  - A new dropdown item, "Edit Recipe", will be added. This will navigate the user to `/planner/recipe/:recipeId` to edit the underlying recipe, as detailed in the "Planner Ad-hoc Creation & Recipe Editing" plan.
  - A new dropdown item, "Unlink from week", will be added.
  - This item will trigger a new mutation that calls the `split-by-day` backend endpoint.
- **State Management**:
  - The component will need to determine if the meal is shared across multiple days in the current view to enable/disable the "Unlink from week" button. This can be derived from the `EatingPlanView` data available in the `PlannerPage`. The `recipeId` of the meal will be used to find other occurrences.

## 5. API Contract

The frontend will use an existing backend endpoint.

### Endpoint and Request

- **Endpoint**: `POST /api/eating-plan/entries/{entry_id}/split-by-day`
- **Payload**: None. The `entry_id` from one of the meal's entries is passed in the URL.
- **Response**: `EatingPlanEntry[]` - the list of updated entries for that day.

This endpoint already exists and is implemented in the backend. It clones the recipe for all entries on a specific day and slot that share the same original recipe.

## 6. State Management

### Queries

- `['eating-plan', fromDate, toDate]`: This query will be invalidated on success to reflect the change. The new entries will have a new `recipeId`.

### Mutations

A new mutation will be added to the `useMealActions` hook.

- `useSplitMealByDay()`:
  - Calls the `split-by-day` endpoint.
  - On success, invalidates the planner query.
  - Will show a success toast: "Meal has been unlinked for this day."

## 7. Implementation Steps

### Step 1: Update API Hooks
1.  Add a `splitMealByDay` mutation to the `useMealActions` hook in `frontend/src/features/planner/hooks/useMealActions.ts`.
2.  This new mutation will call the `eatingPlanSplitMealByDay` method from the generated API client.

### Step 2: Enhance MealCardActionsMenu
1.  In `MealCardActionsMenu.tsx`, add a new `DropdownMenuItem` for "Unlink from week".
2.  The `onSelect` handler for this item will call the new `splitMealByDay` mutation. It can use the `entryId` of the first participant in the meal.
3.  Add logic to determine if the action should be disabled. This involves:
    - Getting the `recipeId` from the `meal` prop.
    - Getting the full planner data (`EatingPlanView`).
    - Counting how many days in the current view contain an entry with the same `recipeId`.
    - If the count is 1 or less, the button should be disabled.

### Step 3: Testing and Validation
1.  Manually test the new action:
    - Add the same recipe to multiple days in a week.
    - Use "Unlink from week" on one of them.
    - Verify that editing the unlinked meal does not affect the others.
    - Verify the action is disabled for meals that only appear once in the week.
2.  Write a Playwright E2E test for this scenario.

## 8. Validation Criteria

- ✅ A new "Unlink from week" option is present in the meal actions menu.
- ✅ The option is disabled if the meal is not present on other days in the current view.
- ✅ Clicking the option calls the `POST /api/eating-plan/entries/{entry_id}/split-by-day` endpoint.
- ✅ After unlinking, changes to the unlinked meal do not affect other instances of the original meal.
