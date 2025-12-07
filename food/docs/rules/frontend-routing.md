# Frontend Routing

Guide for file-based routing using TanStack Router with guards and search param handling.

## Route Structure

Routes are defined in `src/routes/` using **file-based routing**:

```
routes/
├── __root.tsx                    # Root layout
├── index.tsx                     # Home page (/)
├── login.tsx                     # Login page (/login)
├── register.tsx                  # Register page (/register)
├── products/
│   ├── index.tsx                 # Products list (/products)
│   ├── $productId.tsx            # Product details (/products/:productId)
│   └── new.tsx                   # Create product (/products/new)
└── planner/
    ├── index.tsx                 # Planner view (/planner)
    └── meal/
        └── create.tsx            # Meal wizard (/planner/meal/create)
```

**Route generation**: `./update_routes.sh` (regenerates `routeTree.gen.ts`)

---

## Route Definition Pattern

Each route file exports a `Route` using `createFileRoute`:

```typescript
import { createFileRoute } from '@tanstack/react-router';
import { ProductsPage } from '../features/products';

export const Route = createFileRoute('/products/')({
  beforeLoad: ({ location }) => {
    // Guards and redirects
  },
  validateSearch: (search: Record<string, unknown>) => {
    // Type-safe search param parsing
  },
  component: ProductsPage, // Component from feature
});
```

**Key properties**:
- `beforeLoad` - Guards, authentication, redirects
- `validateSearch` - Parse and validate query params
- `component` - Page component (from `features/`)

---

## Root Layout

**`routes/__root.tsx`** renders global layout:

```typescript
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { Layout } from '../shared/components/layout/Layout';

export const Route = createRootRoute({
  component: () => (
    <Layout>
      <Outlet /> {/* Nested routes render here */}
    </Layout>
  ),
});
```

---

## Authentication Guards

### Protected Route Pattern

Use `requireAuth` in `beforeLoad` to protect routes:

```typescript
import { createFileRoute, redirect } from '@tanstack/react-router';
import { requireAuth } from '../../core/navigation/requireAuth';

export const Route = createFileRoute('/products/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location }); // Throws redirect if not authenticated
  },
  component: ProductsPage,
});
```

**`requireAuth` implementation** (`core/navigation/requireAuth.ts`):
```typescript
import { redirect } from '@tanstack/react-router';
import { tokenStorage } from '../auth/tokenStorage';

export const requireAuth = ({ location }: { location: Location }) => {
  if (!tokenStorage.hasSession()) {
    throw redirect({
      to: '/login',
      search: {
        returnTo: location.href, // Preserve intended destination
      },
    });
  }
};
```

### Public Route Pattern (Redirect if Authenticated)

Redirect authenticated users away from login/register:

```typescript
import { createFileRoute, redirect } from '@tanstack/react-router';
import { tokenStorage } from '../core/auth/tokenStorage';
import { getSafeReturnTo } from '../core/navigation/getSafeReturnTo';

export const Route = createFileRoute('/login')({
  beforeLoad: ({ search }) => {
    if (tokenStorage.hasSession()) {
      throw redirect({ to: getSafeReturnTo(search.returnTo) ?? '/' });
    }
  },
  validateSearch: (search: Record<string, unknown>) => ({
    returnTo: getSafeReturnTo(search.returnTo as string | undefined),
  }),
  component: LoginPage,
});
```

**Why `getSafeReturnTo`?**
- Prevents open redirects
- Validates URL is internal
- Returns `undefined` for unsafe URLs

---

## Search Param Handling

### Type-Safe Search Params

Use `validateSearch` to parse and validate query params:

```typescript
import { createFileRoute } from '@tanstack/react-router';
import { parseProductsSearch } from '../features/products/shared/utils/parseProductsSearch';

export const Route = createFileRoute('/products/')({
  validateSearch: (search: Record<string, unknown>) => parseProductsSearch(search),
  component: ProductsPage,
});
```

