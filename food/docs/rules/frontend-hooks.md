# Frontend Custom Hooks

Guide for creating and organizing custom React hooks following project patterns.

## Core Principles

1. **Single Responsibility** - Each hook does one thing well
2. **Clean Interface** - Return object with descriptive property names
3. **Memoization** - Use `useMemo`/`useCallback` to prevent unnecessary re-renders
4. **Composition** - Hooks can call other hooks

---

## Hook Patterns

### Pattern 1: Simple Data Hook

Wraps a query and returns transformed data.

```typescript
export const useProduct = (id: string) => {
  const query = useQuery({
    queryKey: ["product", id],
    queryFn: () => getProduct(id),
  });

  return {
    product: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
};
```

### Pattern 2: Complex Data Hook

Query + transformation + side effects + clean interface.

**Example**: `products/list/hooks/useProductsListData.ts`

```typescript
export const useProductsListData = ({ search, updateSearchState, categoryNameMap }) => {
  // 1. Memoize stable query parameters
  const queryParams = React.useMemo(() => ({
    search: search.query,
    categoryIds: search.categoryIds,
    sortBy: search.sortBy,
    sortDirection: search.sortDirection,
    pageSize: 20,
  }), [search]);

  // 2. Execute query
  const productsQuery = useProductsInfinite(queryParams);

  // 3. Transform data
  const products = React.useMemo<ProductListItem[]>(() => {
    if (!productsQuery.data) return [];
    return mapPaginatedProductsToListItems(productsQuery.data, categoryNameMap);
  }, [productsQuery.data, categoryNameMap]);

  // 4. Side effects (URL sync)
  React.useEffect(() => {
    if (productsQuery.data) {
      const currentPage = productsQuery.data.pages.length;
      if (currentPage !== search.page) {
        updateSearchState({ page: currentPage });
      }
    }
  }, [productsQuery.data, search.page, updateSearchState]);

  // 5. Delayed spinner (avoid flicker)
  const [isSpinnerVisible, setIsSpinnerVisible] = React.useState(false);

  React.useEffect(() => {
    if (productsQuery.isLoading) {
      const timer = setTimeout(() => setIsSpinnerVisible(true), 500);
      return () => clearTimeout(timer);
    } else {
      setIsSpinnerVisible(false);
    }
  }, [productsQuery.isLoading]);

  // 6. Return clean interface
  return {
    products,
    isLoading: productsQuery.isLoading,
    isSpinnerVisible,
    isError: productsQuery.isError,
    hasNextPage: productsQuery.hasNextPage,
    handleLoadMore: () => productsQuery.fetchNextPage(),
  };
};
```

**When to use**:
- Complex data transformations
- Side effects (URL sync, analytics)
- Delayed loading states
- Multiple query coordination

### Pattern 3: Action Hook

Encapsulates mutations with loading state management.

```typescript
export const useProductActions = ({ onDeleteRestricted }) => {
  const deleteProduct = useDeleteProduct();
  const archiveProduct = useArchiveProduct();

  // Track disabled IDs during mutations
  const [disabledIds, setDisabledIds] = React.useState<Set<string>>(new Set());

  const handleDelete = React.useCallback(async (id: string) => {
    setDisabledIds(prev => new Set(prev).add(id));
    try {
      await deleteProduct.mutateAsync(id);
      toast.success(t('products.delete.success'));
    } catch (error) {
      showApiError(error);
    } finally {
      setDisabledIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [deleteProduct]);

  const handleArchive = React.useCallback(async (id: string) => {
    setDisabledIds(prev => new Set(prev).add(id));
    try {
      await archiveProduct.mutateAsync(id);
      toast.success(t('products.archive.success'));
    } catch (error) {
      showApiError(error);
    } finally {
      setDisabledIds(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [archiveProduct]);

  return {
    disabledProductIds: Array.from(disabledIds),
    handleDeleteProduct: handleDelete,
    handleArchiveProduct: handleArchive,
  };
};
```

### Pattern 4: Form Hook

Encapsulates form initialization and data synchronization.

**Example**: `products/form/hooks/useProductForm.ts`

```typescript
export const useProductForm = ({ initialProduct }: { initialProduct?: ProductView }) => {
  const { t } = useTranslation();

  // 1. Create schema with translations
  const schema = React.useMemo(() => createProductFormSchema(t), [t]);

  // 2. Create resolver
  const resolver = React.useMemo(() => zodResolver(schema), [schema]);

  // 3. Initialize form
  const form = useForm({
    resolver,
    defaultValues: productFormDefaultValues,
    mode: 'onSubmit',
  });

  // 4. Sync initial data when it loads
  React.useEffect(() => {
    if (!initialProduct) return;

    form.reset(mapProductToFormValues(initialProduct), {
      keepDirty: false,
      keepErrors: false,
    });
  }, [initialProduct, form]);

  return form;
};
```

