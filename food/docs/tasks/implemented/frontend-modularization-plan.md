# Frontend Moduulrization Plan

This document outlines the plan to refactor the frontend application structure from a technical grouping (e.g., `components/`, `hooks/`) to a feature-based grouping. This change will improve code discoverability, reduce coupling, and make the codebase easier to navigate and maintain.

## 1. `features/home` ✅ Completed

The `home` feature is simple and contains only one page. We will group all related components into a `landing` sub-feature for consistency.

### Current Structure

```
frontend/src/features/home
├── components
│   ├── FeaturesGrid.tsx
│   └── HeroSection.tsx
├── index.ts
└── pages
    └── HomePage.tsx
```

### Proposed Structure

```
frontend/src/features/home
├── landing
│   ├── components
│   │   ├── FeaturesGrid.tsx
│   │   └── HeroSection.tsx
│   ├── HomePage.tsx
│   └── index.ts
└── index.ts
```

---

## 2. `features/nutrients` ✅ Completed

The `nutrients` feature consists of a few components and utils for displaying nutrient information. We'll group them under a `display` sub-feature and move shared types/utils to a `shared` directory.

### Current Structure

```
frontend/src/features/nutrients
├── components
│   ├── NutrientDisplay.tsx
│   └── NutrientsSummary.tsx
├── index.ts
├── types
│   └── nutrients.types.ts
└── utils
    └── nutrientFormatters.ts
```

### Proposed Structure

```
frontend/src/features/nutrients
├── display
│   ├── NutrientDisplay.tsx
│   └── NutrientsSummary.tsx
├── shared
│   ├── types
│   │   └── nutrients.types.ts
│   └── utils
│       └── nutrientFormatters.ts
└── index.ts
```

---

## 3. `features/planner` ✅ Completed

This is the most complex module requiring changes. Currently, it has `hooks`, `services`, and `utils` at the top level, serving multiple sub-features. The goal is to move all logic into the relevant sub-feature (`meal`, `recipe`, `view`) and create a `shared` directory for truly shared utilities.

### Current Structure

```
frontend/src/features/planner
├── hooks
│   ├── useAddMeals.ts
│   ├── useCopyTile.ts
│   ├── useMealActions.ts
│   ├── useMoveTile.ts
│   ├── useParticipantAvatars.ts
│   ├── usePlanFromTemplate.ts
│   ├── usePlannerData.ts
│   ├── useStartOfWeekPreference.ts
│   ├── useSwapTiles.ts
│   └── useUpdateRecipeMutation.ts
├── index.ts
├── meal
│   ├── MealCreatorWizardPage.tsx
│   ├── components
│   │   ├── PlacementSelectorView.tsx
│   │   ├── PlannerTile.tsx
│   │   ├── PortionsEditorView.tsx
│   │   └── RecipeEditorView.tsx
│   ├── index.ts
│   └── types.ts
├── recipe
│   ├── components
│   │   ├── PortionAssignmentForm.tsx
│   │   ├── UsageContextBanner.tsx
│   │   └── index.ts
│   ├── index.ts
│   └── pages
│       └── PlannerRecipeEditPage.tsx
├── services
│   ├── mealActions.api.ts
│   ├── mealEditor.api.ts
│   ├── planner.api.ts
│   ├── planner.queries.ts
│   ├── plannerDnd.api.ts
│   ├── plannerTemplates.api.ts
│   ├── recipe.api.ts
│   └── recipe.queries.ts
├── utils
│   ├── range.utils.ts
│   ├── searchParams.test.ts
│   ├── searchParams.ts
│   ├── viewModel.test.ts
│   └── viewModel.ts
└── view
    ├── PlannerPage.tsx
    ├── components
    │   ├── AdHocTile.tsx
    │   ├── GroupedMealCard.tsx
    │   ├── MealCardActionsMenu.tsx
    │   ├── ParticipantAvatars.tsx
    │   ├── ParticipantChip.tsx
    │   ├── PlannerDnDLayer.tsx
    │   ├── PlannerEmptyState.tsx
    │   ├── PlannerErrorState.tsx
    │   ├── PlannerGrid.tsx
    │   ├── PlannerModals.tsx
    │   ├── PlannerSkeleton.tsx
    │   ├── RecipeTemplateLibraryPanel.tsx
    │   ├── SlotProgressBar.tsx
    │   ├── SlotSection.tsx
    │   ├── WeekHeader.tsx
    │   ├── dialogs
    │   │   ├── DeleteMealDialog.tsx
    │   │   ├── RemoveEntryDialog.tsx
    │   │   └── SplitMealDialog.tsx
    │   └── modals
    │       ├── AdjustPortionsModal.tsx
    │       └── MoveMealModal.tsx
    ├── contexts
    │   ├── ModalStateContext.tsx
    │   └── PlannerModalsContext.tsx
    ├── dnd
    │   ├── plannerDnd.context.tsx
    │   ├── plannerDnd.types.ts
    │   └── usePlannerDnD.ts
    └── types.ts
```

