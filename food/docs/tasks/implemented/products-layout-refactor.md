You are a software architecture analyst tasked with analyzing a frontend codebase structure and proposing logical reorganization options. You will analyze the current file organization in the products and products_categories features and suggest better grouping strategies.

<code_structure>

```
frontend/src/features/
├── product_categories/
│   ├── components/
│   │   ├── AddCategoryRow.test.tsx
│   │   ├── AddCategoryRow.tsx
│   │   ├── CategoriesPageHeader.tsx
│   │   ├── CategoriesTable.tsx
│   │   ├── CategoryDeleteDialog.test.tsx
│   │   ├── CategoryDeleteDialog.tsx
│   │   ├── CategorySelector.tsx
│   │   ├── CategorySelectorField.tsx
│   │   ├── EditableCell.test.tsx
│   │   ├── EditableCell.tsx
│   │   ├── EditableCellInput.tsx
│   │   ├── EditableCellTrigger.tsx
│   │   └── InlineCreateCategoryModal.tsx
│   ├── hooks/
│   │   ├── categories.queries.ts
│   │   ├── useCategoriesActions.ts
│   │   ├── useCategoriesListState.ts
│   │   ├── useDebouncedSearch.ts
│   │   └── useEditableCell.ts
│   ├── index.ts
│   ├── routes/
│   │   └── CategoriesPage.tsx
│   ├── services/
│   │   └── categories.api.ts
│   └── utils/
│       ├── nameNormalization.test.ts
│       ├── nameNormalization.ts
│       └── validateCategoryName.ts
└── products/
    ├── components/
    │   ├── CategoryMultiSelect.tsx
    │   ├── DuplicateConflictDialog.test.tsx
    │   ├── DuplicateConflictDialog.tsx
    │   ├── FiltersBar.tsx
    │   ├── NutritionWarningAlert.tsx
    │   ├── ProductDetailsDialogs.tsx
    │   ├── ProductDetailsHeader.tsx
    │   ├── ProductForm.tsx
    │   ├── ProductsCardsList.tsx
    │   ├── ProductsListDialogs.tsx
    │   ├── ProductsListHeader.tsx
    │   ├── ProductsTable.tsx
    │   ├── ProductsTableSkeleton.tsx
    │   ├── RestrictDeleteDialog.test.tsx
    │   ├── RestrictDeleteDialog.tsx
    │   └── RowActionsMenu.tsx
    ├── config/
    │   └── productsTableColumns.tsx
    ├── hooks/
    │   ├── products.queries.ts
    │   ├── useArchiveProductMutation.ts
    │   ├── useCategoryFilterLabel.ts
    │   ├── useDeleteProductMutation.ts
    │   ├── useHighlightNewProduct.ts
    │   ├── useProductDetailsActions.ts
    │   ├── useProductDetailsState.ts
    │   ├── useProductForm.ts
    │   ├── useProductMutations.ts
    │   ├── useProductUpdateMutation.ts
    │   ├── useProductsActions.ts
    │   ├── useProductsListData.ts
    │   ├── useProductsListState.ts
    │   ├── useProductsPageActions.ts
    │   ├── useProductsSearchState.ts
    │   ├── useProductsSorting.ts
    │   └── useTableRowClick.ts
    ├── index.ts
    ├── pages/
    │   ├── NewProductPage.tsx
    │   └── ProductDetailsPage.tsx
    ├── routes/
    │   └── ProductsPage.tsx
    ├── services/
    │   └── products.api.ts
    └── utils/
        ├── categoryDisplay.ts
        ├── historyState.utils.ts
        ├── listState.url.test.ts
        ├── listState.url.ts
        ├── nutritionCalculations.ts
        ├── productErrorHandling.ts
        ├── productForm.utils.ts
        ├── productFormTransformers.ts
        ├── productFormValidation.ts
        ├── productQueryInvalidation.ts
        ├── productQueryMatchers.ts
        ├── products.mappers.ts
        └── tableHelpers.ts
```

</code_structure>

Your task is to analyze the current structure of files in frontend/src/features/products and products_categories directories and propose logical ways to group them. The current structure has good separation of responsibilities but needs better organization to make it easier to find files.

Here are the key requirements for your analysis:

**Grouping Options to Consider:**

1. **Component-first approach**: Within products/components, create logical subdirectories like common, details, list, etc., and similarly organize hooks
2. **Feature-first approach**: Within products, create directories like common, details, list, etc., and within each put components, hooks, etc.
3. **Pages consolidation**: Merge pages and routes into a single pages directory

**Critical Dependency Constraint:**
The proposed structure must NOT create circular dependencies between subdirectories. For example:

- ✅ OK: list/components depends on common/components (hierarchical dependency)
- ❌ NOT OK: list/components depends on details/components AND details/components depends on list/components (circular dependency)

Each proposed subdirectory should be able to function as an independent package (like a Bazel package) without circular references.

**Analysis Requirements:**

