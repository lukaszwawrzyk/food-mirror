# Frontend Implementation Plan: Units System

## 1. Overview

This document outlines the plan to implement the Units System in the frontend. The goal is to transition from a "grams-only" world to a flexible system where products can have custom units (e.g., "Piece", "Can") and these units can be used in recipes and displayed on shopping lists.

## 2. Architecture & Shared State

To ensure unit information is easily available across the application without redundant fetching, we will leverage **TanStack Query** with aggressive caching.

### 2.1. Global Unit Types Cache
*   **Query Hook:** `useUnitTypes()` in `src/features/units/hooks/useUnitTypes.ts`.
*   **Strategy:** Fetch all `UnitType`s from `/api/units/types` on first use. Set `staleTime: Infinity` (or a very long duration) since unit types are static system-wide configuration.
*   **Access:** Components will use this hook to resolve `unitTypeId` to a human-readable name (e.g., "Piece").

### 2.2. Shared Utilities
*   **Refactoring:** Rename `mass.utils.ts` to `amount.utils.ts`.
*   **New Types:** Transition usage from `Mass` (grams only) to `ProductAmount` (quantity + unit).
*   **Helpers:**
    *   `formatAmount(amount: ProductAmount, unitTypes: UnitType[])`: Standardized formatter.
    *   `toGrams(amount: ProductAmount)`: Helper for legacy calculations where needed.

## 3. Implementation Steps

### Step 1: Type Fixes & Refactoring (The "Green Build")
**Goal:** Restore a passing build by adapting existing code to the new API structures. Initially, we will treat all units as "Grams" where UI controls for units don't exist yet.

1.  **Shared Utils:**
    *   Refactor `features/shopping/shared/utils/mass.utils.ts` -> `features/shared/utils/amount.utils.ts`.
    *   Implement helpers to create "Gram" amounts (`{ quantity: X, unit: { unitTypeId: null, gramsPerUnit: 1 } }`).
2.  **Recipe Feature Repair:**
    *   Update `recipeForm.utils.ts`:
        *   Update `RecipeIngredientFormValues` to include `unitTypeId` and `gramsPerUnit`.
        *   Update mappers to convert between `ProductAmount` and form values.
        *   Fix `computeIngredientNutrients` to use the new amount structure.
    *   Update `RecipeEditorView`, `IngredientsListReadOnly`, `IngredientsTableReadOnly` to read from `.amount` instead of `.mass`.
3.  **Shopping Feature Repair:**
    *   Update `viewModel.ts`, `unpurchased.utils.ts`, and `itemDetail.utils.ts` to handle `ProductAmount`.
    *   Fix `ItemDetailForm` and `ItemDetailOverlay` to handle the new object structure (keeping it read-only or basic for now).

### Step 2: Global Unit Data Integration
1.  Create `src/features/units` slice.
2.  Implement `useUnitTypes` query hook.
3.  Create a `UnitLabel` component for easy display (`<UnitLabel unitTypeId="..." />`).

### Step 3: Product Management (Defining Units)
**Goal:** Allow users to define custom units on products.

1.  **Update `ProductForm`:**
    *   Add "Units" section.
    *   UI to add/remove `ProductUnit` entries (Unit Type + Grams per Unit).
    *   UI to set Default Units for "Cooking" and "Shopping".
2.  **Validation:** Ensure grams per unit is > 0.

### Step 4: Recipe Editor (Using Units)
**Goal:** Enable users to select units in recipes.

1.  **Ingredient Row Update:**
    *   Add a `Select` for units.
    *   Options: "Grams" (default) + any units defined on the selected Product.
2.  **Logic:**
    *   When a unit is selected, update `unitTypeId` and `gramsPerUnit` in the form state.
    *   If switching back to grams, reset `gramsPerUnit` to 1.

### Step 5: Shopping List Display
**Goal:** Display proper units in the shopping list.

1.  **List Item Rendering:**
    *   Update `ShoppingListItem` component.
    *   If `unitTypeId` is present, display `{quantity} {UnitName}`.
    *   If `unitTypeId` is null, display `{quantity} g`.
2.  **Edit Overlay:**
    *   Allow editing the quantity.
    *   Display the current unit (read-only in MVP for the edit overlay, or allow switching if backend supports it).

## 4. Detailed File Changes (Step 1 Focus)

*   `frontend/src/features/shopping/shared/utils/mass.utils.ts` -> Rename/Refactor.
*   `frontend/src/features/recipes/shared/utils/recipeForm.utils.ts`: Heavy refactor of form values and mappers.
*   `frontend/src/features/planner/meal/components/RecipeEditorView.tsx`: Prop updates.
*   `frontend/src/features/shopping/item-detail/components/ItemDetailForm.tsx`: Prop updates.
