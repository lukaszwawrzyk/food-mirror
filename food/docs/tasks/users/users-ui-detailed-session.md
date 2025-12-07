# View Implementation Plan – Sessions

## 1. Overview

The **Sessions** view allows an authenticated user to inspect and manage their active authentication sessions. Users can see when each session was issued, when it was last seen, when the refresh token expires, whether it was revoked, and the user agent string recorded at login. From this view users can revoke a specific session (e.g., a lost device) and optionally revoke **all** sessions (global logout). The view aligns with the PRD’s session security requirements (refresh rotation, revocation, soft-delete consequences) and uses the generated OpenAPI client with TanStack Query for data fetching and mutations.

## 2. View Routing

- **Path:** `/me/sessions`
- **Guard:** Protected route (requires valid access token or successful refresh). Unauthorized → redirect to `/login?returnTo=/me/sessions` (relative paths only).
- **Breadcrumb / Title:** “Security / Sessions”

## 3. Component Structure

```

SessionsRoute (/me/sessions)
└─ SessionsView
├─ SessionsHeader
│  ├─ Title
│  └─ ActionsBar
│     ├─ RefreshButton
│     └─ LogoutAllButton
├─ SessionsTable
│  ├─ TableHeader (columns: Status, Issued, Last seen, Expires, User agent, Actions)
│  └─ TableBody
│     └─ SessionRow*
│        ├─ StatusBadge (active | revoked | current)
│        ├─ Dates (formatted)
│        ├─ UserAgent
│        └─ RowActions
│           └─ RevokeSessionButton
├─ EmptyState (if no sessions)
├─ ErrorState (if query error)
└─ ConfirmDialog (generic)
├─ “Revoke this session?”
└─ “Logout from all devices?”

````

- Styling: Tailwind CSS + shadcn/ui components (`Button`, `Badge`, `Table`, `Dialog`, `Alert`, `Skeleton`).
- Accessibility: semantic table, keyboard-focusable action buttons, `aria-live` regions for mutation success/error toasts.

## 4. Component Details

### SessionsRoute

- **Component description:** Route wrapper that applies the `AuthGuard` and provides page-level layout (container, spacing) for `/me/sessions`.
- **Main elements:** Layout container, `<SessionsView />`.
- **Handled interactions:** None (delegates to child).
- **Validation conditions:** Route guard attempts refresh on missing/expired access; failure → redirect to `/login`.
- **Types (DTO/ViewModel):** N/A.
- **Props:** None.

### SessionsView

- **Component description:** Top-level view component that orchestrates data fetch, actions, and UI states.
- **Main elements:** `SessionsHeader`, `SessionsTable`, `EmptyState`, `ErrorState`, `ConfirmDialog`.
- **Handled interactions:**
  - Manual refresh (refetch query).
  - “Logout all” opens confirm dialog → calls `/api/auth/logout-all`.
  - Row “Revoke” opens confirm dialog → calls `DELETE /api/me/sessions/{session_id}`.
- **Validation conditions:**
  - Disable action buttons while mutations in-flight.
  - Prevent duplicate clicks (idempotence handled server-side; still gate UI).
- **Types (DTO/ViewModel):**
  - DTOs from OpenAPI (`UserSessionResponse[]`).
  - VM type `SessionRowVM` (see **§5 Types**).
- **Props:** None.

### SessionsHeader

- **Component description:** Page title and primary actions.
- **Main elements:** Heading, `RefreshButton`, `LogoutAllButton`.
- **Handled interactions:**
  - `onRefresh` → triggers query refetch.
  - `onLogoutAll` → opens confirm dialog; on confirm → POST `/api/auth/logout-all`.
- **Validation conditions:** Show disabled state while mutations run; show success/error toasts.
- **Types:** None.
- **Props:** `{ onRefresh: () => void; onLogoutAll: () => void; logoutAllPending: boolean }`.

### SessionsTable

- **Component description:** Displays sessions in a sortable, accessible table.
- **Main elements:** shadcn `Table` with header and rows, `Badge` for status, `Button` in Actions column.
- **Handled interactions:**
  - Local sorting (by `issuedAt` desc by default; user-toggle on header click).
  - Row “Revoke” → handler up to parent (opens confirm dialog).
- **Validation conditions:**
  - Current session indicator based on comparison with in-memory `currentSessionId` (see **§6 State Management**).
  - Disable “Revoke” button for already-revoked sessions.
- **Types:** `{ rows: SessionRowVM[]; sort: SortState; onSortChange: (s: SortState) => void; onRevokeClick: (id: string) => void; revokePendingId?: string }`.
- **Props:** as above.

### SessionRow

- **Component description:** Single table row render.
- **Main elements:** `StatusBadge`, date cells, user agent cell, `RevokeSessionButton`.
- **Handled interactions:** Click on revoke → bubble to parent.
- **Validation conditions:** Disable when revoked; mark “current” distinctly.
- **Types:** `{ row: SessionRowVM; isRevokePending: boolean; onRevoke: (id: string) => void }`.
- **Props:** as above.

### ConfirmDialog (generic)

- **Component description:** Reusable confirmation dialog for destructive actions.
- **Main elements:** `Dialog`, title, description, Cancel/Confirm buttons.
- **Handled interactions:** Close/cancel/confirm.
- **Validation conditions:** Disable confirm while mutation pending.
- **Types:** `{ open: boolean; title: string; description?: string; confirmText: string; onConfirm: () => void; onOpenChange: (o:boolean)=>void; pending?: boolean }`.
- **Props:** as above.

### EmptyState

- **Component description:** Shown when the user has zero sessions (rare—immediately after global logout).
- **Main elements:** Icon, friendly text, “Refresh” button.
- **Handled interactions:** Refetch query.
- **Validation conditions:** None.
- **Types/Props:** `{ onRefresh: () => void }`.

### ErrorState

- **Component description:** Shown on unrecoverable load error.
- **Main elements:** `Alert` with error message, “Retry”.
- **Handled interactions:** Retry → refetch.
- **Validation conditions:** None.
- **Types/Props:** `{ error: unknown; onRetry: () => void }`.

## 5. Types

> Use **generated TanStack Query types** from `@hey-api/openapi-ts` output. The following type aliases describe what to import/use from the generated client.

**OpenAPI-derived DTOs** (generated):
- `components['schemas']['UserSessionResponse']`
- `components['schemas']['HTTPValidationError']`

**Operation types** (generated):
- `paths['/api/me/sessions']['get']` → `GetUserSessions`
- `paths['/api/me/sessions/{session_id}']['delete']` → `DeleteUserSession`
- `paths['/api/auth/logout-all']['post']` → `LogoutAll`

**Local ViewModel types** (hand-authored):
```ts
type SessionStatus = 'active' | 'revoked' | 'current';

