## View Implementation Plan — App Shell & Support Views

### 1. Overview

The App Shell provides the protected layout, global providers, top navigation, and support views (NotFound and ErrorBoundary). It gates all feature routes behind authentication, handles 401 redirects to the login shell, and offers accessible, semantic structure with skip links. This shell is minimal, resilient, and prepares reference data prefetch where applicable.

### 2. View Routing

- Protected area root layout wrapping feature routes
- Support routes:
  - NotFound: `*`
  - ErrorBoundary: wraps protected tree with retry affordance

### 3. Component Structure

- `AuthGuardedLayout`
  - `AppHeader`
    - Primary Nav: Planner (`/planner`), Templates (`/recipes/templates`)
    - User Menu (current user info)
  - `Breadcrumbs` (optional, basic)
  - `<Outlet />` (feature routes render here)
- `NotFoundView`
- `AppErrorBoundary` (with retry)
- Global providers: QueryClientProvider, Toaster, LiveRegion

### 4. Component Details

#### AuthGuardedLayout

- Description: Wraps protected routes, verifies authentication via existing auth state; on 401 from queries, ensures redirect to login shell.
- Main elements: `header`, `nav`, `main`, skip-to-content link.
- Handled interactions: None user-triggered; reacts to auth/401.
- Handled validation: Ensures user is authenticated before rendering children.
- Types (DTO/ViewModel): Uses `UserView` for header identity.
- Props: `{ children: ReactNode }`.

#### AppHeader

- Description: Top navigation and user profile menu.
- Main elements: `header`, `nav`, links to Planner and Templates; user avatar/name.
- Handled interactions: Nav link clicks; user menu open/close (keyboard accessible).
- Handled validation: Links active-state; keyboard navigation and focus order.
- Types (DTO/ViewModel): `UserView` for identity.
- Props: `{ currentUser?: UserView | null }`.

#### Breadcrumbs

- Description: Optional simple breadcrumb reflecting active route.
- Main elements: `nav[aria-label="Breadcrumb"]`, list of crumbs.
- Handled interactions: Standard navigation; focus-visible styles.
- Handled validation: ARIA attributes present; current page marked.
- Types (DTO/ViewModel): `BreadcrumbItem` (local).
- Props: `{ items: Array<{ label: string; href?: string }> }`.

#### NotFoundView

- Description: Catch-all route with guidance and link back to Planner.
- Main elements: `main` with message and link.
- Handled interactions: Link click to Planner.
- Handled validation: None.
- Types (DTO/ViewModel): None.
- Props: none.

#### AppErrorBoundary

- Description: Error boundary wrapping protected tree; shows fallback with retry.
- Main elements: Fallback UI with error message, “Try again” button.
- Handled interactions: Retry triggers reset (query refetch or re-render); focus moves to fallback.
- Handled validation: Announces error via LiveRegion; keyboard focus management.
- Types (DTO/ViewModel): None.
- Props: `{ children: ReactNode }`.

### 5. Types

- `UserView` (generated): `{ id: string; name: string; avatar?: Avatar | null }`.
- App Shell local types:
  - `BreadcrumbItem = { label: string; href?: string }`.

### 6. State Management

- Auth state: rely on existing auth integration and 401 handling.
- Query state: TanStack Query provider at app root; long `staleTime` for reference prefetch (e.g., users, mealSlots) configured in feature layers, not in shell.
- UI state: header menu open/close is local component state.

### 7. API Integration

- The shell itself does not call feature endpoints directly; it may display current user via existing session state.
- All feature routers are protected on the backend via dependency `get_current_user_context`; unauthenticated requests receive 401.
- Relevant endpoints and types (for feature context):
  - `GET /api/users` → `Array<UserView>` (prefetched by features; not mandatory at shell level).

### 8. User Interactions

- Navigate between Planner and Templates from the AppHeader.
- Use the user menu (open/close via click/keyboard) and access profile actions if available.
- From NotFound, navigate back to Planner.
- On error, press “Try again” in boundary to reset the view.

### 9. Conditions and Validation

- Auth required for all protected routes: if unauthenticated or on 401, redirect to login.
- Accessibility: provide skip link to `main`, semantic landmarks, focus management on route change and error fallback.
- Nav links use `aria-current`/active styles for the active route.

### 10. Error Handling

- Global error boundary with fallback and retry.
- Query errors that are 401 trigger auth redirect (handled by guard logic).
- Non-401 errors surface in boundary; retry resets queries and re-renders children.

### 11. Implementation Steps

1. Create `AuthGuardedLayout` with semantic landmarks and skip link; wrap protected routes.
2. Implement `AppHeader` with Planner/Templates links and user menu fed by auth/session state.
3. Add `Breadcrumbs` (initial minimal version) and wire under header.
4. Add `AppErrorBoundary` around protected route tree with retry handler.
5. Add `NotFoundView` route (`*`) with link back to Planner.
6. Ensure redirect on unauthenticated or 401 responses to login shell is active.
7. Wire global providers (QueryClientProvider, Toaster, LiveRegion) at root if not already present.
8. Verify keyboard navigation, skip link, and active-state semantics.
9. Validate by navigating routes; simulate 401 to confirm redirect; trigger error to see boundary.

