# Frontend Features Organization

Guide for organizing features using **feature-first (functional slicing)** architecture.

## Core Principle

**Group by domain/function, not by technical type.**

Instead of organizing by `components/`, `hooks/`, `utils/`, organize by functional slices like `list/`, `details/`, `form/`.

## Feature Organization Patterns

The codebase uses 4 feature organization patterns depending on complexity:

### Pattern A: Simple Feature

**When to use**: Single view, minimal complexity

**Structure**:
```
product_categories/
├── index.ts              # Exports page
├── shared/               # Shared utilities
└── list/                 # Single view
    ├── ProductCategoriesPage.tsx
    ├── components/       # View-specific components
    └── hooks/            # View-specific hooks
```

**Example**: `product_categories/`, `nutrients/`

---

### Pattern B: Standard CRUD Feature ⭐ **REFERENCE IMPLEMENTATION**

**When to use**: Full CRUD with list, details, create, form logic

**Structure**:
```
products/
├── index.ts                          # Public API (exports ProductsPage, ProductDetailsPage, NewProductPage)
├── services/                         # Data layer
│   ├── products.api.ts               # API wrapper functions
│   └── products.queries.ts           # TanStack Query hooks
├── shared/                           # Cross-slice concerns
│   ├── index.ts                      # Barrel export
│   ├── components/                   # 5 shared components
│   ├── config/                       # productsTableColumns.tsx
│   ├── hooks/                        # useCategoryFilterLabel.ts
│   ├── types/                        # CategoryOption, ProductListItem
│   └── utils/                        # 10 utility modules
├── list/                             # Product list view slice
│   ├── ProductsPage.tsx              # Page component
│   ├── index.ts                      # Re-exports ProductsPage
│   ├── components/                   # 6 view-specific components
│   └── hooks/                        # 9 custom hooks for list logic
├── details/                          # Product details view slice
│   ├── ProductDetailsPage.tsx
│   ├── components/                   # 2 components
│   └── hooks/                        # 3 hooks
├── form/                             # Shared form logic
│   ├── components/                   # ProductForm.tsx
│   ├── hooks/                        # 2 hooks (useProductForm, useProductFormSubmit)
│   ├── utils/                        # 4 utility modules
│   │   ├── productForm.utils.ts          # Schema factory, defaults, mappers
│   │   ├── productFormValidation.ts      # Validation schemas
│   │   ├── productFormTransformers.ts    # API ↔ Form transformers
│   │   └── *.test.ts                     # Tests for utilities
│   └── index.ts                      # Public API
└── create/                           # Product creation slice
    ├── NewProductPage.tsx
    └── index.ts
```

**Key Files**:

**services/products.api.ts**:
```typescript
import { listProductsApiProductsGet } from '../../../api/gen/sdk.gen';

export const listProducts = async (params: ListProductsParams) => {
  const result = await listProductsApiProductsGet({
    query: { /* map params */ },
    throwOnError: true,
  });
  return result.data;
};
```

**services/products.queries.ts**:
```typescript
export const useProductsInfinite = (params: ProductsInfiniteParams) => {
  return useInfiniteQuery({
    queryKey: ["products", queryParams],
    queryFn: ({ pageParam }) => listProducts({ ...params, page: pageParam }),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
};
```

**Example**: `products/` ← Use this as your reference implementation!

---

### Pattern C: Complex Feature with Sub-Features

**When to use**: Multiple related workflows, significant state management

**Structure**:
```
planner/
├── index.ts
├── view/                             # Main planner view
│   ├── PlannerPage.tsx               # Complex orchestration
│   ├── contexts/                     # 2 React contexts
│   ├── dnd/                          # Drag-and-drop logic
│   ├── services/                     # 4 API modules
│   ├── components/                   # 18 UI components
│   ├── hooks/                        # 6 custom hooks
│   └── utils/                        # viewModel transformers
├── meal/                             # Meal creation sub-feature
│   ├── MealCreatorWizardPage.tsx
│   ├── components/
│   └── services/
├── recipe/                           # Recipe editing sub-feature
│   ├── pages/
│   ├── components/
│   └── services/
└── shared/                           # Cross-feature utilities
    └── utils/
```