### Proposed Structure

```
frontend/src/features/planner
├── index.ts
├── meal
│   ├── MealCreatorWizardPage.tsx
│   ├── components
│   │   ├── PlacementSelectorView.tsx
│   │   ├── PlannerTile.tsx
│   │   ├── PortionsEditorView.tsx
│   │   └── RecipeEditorView.tsx
│   ├── index.ts
│   ├── services
│   │   ├── mealActions.api.ts
│   │   └── mealEditor.api.ts
│   └── types.ts
├── recipe
│   ├── components
│   │   ├── PortionAssignmentForm.tsx
│   │   ├── UsageContextBanner.tsx
│   │   └── index.ts
│   ├── hooks
│   │   └── useUpdateRecipeMutation.ts
│   ├── index.ts
│   ├── pages
│   │   └── PlannerRecipeEditPage.tsx
│   └── services
│       ├── recipe.api.ts
│       └── recipe.queries.ts
├── shared
│   └── utils
│       └── range.utils.ts
└── view
    ├── PlannerPage.tsx
    ├── index.ts
    ├── components
    │   ├── AdHocTile.tsx
    │   ├── GroupedMealCard.tsx
    │   ├── MealCardActionsMenu.tsx
    │   ├── ParticipantAvatars.tsx
    │   ├── ParticipantChip.tsx
    │   ├── PlannerDnDLayer.tsx
    │   ├── PlannerEmptyState.tsx
    │   ├── PlannerErrorState.tsx
    │   ├── PlannerGrid.tsx
    │   ├── PlannerModals.tsx
    │   ├── PlannerSkeleton.tsx
    │   ├── RecipeTemplateLibraryPanel.tsx
    │   ├── SlotProgressBar.tsx
    │   ├── SlotSection.tsx
    │   ├── WeekHeader.tsx
    │   ├── dialogs
    │   │   ├── DeleteMealDialog.tsx
    │   │   ├── RemoveEntryDialog.tsx
    │   │   └── SplitMealDialog.tsx
    │   └── modals
    │       ├── AdjustPortionsModal.tsx
    │       └── MoveMealModal.tsx
    ├── contexts
    │   ├── ModalStateContext.tsx
    │   └── PlannerModalsContext.tsx
    ├── dnd
    │   ├── hooks
    │   │   ├── useCopyTile.ts
    │   │   ├── useMoveTile.ts
    │   │   └── useSwapTiles.ts
    │   ├── plannerDnd.context.tsx
    │   ├── plannerDnd.types.ts
    │   └── usePlannerDnD.ts
    ├── hooks
    │   ├── useAddMeals.ts
    │   ├── useMealActions.ts
    │   ├── useParticipantAvatars.ts
    │   ├── usePlanFromTemplate.ts
    │   ├── usePlannerData.ts
    │   └── useStartOfWeekPreference.ts
    ├── services
    │   ├── planner.api.ts
    │   ├── planner.queries.ts
    │   ├── plannerDnd.api.ts
    │   └── plannerTemplates.api.ts
    ├── types.ts
    └── utils
        ├── searchParams.test.ts
        ├── searchParams.ts
        ├── viewModel.test.ts
        └── viewModel.ts
```

_Note: `useProductMutations.ts` was removed as its constituent hooks are now co-located with their features._

---

