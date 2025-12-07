# Frontend Overview

Quick reference guide for the food frontend application architecture and conventions.

## Documentation Map

Read these docs based on your task:

| Task | Read This Doc |
|------|---------------|
| **Organizing a feature** (folders, slices, dependencies) | @frontend-features.md |
| **Using cards/layout components** (ListItemCard, VStack, etc.) | @frontend-components.md |
| **Data fetching** (API layer, queries, mutations) | @frontend-data.md |
| **Forms** (react-hook-form, validation, error handling) | @frontend-forms.md |
| **Routing** (guards, search params, navigation) | @frontend-routing.md |
| **Styling/theming** (Tailwind, colors, spacing) | @frontend-styling.md |
| **Custom hooks** (patterns, memoization, composition) | @frontend-hooks.md |
| **Adding dependencies** (npm packages, Bazel config) | @bazel-frontend.md |

## Core Principles

- **Functional, declarative programming** - No classes
- **TypeScript for everything** - Strongly typed
- **Feature-first organization** - Group by domain, not by technical type
- **Semantic components** - Use VStack/HStack/Cards, not raw divs
- **Type-safe i18n** - Never hard-code UI strings
- **Relative imports only** - No custom path aliases

## Source Layout

```
frontend/src/
├── api/                    # Generated OpenAPI client (never edit)
│   └── gen/
├── core/                   # Cross-cutting concerns
│   ├── auth/               # Authentication
│   ├── i18n/               # Internationalization
│   ├── navigation/         # Navigation utilities
│   ├── query/              # TanStack Query config
│   └── theme/              # Theme management
├── features/               # Domain features (feature-first)
│   ├── products/           # Example: standard CRUD feature
│   ├── planner/            # Example: complex feature
│   └── users/              # Example: multi-concern feature
├── routes/                 # TanStack Router file-based routes
├── shared/                 # Shared utilities and components
│   ├── components/
│   │   ├── cards/          # Semantic card components
│   │   ├── layout/         # Layout components (VStack, HStack, etc.)
│   │   └── ui/             # Shadcn components
│   ├── errors/             # Error handling utilities
│   ├── hooks/              # Shared hooks
│   └── utils/              # Utility functions
├── index.css               # CSS custom properties & Tailwind
└── main.tsx                # App entry point
```

## File & Folder Naming

- **Components**: PascalCase - `ProductsPage.tsx`, `LoginForm.tsx`
- **Hooks**: camelCase - `useProductForm.ts`, `useAuth.ts`
- **Utils**: camelCase - `productForm.utils.ts`, `cn.utils.ts`
- **Types**: camelCase - `types.ts`, `ProductListItem.ts`
- **Folders**: snake_case - `product_categories/`, `eating_plan/`

## Import Conventions

**Always use relative imports** (no custom aliases):

```typescript
// ✅ Correct
import { useAuth } from "../../core/auth/useAuth";
import { Card } from "../../shared/components/ui/card";
import { VStack } from "../../shared/components/layout";

// ❌ Wrong - no path aliases
import { useAuth } from "@/core/auth/useAuth";
import { Card } from "~/shared/components/ui/card";
```

**Import from barrel exports** where available:

```typescript
// ✅ Correct
import { ListItemCard, DataCard } from "../../shared/components/cards";

// ❌ Wrong - don't import individual files
import { ListItemCard } from "../../shared/components/cards/ListItemCard";
```

## Provider Composition Order

Providers in `main.tsx` have a **strict order**:

```typescript
root.render(
  <ThemeProvider>
    <TranslationProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster />
        </AuthProvider>
      </QueryClientProvider>
    </TranslationProvider>
  </ThemeProvider>
);
```

**Why this order?**
- Theme first (no dependencies)
- i18n second (theme-independent)
- Query client third (needs i18n for error messages)
- Auth fourth (needs Query client)
- Router last (needs all context)

## Generated Files - Never Edit

These files are auto-generated:

- `api/gen/**` - OpenAPI client (regenerate with `./frontend/update_openapi_client.sh`)
- `routeTree.gen.ts` - Router tree (regenerate with `./update_routes.sh`)

## Key Libraries & Versions

- **React 18** - Functional components + hooks
- **TypeScript 5** - Strict mode enabled
- **TanStack Query v5** - Data fetching
- **TanStack Router v1** - File-based routing
- **react-hook-form** - Form state management
- **Zod** - Schema validation
- **Shadcn UI** - Component library
- **Tailwind CSS** - Utility-first styling
- **Sonner** - Toast notifications

## Common Patterns Quick Reference

### Never Hard-Code UI Strings

```typescript
// ❌ Wrong
<Button>Create Product</Button>

// ✅ Correct
const { t } = useTranslation();
<Button>{t('products.list.header.create')}</Button>
```

### Never Manually Style Card-Like Elements

```typescript
// ❌ Wrong
<div className="border border-border/60 p-4 shadow-sm">

// ✅ Correct
<ListItemCard>
```

### Never Use Raw Flex/Grid for Layout

```typescript
// ❌ Wrong
<div className="flex flex-col gap-4">

// ✅ Correct
<VStack>
```

### Always Memoize Zod Schemas

```typescript
// ✅ Correct - schema depends on translation function
const schema = React.useMemo(
  () => z.object({ email: z.string().email(t('auth.login.validation.emailInvalid')) }),
  [t]
);
```

### Always Use TypedUUID from Backend

```typescript
// ✅ Correct - matches backend domain types
import { ProductId } from "../../api/gen/models";
```

## Next Steps

For detailed implementation patterns, refer to the specific docs listed at the top of this file.