**When to use contexts**: When state needs to be shared across many deeply nested components (e.g., drag-and-drop state, modal state).

**Example**: `planner/`

---

### Pattern D: Multi-Concern Feature

**When to use**: Feature with multiple distinct concerns (e.g., auth + profile + sessions)

**Structure**:
```
users/
├── index.ts                          # Exports pages from all sub-features
├── auth/                             # Authentication flows
│   ├── index.ts                      # Exports 4 page components
│   ├── login/
│   │   ├── LoginPage.tsx
│   │   └── components/               # LoginForm
│   ├── register/
│   ├── change-password/
│   ├── account-deleted/
│   └── shared/                       # Auth-specific shared components
│       └── components/               # AuthCard, PasswordInput
├── profile/                          # User profile management
│   └── view/
│       ├── ProfilePage.tsx
│       ├── components/               # ProfileView, tabs/
│       └── types/
├── sessions/                         # Session management
│   └── view/
│       ├── SessionsPage.tsx
│       ├── components/
│       └── hooks/
└── shared/                           # User-related shared components
    └── components/
        └── avatar/
```

**Example**: `users/`

---

## Dependency Rules (Enforced)

To prevent circular dependencies and ensure clean architecture:

```
┌─────────────────────────────────────────────────┐
│ Slices (list/, details/, create/)              │
│ ↓ CAN import from                               │
│ form/ and shared/                               │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ form/                                           │
│ ↓ CAN import from                               │
│ shared/                                         │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│ shared/ and services/                           │
│ FOUNDATIONAL - no slice dependencies            │
└─────────────────────────────────────────────────┘
```

**Rules**:
- ✅ Slices → can use `form/` and `shared/`
- ✅ `form/` → can use `shared/`
- ❌ `shared/` → CANNOT use any slices
- ❌ `services/` → CANNOT use any slices
- ❌ Slices → CANNOT import from other slices (list ✗→ details)

**Example**:
```typescript
// ✅ products/list/ProductsPage.tsx can import from form
import { useProductForm } from '../form/hooks/useProductForm';
import { CategoryOption } from '../shared/types/CategoryOption';

// ✅ products/form/ can import from shared
import { categoryDisplay } from '../shared/utils/categoryDisplay';

// ❌ products/form/ CANNOT import from list/
import { useProductsListData } from '../list/hooks/useProductsListData'; // ERROR
```

---

## Services Layer Structure

Every feature with data fetching should have a `services/` folder:

```
services/
├── {feature}.api.ts         # API wrapper functions
└── {feature}.queries.ts     # TanStack Query hooks
```

### 3-Layer API Pattern

**Layer 1: Generated SDK** (never edited)
```typescript
// api/gen/sdk.gen.ts
export const listProductsApiProductsGet = ({ query }) => { /* auto-generated */ };
```

**Layer 2: API Wrapper** (`services/*.api.ts`)
```typescript
import { listProductsApiProductsGet } from '../../../api/gen/sdk.gen';

export const listProducts = async (params: ListProductsParams) => {
  const result = await listProductsApiProductsGet({
    query: {
      page: params.page,
      page_size: params.pageSize,
      // ... map all params
    },
    throwOnError: true,
  });
  return result.data;
};
```

**Layer 3: Query Hooks** (`services/*.queries.ts`)
```typescript
export const useProductsInfinite = (params: ProductsInfiniteParams) => {
  return useInfiniteQuery({
    queryKey: ["products", queryParams],
    queryFn: ({ pageParam }) => listProducts({ ...params, page: pageParam }),
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
};
```

**Why 3 layers?**
- SDK changes when API changes (auto-generated)
- Wrapper provides clean interface (stable)
- Hooks add React Query features (caching, invalidation)

---

## Public vs Internal Exports