interface SessionRowVM {
  id: string;                    // UUID
  issuedAt: string;              // ISO
  lastSeenAt?: string | null;    // ISO | null
  refreshExpiresAt: string;      // ISO
  revokedAt?: string | null;     // ISO | null
  userAgent?: string | null;
  status: SessionStatus;         // computed
  isExpiringSoon: boolean;       // computed (e.g., < 48h)
}

type SortKey = 'issuedAt' | 'lastSeenAt' | 'refreshExpiresAt' | 'status';
type SortDir = 'asc' | 'desc';

interface SortState {
  key: SortKey;
  dir: SortDir;
}
````

**Helpers:**

```ts
interface MapSessionsOptions {
  currentSessionId?: string | null;
  now?: Date; // inject for testability
}
```

## 6. State Management

* **Server state:** TanStack Query.

  * **Query key:** `['me', 'sessions']`
  * **Query fn:** generated `getUserSessions` client (GET `/api/me/sessions`).
  * **Stale time:** 30s (safe; sessions change rarely).
  * **Retry:** 1 (avoid loops on forbidden/soft-delete).

* **Mutations:**

  * **Revoke session:** `DELETE /api/me/sessions/{session_id}`

    * On success: invalidate `['me','sessions']` and show toast.
    * If revoked current session: clear auth store and route to `/login`.
  * **Logout all:** `POST /api/auth/logout-all`

    * On success: clear auth store (access+refresh) and route to `/login`.
    * Also invalidate any auth-related queries.

* **Local UI state:**

  * `sort: SortState` (default `{ key: 'issuedAt', dir: 'desc' }`).
  * `confirmRevokeId: string | null` (dialog control).
  * `confirmLogoutAllOpen: boolean`.
  * `revokePendingId: string | undefined` (show spinner on a single row).
  * `currentSessionId: string | null` (from AuthStore; equals `accessToken.jti` or server-provided session id).

* **Auth store interop:**

  * Access token in memory; refresh token in memory or localStorage.
  * Expose `logout()` utility to clear tokens, cancel refresh timers, and broadcast across tabs.

## 7. API Integration

* **GET `/api/me/sessions`**

  * **Response:** `UserSessionResponse[]`
  * **React Query:** `useQuery(['me','sessions'], getUserSessions)`
  * **Mapping:** Convert to `SessionRowVM[]`:

    * `status`: `revoked` if `revokedAt != null`; else `current` if `id === currentSessionId`; else `active`.
    * `isExpiringSoon`: `new Date(refreshExpiresAt) - now < 48h`.
* **DELETE `/api/me/sessions/{session_id}`**

  * **Request:** path param `{ session_id: string (uuid) }`
  * **Response:** `204 No Content`
  * **React Query:** `useMutation(deleteUserSession)`
  * **Post-effects:** If `session_id === currentSessionId` → `logout()` and route to `/login`.
* **POST `/api/auth/logout-all`**

  * **Response:** `204 No Content`
  * **React Query:** `useMutation(logoutAll)`
  * **Post-effects:** `logout()` and route to `/login`.

> All requests include `Authorization: Bearer <accessToken>`; 401 → interceptor attempts refresh once; on failure → propagate to guard, clear state, redirect to `/login`.