## 4. `features/product_categories` ✅ Completed

This module is almost entirely focused on the "list" functionality. We will consolidate all related files into a `list` sub-feature and move reusable components to a `shared` directory.

### Current Structure

```
frontend/src/features/product_categories
├── components
│   ├── AddCategoryRow.test.tsx
│   ├── AddCategoryRow.tsx
│   ├── CategoriesPageHeader.tsx
│   ├── CategoriesTable.tsx
│   ├── CategoryDeleteDialog.tsx
│   ├── CategorySelector.tsx
│   ├── CategorySelectorField.tsx
│   ├── EditableCell.tsx
│   ├── EditableCellInput.tsx
│   ├── EditableCellTrigger.tsx
│   └── InlineCreateCategoryModal.tsx
├── hooks
│   ├── useCategoriesActions.ts
│   ├── useCategoriesListState.ts
│   ├── useDebouncedSearch.test.ts
│   ├── useDebouncedSearch.ts
│   └── useEditableCell.ts
├── index.ts
├── list
│   └── CategoriesPage.tsx
├── services
│   ├── categories.api.ts
│   └── categories.queries.ts
└── utils
    ├── nameNormalization.test.ts
    ├── nameNormalization.ts
    └── validateCategoryName.ts
```

### Proposed Structure

```
frontend/src/features/product_categories
├── index.ts
├── list
│   ├── CategoriesPage.tsx
│   ├── index.ts
│   ├── components
│   │   ├── AddCategoryRow.test.tsx
│   │   ├── AddCategoryRow.tsx
│   │   ├── CategoriesPageHeader.tsx
│   │   ├── CategoriesTable.tsx
│   │   ├── CategoryDeleteDialog.tsx
│   │   ├── EditableCell.tsx
│   │   ├── EditableCellInput.tsx
│   │   ├── EditableCellTrigger.tsx
│   │   └── InlineCreateCategoryModal.tsx
│   ├── hooks
│   │   ├── useCategoriesActions.ts
│   │   ├── useCategoriesListState.ts
│   │   ├── useDebouncedSearch.test.ts
│   │   ├── useDebouncedSearch.ts
│   │   └── useEditableCell.ts
│   ├── services
│   │   ├── categories.api.ts
│   │   └── categories.queries.ts
│   └── utils
│       ├── nameNormalization.test.ts
│       ├── nameNormalization.ts
│       └── validateCategoryName.ts
└── shared
    └── components
        ├── CategorySelector.tsx
        └── CategorySelectorField.tsx
```

---

## 5. `features/products` ✅ Completed

The `products` module is already well-structured with functional grouping (`create`, `details`, `list`). The only improvement is to move the mutation hooks from the top-level `services` directory to the sub-features where they are used.

### Current Structure