## View Implementation Plan — App Shell & Support Views

### 1. Overview

The App Shell provides the protected layout, global providers, top navigation, and support views (NotFound and ErrorBoundary). It gates all feature routes behind authentication, handles 401 redirects to the login shell, and offers accessible, semantic structure with skip links. This shell is minimal, resilient, and prepares reference data prefetch where applicable.

### 2. View Routing

- Protected area root layout wrapping feature routes
- Support routes:
  - NotFound: `*`
  - ErrorBoundary: wraps protected tree with retry affordance

### 3. Component Structure

- `AuthGuardedLayout`
  - `AppHeader`
    - Primary Nav: Planner (`/planner`), Templates (`/recipes/templates`)
    - User Menu (current user info)
  - `Breadcrumbs` (optional, basic)
  - `<Outlet />` (feature routes render here)
- `NotFoundView`
- `AppErrorBoundary` (with retry)
- Global providers: QueryClientProvider, Toaster, LiveRegion

### 4. Component Details

#### AuthGuardedLayout

- Description: Wraps protected routes, verifies authentication via existing auth state; on 401 from queries, ensures redirect to login shell.
- Main elements: `header`, `nav`, `main`, skip-to-content link.
- Handled interactions: None user-triggered; reacts to auth/401.
- Handled validation: Ensures user is authenticated before rendering children.
- Types (DTO/ViewModel): Uses `UserView` for header identity.
- Props: `{ children: ReactNode }`.

#### AppHeader

- Description: Top navigation and user profile menu.
- Main elements: `header`, `nav`, links to Planner and Templates; user avatar/name.
- Handled interactions: Nav link clicks; user menu open/close (keyboard accessible).
- Handled validation: Links active-state; keyboard navigation and focus order.
- Types (DTO/ViewModel): `UserView` for identity.
- Props: `{ currentUser?: UserView | null }`.

#### Breadcrumbs

- Description: Optional simple breadcrumb reflecting active route.
- Main elements: `nav[aria-label="Breadcrumb"]`, list of crumbs.
- Handled interactions: Standard navigation; focus-visible styles.
- Handled validation: ARIA attributes present; current page marked.
- Types (DTO/ViewModel): `BreadcrumbItem` (local).
- Props: `{ items: Array<{ label: string; href?: string }> }`.

#### NotFoundView

- Description: Catch-all route with guidance and link back to Planner.
- Main elements: `main` with message and link.
- Handled interactions: Link click to Planner.
- Handled validation: None.
- Types (DTO/ViewModel): None.
- Props: none.

#### AppErrorBoundary

- Description: Error boundary wrapping protected tree; shows fallback with retry.
- Main elements: Fallback UI with error message, “Try again” button.
- Handled interactions: Retry triggers reset (query refetch or re-render); focus moves to fallback.
- Handled validation: Announces error via LiveRegion; keyboard focus management.
- Types (DTO/ViewModel): None.
- Props: `{ children: ReactNode }`.

### 5. Types

- `UserView` (generated): `{ id: string; name: string; avatar?: Avatar | null }`.
- App Shell local types:
  - `BreadcrumbItem = { label: string; href?: string }`.

### 6. State Management

- Auth state: rely on existing auth integration and 401 handling.
- Query state: TanStack Query provider at app root; long `staleTime` for reference prefetch (e.g., users, mealSlots) configured in feature layers, not in shell.
- UI state: header menu open/close is local component state.

### 7. API Integration

- The shell itself does not call feature endpoints directly; it may display current user via existing session state.
- All feature routers are protected on the backend via dependency `get_current_user_context`; unauthenticated requests receive 401.
- Relevant endpoints and types (for feature context):
  - `GET /api/users` → `Array<UserView>` (prefetched by features; not mandatory at shell level).

### 8. User Interactions

- Navigate between Planner and Templates from the AppHeader.
- Use the user menu (open/close via click/keyboard) and access profile actions if available.
- From NotFound, navigate back to Planner.
- On error, press “Try again” in boundary to reset the view.

### 9. Conditions and Validation

- Auth required for all protected routes: if unauthenticated or on 401, redirect to login.
- Accessibility: provide skip link to `main`, semantic landmarks, focus management on route change and error fallback.
- Nav links use `aria-current`/active styles for the active route.

### 10. Error Handling

- Global error boundary with fallback and retry.
- Query errors that are 401 trigger auth redirect (handled by guard logic).
- Non-401 errors surface in boundary; retry resets queries and re-renders children.

### 11. Implementation Steps

1. Create `AuthGuardedLayout` with semantic landmarks and skip link; wrap protected routes.
2. Implement `AppHeader` with Planner/Templates links and user menu fed by auth/session state.
3. Add `Breadcrumbs` (initial minimal version) and wire under header.
4. Add `AppErrorBoundary` around protected route tree with retry handler.
5. Add `NotFoundView` route (`*`) with link back to Planner.
6. Ensure redirect on unauthenticated or 401 responses to login shell is active.
7. Wire global providers (QueryClientProvider, Toaster, LiveRegion) at root if not already present.
8. Verify keyboard navigation, skip link, and active-state semantics.
9. Validate by navigating routes; simulate 401 to confirm redirect; trigger error to see boundary.