**Parser implementation** (`features/products/shared/utils/parseProductsSearch.ts`):
```typescript
export type ProductsSearch = {
  page: number;
  query: string;
  categoryIds: string[];
  sortBy: string;
  sortDirection: 'asc' | 'desc';
};

const DEFAULT_SEARCH: ProductsSearch = {
  page: 1,
  query: '',
  categoryIds: [],
  sortBy: 'name',
  sortDirection: 'asc',
};

export const parseProductsSearch = (search: Record<string, unknown>): ProductsSearch => ({
  page: typeof search.page === 'number' && search.page > 0 ? search.page : DEFAULT_SEARCH.page,
  query: typeof search.query === 'string' ? search.query : DEFAULT_SEARCH.query,
  categoryIds: Array.isArray(search.categoryIds)
    ? search.categoryIds.filter((id): id is string => typeof id === 'string')
    : DEFAULT_SEARCH.categoryIds,
  sortBy: typeof search.sortBy === 'string' ? search.sortBy : DEFAULT_SEARCH.sortBy,
  sortDirection:
    search.sortDirection === 'asc' || search.sortDirection === 'desc'
      ? search.sortDirection
      : DEFAULT_SEARCH.sortDirection,
});
```

### Accessing Search Params

In component:
```typescript
import { useSearch } from '@tanstack/react-router';

const ProductsPage: React.FC = () => {
  const search = useSearch({ from: '/products/' }); // Type-safe!

  // search.page, search.query, search.categoryIds, etc.
};
```

### Updating Search Params

```typescript
import { useNavigate } from '@tanstack/react-router';
import { mergeProductsSearch } from '../shared/utils/mergeProductsSearch';

const navigate = useNavigate({ from: '/products/' });

const updateSearchState = (partial: Partial<ProductsSearch>) => {
  navigate({
    search: (prev) => mergeProductsSearch(prev, partial),
    replace: true, // Don't add to history
  });
};

// Usage
updateSearchState({ page: 2 });
updateSearchState({ categoryIds: ['1', '2'] });
```

**Merger implementation**:
```typescript
export const mergeProductsSearch = (
  prev: ProductsSearch,
  partial: Partial<ProductsSearch>
): ProductsSearch => ({
  ...prev,
  ...partial,
  // Reset page when filters change
  page: partial.query !== undefined || partial.categoryIds !== undefined ? 1 : partial.page ?? prev.page,
});
```

---

## Navigation Patterns

### Programmatic Navigation

```typescript
import { useNavigate } from '@tanstack/react-router';

const navigate = useNavigate();

// Navigate to route
navigate({ to: '/products' });

// Navigate with params
navigate({ to: '/products/$productId', params: { productId: '123' } });

// Navigate with search params
navigate({ to: '/products', search: { query: 'apple' } });

// Navigate back
navigate({ to: '..', from: '/products/123' }); // Relative navigation
```

### Link Navigation

```typescript
import { Link } from '@tanstack/react-router';

<Link to="/products">Products</Link>

<Link to="/products/$productId" params={{ productId: '123' }}>
  View Product
</Link>

<Link to="/products" search={{ query: 'apple' }}>
  Search Apple
</Link>
```

### Active Link Styling

```typescript
<Link
  to="/products"
  activeProps={{ className: 'font-bold text-primary' }}
  inactiveProps={{ className: 'text-muted-foreground' }}
>
  Products
</Link>
```

---

## Route Parameters

### Dynamic Routes

**File**: `routes/products/$productId.tsx`

```typescript
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/products/$productId')({
  component: ProductDetailsPage,
});
```

**Access params in component**:
```typescript
import { useParams } from '@tanstack/react-router';

const ProductDetailsPage: React.FC = () => {
  const { productId } = useParams({ from: '/products/$productId' });

  const { data: product } = useProduct(productId);

  return <div>{product?.name}</div>;
};
```

---

## beforeLoad Use Cases

### 1. Authentication Guard

```typescript
beforeLoad: ({ location }) => {
  requireAuth({ location });
}
```

### 2. Role-Based Access

```typescript
beforeLoad: () => {
  const user = getCurrentUser();
  if (!user.isAdmin) {
    throw redirect({ to: '/' });
  }
}
```

### 3. Data Prefetching

```typescript
beforeLoad: async ({ params }) => {
  const product = await queryClient.ensureQueryData({
    queryKey: ['product', params.productId],
    queryFn: () => getProduct(params.productId),
  });

  if (!product) {
    throw redirect({ to: '/products' });
  }
}
```

### 4. Redirect Based on State

```typescript
beforeLoad: ({ search }) => {
  if (tokenStorage.hasSession()) {
    throw redirect({ to: getSafeReturnTo(search.returnTo) ?? '/' });
  }
}
```