### Public (exported via feature `index.ts`)

- **Page components only** (for routing):
  ```typescript
  // products/index.ts
  export { ProductsPage } from './list/ProductsPage';
  export { ProductDetailsPage } from './details/ProductDetailsPage';
  export { NewProductPage } from './create/NewProductPage';
  ```

### Internal (NOT exported, feature-private)

- Slice components (`list/components/`, `details/components/`)
- Slice hooks (`list/hooks/`, `details/hooks/`)
- View-specific utilities
- `services/` (used internally by hooks)

**Why?**
- Enforces feature boundaries
- Prevents unintended cross-feature coupling
- Makes refactoring safer

---

## Creating a New Feature

### Step 1: Choose Pattern

- **1-2 views, simple**: Pattern A (Simple)
- **Full CRUD**: Pattern B (Standard) ⭐
- **Complex workflows**: Pattern C (Complex)
- **Multiple concerns**: Pattern D (Multi-Concern)

### Step 2: Create Structure

For a standard CRUD feature (Pattern B):

```bash
mkdir -p features/my_feature/{services,shared,list,details,create,form}
```

### Step 3: Create Services Layer

**services/myFeature.api.ts**:
```typescript
import { listMyFeatureApiMyFeatureGet } from '../../../api/gen/sdk.gen';

export const listMyFeature = async (params: ListMyFeatureParams) => {
  // Wrap SDK call
};

export const createMyFeature = async (data: CreateMyFeatureRequest) => {
  // Wrap SDK call
};

export const updateMyFeature = async (id: string, data: UpdateMyFeatureRequest) => {
  // Wrap SDK call
};

export const deleteMyFeature = async (id: string) => {
  // Wrap SDK call
};
```

**services/myFeature.queries.ts**:
```typescript
export const useMyFeatureList = (params: MyFeatureListParams) => {
  return useQuery({
    queryKey: ["myFeature", params],
    queryFn: () => listMyFeature(params),
    staleTime: 30_000,
  });
};

export const useCreateMyFeature = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createMyFeature,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["myFeature"] });
    },
  });
};
```

### Step 4: Create Slices

Follow the pattern from `products/` - use it as a template!

### Step 5: Export Public API

**index.ts**:
```typescript
export { MyFeatureListPage } from './list/MyFeatureListPage';
export { MyFeatureDetailsPage } from './details/MyFeatureDetailsPage';
export { NewMyFeaturePage } from './create/NewMyFeaturePage';
```

---

## Best Practices

### ✅ Do

- Use `products/` as your reference implementation
- Keep slices independent (no cross-slice imports)
- Create `services/` for all data fetching
- Export only pages from feature `index.ts`
- Co-locate tests with implementation (`*.test.ts` next to `*.ts`)
- Use `shared/` for cross-slice concerns

### ❌ Don't

- Don't organize by technical type (`components/`, `hooks/`)
- Don't create circular dependencies between slices
- Don't export internal components/hooks from feature
- Don't skip the services layer (don't call SDK directly)
- Don't import from another feature's internals
- Don't create a slice for a single component (use `shared/components/` instead)

---

## Migration Checklist

Refactoring an old feature to follow these patterns?

- [ ] Identify which pattern fits (A/B/C/D)
- [ ] Create `services/` folder with api.ts + queries.ts
- [ ] Create slices (`list/`, `details/`, etc.)
- [ ] Move components into slice folders
- [ ] Move hooks into slice folders
- [ ] Extract shared utilities to `shared/`
- [ ] Update imports to follow dependency rules
- [ ] Update feature `index.ts` to export only pages
- [ ] Verify no circular dependencies
- [ ] Run `bazel build //food/frontend/...` to validate

---

## Examples from Codebase

**Simple Feature**: `frontend/src/features/product_categories/`
**Standard CRUD**: `frontend/src/features/products/` ⭐
**Complex Feature**: `frontend/src/features/planner/`
**Multi-Concern**: `frontend/src/features/users/`