```
frontend/src/features/products
├── create
│   ├── NewProductPage.tsx
│   └── index.ts
├── details
│   ├── ProductDetailsPage.tsx
│   ├── components
│   │   ├── ProductDetailsDialogs.tsx
│   │   └── ProductDetailsHeader.tsx
│   ├── hooks
│   │   ├── useProductDetailsActions.ts
│   │   └── useProductDetailsState.ts
│   └── index.ts
├── form
│   ├── components
│   │   └── ProductForm.tsx
│   ├── hooks
│   │   └── useProductForm.ts
│   ├── index.ts
│   └── utils
│       ├── productForm.utils.ts
│       ├── productFormTransformers.test.ts
│       ├── productFormTransformers.ts
│       ├── productFormValidation.test.ts
│       └── productFormValidation.ts
├── index.ts
├── list
│   ├── ProductsPage.tsx
│   ├── components
│   │   ├── FiltersBar.tsx
│   │   ├── ProductsCardsList.tsx
│   │   ├── ProductsListDialogs.tsx
│   │   ├── ProductsListHeader.tsx
│   │   ├── ProductsTable.tsx
│   │   └── ProductsTableSkeleton.tsx
│   ├── hooks
│   │   ├── useCategoryFilterLabel.ts
│   │   ├── useHighlightNewProduct.ts
│   │   ├── useProductsActions.ts
│   │   ├── useProductsListData.ts
│   │   ├── useProductsListState.ts
│   │   ├── useProductsPageActions.ts
│   │   ├── useProductsSearchState.test.ts
│   │   ├── useProductsSearchState.ts
│   │   ├── useProductsSorting.test.ts
│   │   ├── useProductsSorting.ts
│   │   └── useTableRowClick.ts
│   └── index.ts
├── services
│   ├── products.api.ts
│   ├── products.queries.ts
│   ├── useArchiveProductMutation.ts
│   ├── useDeleteProductMutation.ts
│   ├── useProductMutations.ts
│   └── useProductUpdateMutation.ts
└── shared
    ├── components
    │   ├── CategoryMultiSelect.tsx
    │   ├── DuplicateConflictDialog.tsx
    │   ├── NutritionWarningAlert.tsx
    │   ├── RestrictDeleteDialog.tsx
    │   └── RowActionsMenu.tsx
    ├── config
    │   └── productsTableColumns.tsx
    ├── hooks
    │   └── useCategoryFilterLabel.ts
    ├── index.ts
    ├── types
    │   ├── CategoryOption.ts
    │   ├── ProductListItem.ts
    │   └── index.ts
    └── utils
        ├── categoryDisplay.ts
        ├── historyState.utils.ts
        ├── listState.url.test.ts
        ├── listState.url.ts
        ├── nutritionCalculations.test.ts
        ├── nutritionCalculations.ts
        ├── productErrorHandling.ts
        ├── productQueryInvalidation.ts
        ├── productQueryMatchers.ts
        ├── products.mappers.ts
        └── tableHelpers.ts
```

### Proposed Structure

```
frontend/src/features/products
├── create
│   ├── NewProductPage.tsx
│   └── index.ts
├── details
│   ├── ProductDetailsPage.tsx
│   ├── components
│   │   ├── ProductDetailsDialogs.tsx
│   │   └── ProductDetailsHeader.tsx
│   ├── hooks
│   │   ├── useDeleteProductMutation.ts
│   │   ├── useProductDetailsActions.ts
│   │   └── useProductDetailsState.ts
│   └── index.ts
├── form
│   ├── components
│   │   └── ProductForm.tsx
│   ├── hooks
│   │   ├── useProductForm.ts
│   │   └── useProductUpdateMutation.ts
│   ├── index.ts
│   └── utils
│       ├── productForm.utils.ts
│       ├── productFormTransformers.test.ts
│       ├── productFormTransformers.ts
│       ├── productFormValidation.test.ts
│       └── productFormValidation.ts
├── index.ts
├── list
│   ├── ProductsPage.tsx
│   ├── components
│   │   ├── FiltersBar.tsx
│   │   ├── ProductsCardsList.tsx
│   │   ├── ProductsListDialogs.tsx
│   │   ├── ProductsListHeader.tsx
│   │   ├── ProductsTable.tsx
│   │   └── ProductsTableSkeleton.tsx
│   ├── hooks
│   │   ├── useArchiveProductMutation.ts
│   │   ├── useCategoryFilterLabel.ts
│   │   ├── useHighlightNewProduct.ts
│   │   ├── useProductsActions.ts
│   │   ├── useProductsListData.ts
│   │   ├── useProductsListState.ts
│   │   ├── useProductsPageActions.ts
│   │   ├── useProductsSearchState.test.ts
│   │   ├── useProductsSearchState.ts
│   │   ├── useProductsSorting.test.ts
│   │   ├── useProductsSorting.ts
│   │   └── useTableRowClick.ts
│   └── index.ts
├── services
│   ├── products.api.ts
│   └── products.queries.ts
└── shared
    ├── components
    │   ├── CategoryMultiSelect.tsx
    │   ├── DuplicateConflictDialog.tsx
    │   ├── NutritionWarningAlert.tsx
    │   ├── RestrictDeleteDialog.tsx
    │   └── RowActionsMenu.tsx
    ├── config
    │   └── productsTableColumns.tsx
    ├── hooks
    │   └── useCategoryFilterLabel.ts
    ├── index.ts
    ├── types
    │   ├── CategoryOption.ts
    │   ├── ProductListItem.ts
    │   └── index.ts
    └── utils
        ├── categoryDisplay.ts
        ├── historyState.utils.ts
        ├── listState.url.test.ts
        ├── listState.url.ts
        ├── nutritionCalculations.test.ts
        ├── nutritionCalculations.ts
        ├── productErrorHandling.ts
        ├── productQueryInvalidation.ts
        ├── productQueryMatchers.ts
        ├── products.mappers.ts
        └── tableHelpers.ts
```