## 8. User Interactions

**Derived user stories → implementation mapping:**

1. *“As a user, I want to see all my sessions.”*

   * `SessionsView` loads `GET /api/me/sessions`; `SessionsTable` renders rows with sort.
2. *“As a user, I want to revoke a specific session.”*

   * Click row “Revoke” → `ConfirmDialog` → `DELETE /api/me/sessions/{id}` → toast + refetch.
3. *“As a user, I want to revoke all sessions.”*

   * Click “Logout from all devices” → `ConfirmDialog` → `POST /api/auth/logout-all` → clear tokens → `/login`.
4. *“As a user, I want to know which session is the one I’m using.”*

   * “Current” badge when `row.id === currentSessionId`.
5. *“As a user, I want to see whether a session is still valid or revoked.”*

   * Status badge (`active | revoked | current`) + disabled actions for revoked.
6. *“As a user, I want usable feedback.”*

   * Toaster success/error; inline row spinner while revoking; skeletons on initial load.

**Additional interactions:**

* Sort by clicking header cells; toggle asc/desc.
* Manual refresh button re-triggers `refetch()`.
* Keyboard accessibility: tab to actions, `Enter` to activate; dialogs focus trap and Esc to close.

## 9. Conditions and Validation

* **Revocation rules:**

  * You can revoke any session. If it’s the **current** session, the app must immediately log out.
* **Expired/Revoked display:**

  * `revokedAt !== null` → mark as “revoked” (and disable revoke button).
  * `refreshExpiresAt < now` → still display row; status remains `active` unless also revoked (session may be inactive server-side, but UX shows past records until refetch).
* **Soft-deleted account:**

  * Any 401/403 signaling deletion should trigger global `logout()` and redirect to `/account-deleted` (if backend distinguishes it) or `/login`.
* **UUID validation:**

  * Path param must be a UUID (handled by backend). Frontend only sends ids from data; no free-form input.
* **Authorization header:**

  * Ensure `Authorization` is set; interceptor adds/removes around logout.

## 10. Error Handling

* **Load errors (`GET /me/sessions`):**

  * Show `ErrorState` with retry. If error is 401 after refresh attempt → redirect to `/login`.
* **Revoke errors (`DELETE /me/sessions/{id}`):**

  * Show toast with mapped message (from `HTTPValidationError` or generic). Keep dialog open for retry.
* **Logout-all errors:**

  * Show toast; do not clear tokens unless server succeeded.
* **Race conditions:**

  * If a session is already revoked server-side, treat 204 as success; if 404/422, show non-blocking toast and refetch.
* **Network offline:**

  * Inline banner (optional) or toast; allow retry once connection resumes.

## 11. Implementation Steps

1. **Route & Guard**

   * Add `/me/sessions` route in TanStack Router under authenticated layout.
   * Ensure `AuthGuard` is applied; on guard failure redirect to `/login?returnTo=/me/sessions`.
2. **Client & Types**

   * Use generated OpenAPI client (hey-api/openapi-ts). Import operation types and DTOs.
   * Define `SessionRowVM`, `SortState`, mapping helpers.
3. **Queries & Mutations**

   * Implement `useGetSessionsQuery` (`['me','sessions']`).
   * Implement `useDeleteSessionMutation` and `useLogoutAllMutation` with success handlers (invalidate or `logout()` + navigate).
4. **Auth Store Interop**

   * Expose `currentSessionId` (from access token `jti` or server-provided on login) via a selector.
   * Implement `logout()` utility to clear tokens, cancel refresh timers, and broadcast across tabs.
5. **UI Components**

   * Build `SessionsHeader` with Refresh and Logout-all buttons.
   * Build `SessionsTable` using shadcn `Table`; implement local sorting and row actions.
   * Build `ConfirmDialog` using shadcn `Dialog`.
   * Build `EmptyState` and `ErrorState` with shadcn `Alert`.
6. **Mapping & Presentation**

   * Map `UserSessionResponse[]` → `SessionRowVM[]` (status, expiringSoon, etc.).
   * Date formatting via `Intl.DateTimeFormat` with user locale; relative time hints optional.
7. **A11y & UX**

   * Ensure focus management: move focus to dialog on open and back to the trigger on close.
   * `aria-live="polite"` region for success/error toasts if needed.
   * Keyboard shortcuts: Enter to confirm in dialog.
8. **Edge Cases**

   * If revoking current session: close dialog → call mutation → on success immediately `logout()` and navigate to `/login` (skip refresh).
   * If `GET` returns empty: show `EmptyState` with “Refresh” button.
9. **Testing**

   * Unit-test mapper `UserSessionResponse → SessionRowVM` (status logic, expiringSoon).
   * Component tests: table renders rows; revoke button disables for revoked; dialog flows; logout-all triggers logout.
   * Integration test: mutation success invalidates query and updates UI.
10. **Polish**

    * Add loading skeletons for table rows.
    * Add badges: `current` (primary), `active` (default), `revoked` (destructive/subtle).
    * Ensure consistent toasts on success/failure.