---

## Search Param Patterns

### Pattern 1: Simple State

For single-value params:

```typescript
export const Route = createFileRoute('/products/')({
  validateSearch: (search) => ({
    query: typeof search.query === 'string' ? search.query : '',
  }),
});
```

### Pattern 2: Complex State with Defaults

For multi-value, structured params:

```typescript
type ProductsSearch = {
  page: number;
  query: string;
  categoryIds: string[];
  sortBy: string;
  sortDirection: 'asc' | 'desc';
};

const parseProductsSearch = (search: Record<string, unknown>): ProductsSearch => {
  // Full parser with validation and defaults
};

export const Route = createFileRoute('/products/')({
  validateSearch: parseProductsSearch,
});
```

### Pattern 3: Optional Params

```typescript
validateSearch: (search) => ({
  tab: typeof search.tab === 'string' ? search.tab : undefined,
  id: typeof search.id === 'string' ? search.id : undefined,
})
```

---

## Navigation Utilities

### Safe Return URL Validation

**`core/navigation/getSafeReturnTo.ts`**:
```typescript
export const getSafeReturnTo = (returnTo: string | undefined): string | undefined => {
  if (!returnTo) return undefined;

  try {
    const url = new URL(returnTo, window.location.origin);

    // Only allow same-origin URLs
    if (url.origin !== window.location.origin) {
      return undefined;
    }

    return returnTo;
  } catch {
    return undefined;
  }
};
```

**Usage**:
```typescript
const safeUrl = getSafeReturnTo(search.returnTo);
navigate({ to: safeUrl ?? '/' });
```

---

## Router Setup

**Location**: `main.tsx`

```typescript
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen'; // Auto-generated

const router = createRouter({
  routeTree,
  defaultPreload: 'intent', // Preload on hover/focus
});

// Type augmentation for type-safe routing
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

root.render(
  <RouterProvider router={router} />
);
```

---

## Best Practices

### ✅ Do

- Use `requireAuth` for protected routes
- Validate all search params with `validateSearch`
- Create parser utilities for complex search state
- Use `getSafeReturnTo` for returnTo URLs
- Preserve intended destination in `returnTo`
- Use `replace: true` for non-history updates (filters, pagination)
- Co-locate search parsers with feature (`features/{feature}/shared/utils/`)
- Regenerate routes after adding/removing route files

### ❌ Don't

- Don't access `window.location.search` directly
- Don't use `window.history.pushState`
- Don't hard-code routes (use `to` prop)
- Don't skip search param validation
- Don't create open redirects (validate returnTo)
- Don't edit `routeTree.gen.ts` manually
- Don't put business logic in `beforeLoad` (keep it thin)

---

## Complete Working Example

**Route Definition** (`routes/products/index.tsx`):
```typescript
import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '../../core/navigation/requireAuth';
import { parseProductsSearch } from '../../features/products/shared/utils/parseProductsSearch';
import { ProductsPage } from '../../features/products';

export const Route = createFileRoute('/products/')({
  beforeLoad: ({ location }) => {
    requireAuth({ location });
  },
  validateSearch: parseProductsSearch,
  component: ProductsPage,
});
```

**Page Component** (`features/products/list/ProductsPage.tsx`):
```typescript
import React from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { mergeProductsSearch } from '../shared/utils/mergeProductsSearch';
import { useProductsListData } from './hooks/useProductsListData';

export const ProductsPage: React.FC = () => {
  const search = useSearch({ from: '/products/' });
  const navigate = useNavigate({ from: '/products/' });

  const updateSearchState = React.useCallback((partial) => {
    navigate({
      search: (prev) => mergeProductsSearch(prev, partial),
      replace: true,
    });
  }, [navigate]);

  const { products, isLoading } = useProductsListData({
    search,
    updateSearchState,
  });

  return (
    <div>
      <input
        value={search.query}
        onChange={(e) => updateSearchState({ query: e.target.value })}
      />
      {/* ... */}
    </div>
  );
};
```

---

## Examples from Codebase

**Public Route**: `frontend/src/routes/login.tsx`
**Protected Route**: `frontend/src/routes/products/index.tsx`
**Search Parser**: `frontend/src/features/products/shared/utils/parseProductsSearch.ts`
**Search Merger**: `frontend/src/features/products/shared/utils/mergeProductsSearch.ts`