1. Examine the current file structure and identify logical clusters
2. Analyze potential dependencies between different parts of the codebase
3. Propose 2-3 concrete organizational approaches with specific directory structures
4. For each approach, provide examples showing how current files would be reorganized
5. Evaluate pros and cons of each approach
6. Consider the dependency flow and ensure no circular dependencies would be created

**Output Format:**
Structure your response as follows:

First, provide your analysis of the current structure and identified logical clusters in <analysis> tags.

Then, for each proposed approach, use this format:
<approach_name>Approach Name</approach_name>
<structure_example>
Show concrete directory structure with examples of where current files would go
</structure_example>
<pros_cons>
List advantages and disadvantages
</pros_cons>
<dependency_analysis>
Explain the dependency flow and confirm no circular dependencies
</dependency_analysis>

Finally, provide your recommendation in <recommendation> tags, explaining which approach best fits this project and why, considering maintainability, scalability, and the dependency constraints.

Your final response should focus on practical, implementable solutions that improve code organization without creating architectural problems. Include specific examples of how the reorganization would look in practice.
<analysis>
The current structure of the `products` and `product_categories` features separates files by their technical role (components, hooks, services, utils). While this is a common pattern, it leads to flat, large directories that are hard to navigate as the feature grows.

**`products` feature:**

- **Logical Clusters:** The files can be grouped into several logical sub-features:
  1.  **Product List:** Everything related to displaying the list of products (`ProductsPage.tsx`, `ProductsTable.tsx`, `FiltersBar.tsx`, `useProductsListData.ts`, `listState.url.ts`).
  2.  **Product Details:** Viewing and editing a single product (`ProductDetailsPage.tsx`, `ProductDetailsHeader.tsx`, `useProductDetailsState.ts`).
  3.  **Product Create:** The new product creation flow (`NewProductPage.tsx`).
  4.  **Product Form:** The shared form logic used by both create and details pages (`ProductForm.tsx`, `useProductForm.ts`, `productForm.utils.ts`).
  5.  **Core/Shared:** Common utilities, services, and components used across multiple sub-features (`products.api.ts`, `NutritionWarningAlert.tsx`).
- **Dependencies:** The `products` feature has a strong dependency on `product_categories` for components (`CategorySelectorField`) and API calls (`useAllCategories`). Within `products`, the pages (`ProductDetailsPage`, `NewProductPage`) depend on the `ProductForm` cluster. The list, details, and create clusters all depend on the core/shared services.

**`product_categories` feature:**

- This feature is simpler and more self-contained. Its primary role is to manage categories.
- It exposes components (`CategorySelector`, `InlineCreateCategoryModal`), hooks (`categories.queries.ts`), and services (`categories.api.ts`) that are consumed by the `products` feature. This makes `product_categories` a foundational feature.

The main issue is that as the `products` feature expands, the `components`, `hooks`, and `utils` directories will become increasingly difficult to manage. Finding all files related to just the "product list" requires looking through multiple directories.
</analysis>

<approach_name>Approach 1: Feature-First (Functional Slicing)</approach_name>
<structure_example>
This approach organizes files by sub-feature. Each sub-feature directory contains all the components, hooks, and utils related to it.

```
frontend/src/features/products/
├── list/
│   ├── components/
│   │   ├── FiltersBar.tsx
│   │   ├── ProductsCardsList.tsx
│   │   ├── ProductsListHeader.tsx
│   │   └── ProductsTable.tsx
│   ├── hooks/
│   │   ├── useProductsListData.ts
│   │   └── useProductsSorting.ts
│   └── index.ts (exports ProductsPage.tsx)
├── details/
│   ├── components/
│   │   ├── ProductDetailsHeader.tsx
│   │   └── ProductDetailsDialogs.tsx
│   ├── hooks/
│   │   ├── useProductDetailsState.ts
│   │   └── useProductDetailsActions.ts
│   └── index.ts (exports ProductDetailsPage.tsx)
├── create/
│   └── index.ts (exports NewProductPage.tsx)
├── form/
│   ├── components/
│   │   └── ProductForm.tsx
│   ├── hooks/
│   │   └── useProductForm.ts
│   └── utils/
│       ├── productForm.utils.ts
│       └── productFormValidation.ts
├── shared/
│   ├── components/
│   │   ├── NutritionWarningAlert.tsx
│   │   └── DuplicateConflictDialog.tsx
│   ├── utils/
│   │   ├── products.mappers.ts
│   │   └── categoryDisplay.ts
│   └── config/
│       └── productsTableColumns.tsx
├── services/
│   ├── products.api.ts
│   └── products.queries.ts
└── pages/ (optional consolidation of routes/pages)
    ├── NewProductPage.tsx
    ├── ProductDetailsPage.tsx
    └── ProductsPage.tsx
```

</structure_example>
<pros_cons>
**Pros:**

- **High Cohesion:** Files related to a specific feature (e.g., product list) are located together, making them easy to find and modify.
- **Scalability:** Easy to add new sub-features without cluttering existing directories.
- **Clear Boundaries:** Encourages thinking about features as independent modules, which aligns well with Bazel packaging.

**Cons:**