### Pattern 5: UI State Hook

Manages local UI state (modals, dialogs, selections).

```typescript
export const useProductSelection = () => {
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());

  const toggleSelection = React.useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const selectAll = React.useCallback((ids: string[]) => {
    setSelectedIds(new Set(ids));
  }, []);

  const clearSelection = React.useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const isSelected = React.useCallback((id: string) => {
    return selectedIds.has(id);
  }, [selectedIds]);

  return {
    selectedIds: Array.from(selectedIds),
    selectedCount: selectedIds.size,
    isSelected,
    toggleSelection,
    selectAll,
    clearSelection,
  };
};
```

---

## Memoization Strategy

### When to Use `useMemo`

**For expensive computations**:
```typescript
const sortedProducts = React.useMemo(() => {
  return products.sort((a, b) => a.name.localeCompare(b.name));
}, [products]);
```

**For stable object references**:
```typescript
const queryParams = React.useMemo(() => ({
  search: search.query,
  categoryIds: search.categoryIds,
}), [search.query, search.categoryIds]);
```

**For data transformations**:
```typescript
const mappedItems = React.useMemo(() => {
  return items.map(item => transformItem(item, config));
}, [items, config]);
```

### When to Use `useCallback`

**For event handlers passed to children**:
```typescript
const handleClick = React.useCallback((id: string) => {
  deleteProduct(id);
}, [deleteProduct]);

<ProductList onDelete={handleClick} />
```

**For stable function references in dependencies**:
```typescript
const updateSearchState = React.useCallback((partial) => {
  navigate({ search: (prev) => ({ ...prev, ...partial }) });
}, [navigate]);

// Used in other hooks
useProductsListData({ updateSearchState });
```

### When NOT to Memoize

**Simple primitives** (unnecessary overhead):
```typescript
// ❌ Over-memoization
const count = React.useMemo(() => items.length, [items]);

// ✅ Just use it directly
const count = items.length;
```

**Simple inline functions** (not passed as props):
```typescript
// ❌ Unnecessary
const handleClick = React.useCallback(() => setOpen(true), []);

// ✅ Fine without callback
<Button onClick={() => setOpen(true)}>
```

---

## Hook Composition

Hooks can call other hooks to build complex behavior:

```typescript
export const useProductsPage = () => {
  const { t } = useTranslation();
  const search = useSearch({ from: '/products/' });
  const navigate = useNavigate({ from: '/products/' });
  const isMobileLayout = useMobileLayout();

  // 1. Search state management
  const updateSearchState = React.useCallback((partial) => {
    navigate({
      search: (prev) => mergeProductsSearch(prev, partial),
      replace: true,
    });
  }, [navigate]);

  // 2. Data fetching
  const { products, isLoading, hasNextPage, handleLoadMore } = useProductsListData({
    search,
    updateSearchState,
  });

  // 3. Actions
  const { disabledProductIds, handleDeleteProduct } = useProductActions({
    onDeleteRestricted: (id) => {
      toast.error(t('products.delete.restricted'));
    },
  });

  // 4. Selection
  const {
    selectedIds,
    isSelected,
    toggleSelection,
    clearSelection,
  } = useProductSelection();

  return {
    // Search
    search,
    updateSearchState,
    // Data
    products,
    isLoading,
    hasNextPage,
    handleLoadMore,
    // Actions
    disabledProductIds,
    handleDeleteProduct,
    // Selection
    selectedIds,
    isSelected,
    toggleSelection,
    clearSelection,
    // UI
    isMobileLayout,
  };
};
```

**Usage**:
```typescript
export const ProductsPage: React.FC = () => {
  const {
    products,
    isLoading,
    handleDeleteProduct,
    disabledProductIds,
  } = useProductsPage();

  return (
    <ProductsList
      products={products}
      isLoading={isLoading}
      onDelete={handleDeleteProduct}
      disabledIds={disabledProductIds}
    />
  );
};
```

---

## Side Effect Management

### URL Synchronization

```typescript
React.useEffect(() => {
  if (data) {
    const currentPage = data.pages.length;
    if (currentPage !== search.page) {
      updateSearchState({ page: currentPage });
    }
  }
}, [data, search.page, updateSearchState]);
```

### Delayed Loading States

Avoid spinner flicker for fast requests:

```typescript
const [isSpinnerVisible, setIsSpinnerVisible] = React.useState(false);

React.useEffect(() => {
  if (isLoading) {
    const timer = setTimeout(() => setIsSpinnerVisible(true), 500);
    return () => clearTimeout(timer);
  } else {
    setIsSpinnerVisible(false);
  }
}, [isLoading]);
```

