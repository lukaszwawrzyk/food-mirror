# Products Feature Refactoring Plan

This document outlines the step-by-step plan to refactor the `products` feature from a type-first to a feature-first (functional slicing) structure.

## Goal

The goal is to improve the organization, scalability, and maintainability of the `products` feature by grouping files by their functional purpose rather than their technical type. This aligns with the "Approach 1: Feature-First (Functional Slicing)" from the analysis document, with the modification that pages are located inside their respective feature slices.

## Target Directory Structure

The final directory structure will be as follows:

```
frontend/src/features/products/
├── create/
│   ├── NewProductPage.tsx
│   └── index.ts
├── details/
│   ├── components/
│   │   ├── ProductDetailsDialogs.tsx
│   │   └── ProductDetailsHeader.tsx
│   ├── hooks/
│   │   ├── useProductDetailsActions.ts
│   │   └── useProductDetailsState.ts
│   ├── ProductDetailsPage.tsx
│   └── index.ts
├── form/
│   ├── components/
│   │   └── ProductForm.tsx
│   ├── hooks/
│   │   └── useProductForm.ts
│   └── utils/
│       ├── productForm.utils.ts
│       ├── productFormTransformers.ts
│       └── productFormValidation.ts
├── list/
│   ├── components/
│   │   ├── FiltersBar.tsx
│   │   ├── ProductsCardsList.tsx
│   │   ├── ProductsListDialogs.tsx
│   │   ├── ProductsListHeader.tsx
│   │   ├── ProductsTable.tsx
│   │   └── ProductsTableSkeleton.tsx
│   ├── hooks/
│   │   ├── useCategoryFilterLabel.ts
│   │   ├── useHighlightNewProduct.ts
│   │   ├── useProductsActions.ts
│   │   ├── useProductsListData.ts
│   │   ├── useProductsListState.ts
│   │   ├── useProductsPageActions.ts
│   │   ├── useProductsSearchState.ts
│   │   ├── useProductsSorting.ts
│   │   └── useTableRowClick.ts
│   ├── ProductsPage.tsx
│   └── index.ts
├── services/
│   ├── products.api.ts
│   └── products.queries.ts
├── shared/
│   ├── components/
│   │   ├── DuplicateConflictDialog.tsx
│   │   ├── NutritionWarningAlert.tsx
│   │   └── RowActionsMenu.tsx
│   ├── config/
│   │   └── productsTableColumns.tsx
│   └── utils/
│       ├── categoryDisplay.ts
│       ├── historyState.utils.ts
│       ├── listState.url.ts
│       ├── nutritionCalculations.ts
│       ├── productErrorHandling.ts
│       ├── productQueryInvalidation.ts
│       ├── productQueryMatchers.ts
│       └── products.mappers.ts
└── index.ts
```

## Refactoring Steps

### 1. Create New Directories

Create the new directory structure as defined in the "Target Directory Structure" section.

### 2. Move Files

Move the existing files to their new locations according to the plan below.