- **Deeper Directory Structure:** Can lead to more nested folders and longer import paths.
- **Shared Logic Discovery:** It might be less obvious where to put code that is shared between features, potentially leading to duplication if not managed well (the `shared` directory helps mitigate this).
  </pros_cons>
  <dependency_analysis>
  The dependency flow is clear and hierarchical, preventing circular dependencies.
- `list`, `details`, and `create` can depend on `form` and `shared`.
- `form` can depend on `shared`.
- `shared` should not depend on any other subdirectory within `products`.
- All subdirectories can depend on `services`.
- This structure is safe for Bazel, as each subdirectory (`list`, `details`, etc.) can be its own package with clear dependencies on `form`, `shared`, and `services`.
  </dependency_analysis>

<approach_name>Approach 2: Component-First with Subdirectories</approach_name>
<structure_example>
This approach keeps the top-level grouping by file type but introduces subdirectories for logical grouping.

```
frontend/src/features/products/
├── components/
│   ├── list/
│   │   ├── FiltersBar.tsx
│   │   └── ProductsTable.tsx
│   ├── details/
│   │   ├── ProductDetailsHeader.tsx
│   │   └── ProductDetailsDialogs.tsx
│   ├── form/
│   │   └── ProductForm.tsx
│   └── shared/
│       └── NutritionWarningAlert.tsx
├── hooks/
│   ├── list/
│   │   ├── useProductsListData.ts
│   │   └── useProductsListState.ts
│   ├── details/
│   │   └── useProductDetailsState.ts
│   └── shared/
│       └── useProductMutations.ts
├── pages/
│   ├── NewProductPage.tsx
│   ├── ProductDetailsPage.tsx
│   └── ProductsPage.tsx
├── services/
│   └── products.api.ts
├── utils/
    ├── list/
    │   └── listState.url.ts
    ├── form/
    │   └── productForm.utils.ts
    └── shared/
        └── products.mappers.ts
```

</structure_example>
<pros_cons>
**Pros:**

- **Familiar Structure:** Retains the common `components`, `hooks`, `utils` pattern.
- **Improved Organization:** Reduces the clutter within the flat directories by adding a layer of grouping.

**Cons:**

- **Lower Cohesion:** Files for a single feature are still spread across multiple directories (`components/list`, `hooks/list`, `utils/list`).
- **Potential for Circular Dependencies:** This structure is more prone to circular dependencies. For example, a component in `components/list` might need a hook from `hooks/details`, and a component in `components/details` might need a hook from `hooks/list`, creating a circular dependency between the `list` and `details` domains. This would be very hard to enforce.
  </pros_cons>
  <dependency_analysis>
  This approach carries a higher risk of circular dependencies. For instance:
- `components/list` -> `hooks/details`
- `hooks/details` -> `utils/shared`
- `utils/shared` -> `components/list` (indirectly through another component)

This risk makes it less suitable for a Bazel-based build system where clear package boundaries are essential. Enforcing a strict directional dependency flow (e.g., `details` can depend on `list` but not vice versa) would be difficult and counter-intuitive for developers.
</dependency_analysis>

<approach_name>Approach 3: Pages Consolidation</approach_name>
<structure_example>
This is less of a full reorganization and more of a minor cleanup. It can be combined with either of the other approaches. The idea is to merge the `routes` and `pages` directories.

```
// Before
├── pages/
│   ├── NewProductPage.tsx
│   └── ProductDetailsPage.tsx
├── routes/
│   └── ProductsPage.tsx

// After
├── pages/
│   ├── NewProductPage.tsx
│   ├── ProductDetailsPage.tsx
│   └── ProductsPage.tsx
```

</structure_example>
<pros_cons>
**Pros:**

- **Simplicity:** Reduces one directory and simplifies the mental model of where page-level components live.
- **Consistency:** All components that represent a full page/view are in one place.

**Cons:**

- **Minor Improvement:** Doesn't solve the core problem of organization within the larger `components`, `hooks`, and `utils` directories.
  </pros_cons>
  <dependency_analysis>
  This change has a minimal impact on the dependency graph. The components inside the `pages` directory will still have the same dependencies they had before. It's a safe but minor refactoring.
  </dependency_analysis>

<recommendation>
I recommend **Approach 1: Feature-First (Functional Slicing)** combined with the **Pages Consolidation**.

This approach offers the best long-term scalability and maintainability.

- **Clear Ownership:** It's immediately clear which files belong to which part of the products feature. When working on the "product list", a developer knows to look inside the `products/list/` directory.
- **Dependency Safety:** The hierarchical dependency flow (`list` -> `form` -> `shared`) is explicit and easy to enforce. This is critical for preventing circular dependencies and aligns perfectly with Bazel's philosophy of creating independent, buildable packages.
- **Developer Experience:** While the directory structure is deeper, the improved cohesion makes finding and understanding code much faster. It reduces cognitive load because related logic is colocated.

The `product_categories` feature is simple enough that it doesn't need this level of reorganization yet, but the same principles could be applied if it grows more complex. Adopting the feature-first approach for the `products` feature will create a robust and scalable foundation for future development.
</recommendation>