### Focus Management

```typescript
React.useEffect(() => {
  if (isOpen) {
    inputRef.current?.focus();
  }
}, [isOpen]);
```

### Cleanup

```typescript
React.useEffect(() => {
  const subscription = observable.subscribe(handleUpdate);

  return () => {
    subscription.unsubscribe(); // Cleanup
  };
}, [observable]);
```

---

## Hook Organization

### Location

Place hooks based on scope:

```
features/products/
├── list/
│   └── hooks/              # List-specific hooks
│       ├── useProductsListData.ts
│       └── useProductsListFilters.ts
├── details/
│   └── hooks/              # Details-specific hooks
│       └── useProductDetails.ts
├── form/
│   └── hooks/              # Form-specific hooks
│       ├── useProductForm.ts
│       └── useProductFormSubmit.ts
└── shared/
    └── hooks/              # Cross-slice hooks
        └── useCategoryOptions.ts
```

### Naming Conventions

- Start with `use` prefix
- Descriptive name indicating purpose
- camelCase: `useProductForm.ts`, `useAuth.ts`

### File Structure

One hook per file:

```
useProductsListData.ts
useProductsListFilters.ts
useProductForm.ts
```

---

## Return Interface Design

### ✅ Good - Descriptive Names

```typescript
return {
  products,              // Clear what it is
  isLoading,            // Clear state
  isError,              // Clear state
  hasNextPage,          // Clear boolean
  handleLoadMore,       // Clear action
};
```

### ❌ Bad - Generic Names

```typescript
return {
  data,                 // What data?
  loading,              // Use 'is' prefix for booleans
  error,                // isError is clearer
  more,                 // hasMore is clearer
  load,                 // handleLoad is clearer
};
```

### Consistent Prefixes

- **`is`** for booleans: `isLoading`, `isError`, `isSelected`
- **`has`** for existence: `hasNextPage`, `hasError`, `hasChanges`
- **`handle`** for actions: `handleClick`, `handleSubmit`, `handleDelete`

---

## Testing Hooks

Co-locate tests with hooks:

```
hooks/
├── useProductsListData.ts
├── useProductsListData.test.ts
├── useProductForm.ts
└── useProductForm.test.ts
```

**Example test**:
```typescript
import { renderHook } from '@testing-library/react';
import { useProductSelection } from './useProductSelection';

describe('useProductSelection', () => {
  it('toggles selection', () => {
    const { result } = renderHook(() => useProductSelection());

    expect(result.current.isSelected('1')).toBe(false);

    act(() => {
      result.current.toggleSelection('1');
    });

    expect(result.current.isSelected('1')).toBe(true);
  });
});
```

---

## Common Patterns

### Debounced Search

```typescript
export const useDebouncedSearch = (value: string, delay: number = 300) => {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
};
```

**Usage**:
```typescript
const searchQuery = useSearch().query;
const debouncedQuery = useDebouncedSearch(searchQuery, 300);

const { products } = useProducts({ search: debouncedQuery });
```

### Previous Value

```typescript
export const usePrevious = <T>(value: T): T | undefined => {
  const ref = React.useRef<T>();

  React.useEffect(() => {
    ref.current = value;
  }, [value]);

  return ref.current;
};
```

### Toggle

```typescript
export const useToggle = (initialValue = false) => {
  const [value, setValue] = React.useState(initialValue);

  const toggle = React.useCallback(() => {
    setValue(v => !v);
  }, []);

  const setTrue = React.useCallback(() => setValue(true), []);
  const setFalse = React.useCallback(() => setValue(false), []);

  return { value, toggle, setTrue, setFalse };
};
```

---

## Best Practices

### ✅ Do

- Keep hooks focused (single responsibility)
- Memoize expensive computations (`useMemo`)
- Memoize callbacks passed to children (`useCallback`)
- Return objects with descriptive property names
- Use consistent naming prefixes (`is`, `has`, `handle`)
- Co-locate hooks with the feature/slice that uses them
- Test complex hooks
- Clean up effects (return cleanup function)

### ❌ Don't

- Don't over-memoize (simple values don't need it)
- Don't call hooks conditionally
- Don't call hooks in loops
- Don't return arrays unless order is meaningful (use objects)
- Don't put business logic in hooks (keep in services)
- Don't make hooks too complex (split into smaller hooks)
- Don't forget dependency arrays

---

## Examples from Codebase

**Data Hook**: `frontend/src/features/products/list/hooks/useProductsListData.ts`
**Form Hook**: `frontend/src/features/products/form/hooks/useProductForm.ts`
**Action Hook**: `frontend/src/features/products/list/hooks/useProductsActions.ts`
**UI Hook**: `frontend/src/shared/hooks/useMobileLayout.ts`