| From                                     | To                                                              |
| ---------------------------------------- | --------------------------------------------------------------- |
| `pages/NewProductPage.tsx`               | `create/NewProductPage.tsx`                                     |
| `pages/ProductDetailsPage.tsx`           | `details/ProductDetailsPage.tsx`                                |
| `components/ProductDetailsDialogs.tsx`   | `details/components/ProductDetailsDialogs.tsx`                  |
| `components/ProductDetailsHeader.tsx`    | `details/components/ProductDetailsHeader.tsx`                   |
| `hooks/useProductDetailsActions.ts`      | `details/hooks/useProductDetailsActions.ts`                     |
| `hooks/useProductDetailsState.ts`        | `details/hooks/useProductDetailsState.ts`                       |
| `components/ProductForm.tsx`             | `form/components/ProductForm.tsx`                               |
| `hooks/useProductForm.ts`                | `form/hooks/useProductForm.ts`                                  |
| `utils/productForm.utils.ts`             | `form/utils/productForm.utils.ts`                               |
| `utils/productFormTransformers.ts`       | `form/utils/productFormTransformers.ts`                         |
| `utils/productFormValidation.ts`         | `form/utils/productFormValidation.ts`                           |
| `routes/ProductsPage.tsx`                | `list/ProductsPage.tsx`                                         |
| `components/FiltersBar.tsx`              | `list/components/FiltersBar.tsx`                                |
| `components/ProductsCardsList.tsx`       | `list/components/ProductsCardsList.tsx`                         |
| `components/ProductsListDialogs.tsx`     | `list/components/ProductsListDialogs.tsx`                       |
| `components/ProductsListHeader.tsx`      | `list/components/ProductsListHeader.tsx`                        |
| `components/ProductsTable.tsx`           | `list/components/ProductsTable.tsx`                             |
| `components/ProductsTableSkeleton.tsx`   | `list/components/ProductsTableSkeleton.tsx`                     |
| `hooks/useCategoryFilterLabel.ts`        | `list/hooks/useCategoryFilterLabel.ts`                          |
| `hooks/useHighlightNewProduct.ts`        | `list/hooks/useHighlightNewProduct.ts`                          |
| `hooks/useProductsActions.ts`            | `list/hooks/useProductsActions.ts`                              |
| `hooks/useProductsListData.ts`           | `list/hooks/useProductsListData.ts`                             |
| `hooks/useProductsListState.ts`          | `list/hooks/useProductsListState.ts`                            |
| `hooks/useProductsPageActions.ts`        | `list/hooks/useProductsPageActions.ts`                          |
| `hooks/useProductsSearchState.ts`        | `list/hooks/useProductsSearchState.ts`                          |
| `hooks/useProductsSorting.ts`            | `list/hooks/useProductsSorting.ts`                              |
| `hooks/useTableRowClick.ts`              | `list/hooks/useTableRowClick.ts`                                |
| `services/products.api.ts`               | `services/products.api.ts` (no change)                          |
| `hooks/products.queries.ts`              | `services/products.queries.ts`                                  |
| `hooks/useArchiveProductMutation.ts`     | `services/useArchiveProductMutation.ts` (or merge into queries) |
| `hooks/useDeleteProductMutation.ts`      | `services/useDeleteProductMutation.ts` (or merge into queries)  |
| `hooks/useProductMutations.ts`           | `services/useProductMutations.ts` (or merge into queries)       |
| `hooks/useProductUpdateMutation.ts`      | `services/useProductUpdateMutation.ts` (or merge into queries)  |
| `components/DuplicateConflictDialog.tsx` | `shared/components/DuplicateConflictDialog.tsx`                 |
| `components/NutritionWarningAlert.tsx`   | `shared/components/NutritionWarningAlert.tsx`                   |
| `components/RowActionsMenu.tsx`          | `shared/components/RowActionsMenu.tsx`                          |
| `config/productsTableColumns.tsx`        | `shared/config/productsTableColumns.tsx`                        |
| `utils/categoryDisplay.ts`               | `shared/utils/categoryDisplay.ts`                               |
| `utils/historyState.utils.ts`            | `shared/utils/historyState.utils.ts`                            |
| `utils/listState.url.ts`                 | `shared/utils/listState.url.ts`                                 |
| `utils/nutritionCalculations.ts`         | `shared/utils/nutritionCalculations.ts`                         |
| `utils/productErrorHandling.ts`          | `shared/utils/productErrorHandling.ts`                          |
| `utils/productQueryInvalidation.ts`      | `shared/utils/productQueryInvalidation.ts`                      |
| `utils/productQueryMatchers.ts`          | `shared/utils/productQueryMatchers.ts`                          |
| `utils/products.mappers.ts`              | `shared/utils/products.mappers.ts`                              |

_Note: Test files should be moved along with their corresponding source files._

### 3. Update Imports

After moving the files, update all import statements within the moved files and across the rest of the application (e.g., in router configuration) to reflect the new file locations.

### 4. Create Index Files

Create `index.ts` files in each feature slice (`create`, `details`, `list`) to export the respective page components. This will allow for cleaner imports elsewhere.

Example for `list/index.ts`:

```typescript
export * from "./ProductsPage";
```

### 5. Clean Up Old Directories

Once all files have been moved and imports have been updated, delete the now-empty directories:

- `frontend/src/features/products/components`
- `frontend/src/features/products/config`
- `frontend/src/features/products/hooks`
- `frontend/src/features/products/pages`
- `frontend/src/features/products/routes`
- `frontend/src/features/products/utils`

### 6. Verification

Run the application, linter, and tests to ensure that the refactoring was successful and did not introduce any regressions.

```bash
./check.sh --detailed --no-docker
```