_Note: `useProductMutations.ts` was removed as its constituent hooks are now co-located with their features._

---

## 6. `features/users` ✅ Completed

The `users` module contains several sub-features (`auth`, `profile`, `sessions`) that follow technical grouping. We will refactor each of them to group files by functionality.

### 6.1 `users/auth`

Group files by specific auth action: `login`, `register`, `change-password`.

#### Current Structure

```
frontend/src/features/users/auth
├── components
│   ├── AuthCard.tsx
│   ├── ChangePasswordSuccess.tsx
│   └── PasswordInput.tsx
├── forms
│   ├── ChangePasswordForm.tsx
│   ├── LoginForm.tsx
│   └── RegisterForm.tsx
├── hooks
│   └── useChangePassword.ts
└── pages
    ├── AccountDeletedPage.tsx
    ├── ChangePasswordPage.tsx
    ├── LoginPage.tsx
    └── RegisterPage.tsx
```

#### Proposed Structure

```
frontend/src/features/users/auth
├── account-deleted
│   ├── AccountDeletedPage.tsx
│   └── index.ts
├── change-password
│   ├── ChangePasswordPage.tsx
│   ├── index.ts
│   ├── components
│   │   ├── ChangePasswordForm.tsx
│   │   └── ChangePasswordSuccess.tsx
│   └── hooks
│       └── useChangePassword.ts
├── login
│   ├── LoginPage.tsx
│   ├── index.ts
│   └── components
│       └── LoginForm.tsx
├── register
│   ├── RegisterPage.tsx
│   ├── index.ts
│   └── components
│       └── RegisterForm.tsx
├── shared
│   └── components
│       ├── AuthCard.tsx
│       └── PasswordInput.tsx
```

### 6.2 `users/profile`

Group all files related to the profile page under a `view` sub-directory.

#### Current Structure

```
frontend/src/features/users/profile
├── components
│   ├── ProfileView.tsx
│   └── tabs
│       ├── ProfileTab.tsx
│       ├── SecurityTab.tsx
│       └── SettingsTab.tsx
├── constants
│   └── profileTabs.ts
├── pages
│   └── ProfilePage.tsx
└── types
    └── profileForm.types.ts
```

#### Proposed Structure

```
frontend/src/features/users/profile
├── view
│   ├── ProfilePage.tsx
│   ├── index.ts
│   ├── components
│   │   ├── ProfileView.tsx
│   │   └── tabs
│   │       ├── ProfileTab.tsx
│   │       ├── SecurityTab.tsx
│   │       └── SettingsTab.tsx
│   ├── constants
│   │   └── profileTabs.ts
│   └── types
│       └── profileForm.types.ts
```

### 6.3 `users/sessions`

Group all files related to the sessions page under a `view` sub-directory.

#### Current Structure

```
frontend/src/features/users/sessions
├── components
│   ├── LogoutAllDialog.tsx
│   ├── RevokeSessionDialog.tsx
│   ├── SessionItem.tsx
│   ├── SessionsList.tsx
│   ├── SessionsTable.tsx
│   └── index.ts
├── hooks
│   └── useSessions.ts
├── pages
│   └── SessionsPage.tsx
└── types
    └── index.ts
```

#### Proposed Structure

```
frontend/src/features/users/sessions
├── view
│   ├── SessionsPage.tsx
│   ├── index.ts
│   ├── components
│   │   ├── LogoutAllDialog.tsx
│   │   ├── RevokeSessionDialog.tsx
│   │   ├── SessionItem.tsx
│   │   ├── SessionsList.tsx
│   │   ├── SessionsTable.tsx
│   │   └── index.ts
│   ├── hooks
│   │   └── useSessions.ts
│   └── types
│       └── index.ts
```
