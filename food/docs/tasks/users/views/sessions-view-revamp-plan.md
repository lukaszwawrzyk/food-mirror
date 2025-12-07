# View Revamp Plan: Sessions

## 1. Overview

This document outlines the plan to revamp the "Sessions" view (`/me/sessions`). The goal is to improve the user experience with a mobile-first, responsive layout, and to enhance security by adding confirmation dialogs for destructive actions. The current implementation uses a table that is not suitable for mobile devices. The revamp will introduce a card-based list for mobile screens while retaining a table for larger screens.

## 2. View Routing

The view will remain accessible at the existing path:

- **Path:** `/me/sessions`

## 3. Component Structure

The view will be refactored into a more modular structure:

```
- SessionsPage (Container)
  - Page (Layout)
    - Card
      - CardHeader (with "Logout All" button)
      - CardContent
        - (Conditional Rendering based on screen size)
        - SessionsTable (Desktop View)
        - SessionsList (Mobile View)
  - LogoutAllDialog (Confirmation Modal)
  - RevokeSessionDialog (Confirmation Modal)
```

## 4. Component Details

### `SessionsPage.tsx`

- **Component description:** The main container for the sessions view. It will fetch session data, handle top-level actions like "Logout All", manage confirmation dialogs, and render the appropriate layout (list or table) based on screen width.
- **Main elements:** `<Page>`, `<Card>`, `<Button>`, `LogoutAllDialog`, `RevokeSessionDialog`, `SessionsTable`, `SessionsList`.
- **Handled interactions:**
  - Clicking the "Logout All" button opens the `LogoutAllDialog`.
  - Receives a "revoke" request from a child component and opens the `RevokeSessionDialog`.
- **Handled validation:** None directly. Delegates to child components.
- **Types:** `SessionViewModel`
- **Props:** None.

### `SessionsTable.tsx`

- **Component description:** Displays sessions in a sortable table for desktop views. This will be an enhanced version of the current table.
- **Main elements:** `shadcn/ui` `<Table>` components.
- **Handled interactions:**
  - Clicking a column header sorts the data.
  - Clicking the "Revoke" button on a row triggers the `onRevoke` callback.
- **Handled validation:** The "Revoke" button is disabled for the current session.
- **Types:** `SessionViewModel[]`
- **Props:**
  - `sessions: SessionViewModel[]`
  - `onRevoke: (session: SessionViewModel) => void`

### `SessionsList.tsx`

- **Component description:** Displays sessions as a list of cards for mobile views.
- **Main elements:** A `<div>` that maps over `sessions` and renders `SessionItem` for each.
- **Handled interactions:** None directly.
- **Types:** `SessionViewModel[]`
- **Props:**
  - `sessions: SessionViewModel[]`
  - `onRevoke: (session: SessionViewModel) => void`

### `SessionItem.tsx`

- **Component description:** A single card representing one session, showing all relevant details and a "Revoke" button.
- **Main elements:** `<Card>`, `<CardContent>`, `<Button>`.
- **Handled interactions:** Clicking the "Revoke" button triggers the `onRevoke` callback.
- **Handled validation:** The "Revoke" button is disabled for the current session.
- **Types:** `SessionViewModel`
- **Props:**
  - `session: SessionViewModel`
  - `onRevoke: (session: SessionViewModel) => void`

### `RevokeSessionDialog.tsx`

- **Component description:** A modal to confirm the revocation of a single session.
- **Main elements:** `shadcn/ui` `<ConfirmDialog>`.
- **Handled interactions:**
  - Clicking "Confirm" triggers the `onConfirm` callback.
  - Clicking "Cancel" or closing the dialog triggers the `onCancel` callback.
- **Handled validation:** None.
- **Types:** `SessionViewModel | null`
- **Props:**
  - `session: SessionViewModel | null`
  - `onConfirm: () => void`
  - `onCancel: () => void`

### `LogoutAllDialog.tsx`

- **Component description:** A modal to confirm logging out from all sessions.
- **Main elements:** `shadcn/ui` `<ConfirmDialog>`.
- **Handled interactions:**
  - Clicking "Confirm" triggers the `onConfirm` callback.
  - Clicking "Cancel" or closing the dialog triggers the `onCancel` callback.
- **Handled validation:** None.
- **Types:** None.
- **Props:**
  - `isOpen: boolean`
  - `onConfirm: () => void`
  - `onCancel: () => void`

## 5. Types

A new `SessionViewModel` will be created to provide the UI with pre-formatted and derived data, separating presentation logic from the raw DTO.

```typescript
// src/features/users/sessions/types/index.ts

import type { UserSessionResponse } from "../../../../api/gen/types.gen";

export type SessionStatus = "current" | "active" | "revoked";

export interface SessionViewModel extends UserSessionResponse {
  issuedAtDate: Date;
  lastSeenAtDate: Date | null;
  refreshExpiresAtDate: Date;
  revokedAtDate: Date | null;
  status: SessionStatus;
  isCurrent: boolean;
  formattedIssuedAt: string;
  formattedLastSeenAt: string;
  formattedRefreshExpiresAt: string;
  formattedRevokedAt: string;
}
```

## 6. State Management

- **Data Fetching:** `useQuery` from `@tanstack/react-query` will continue to be used to fetch sessions.
- **Mutations:** `useMutation` will be used for `revokeSession` and `logoutAll` actions. On success, the sessions query will be invalidated to reflect the changes.
- **UI State:**
  - A `useMediaQuery` hook will be used in `SessionsPage` to determine whether to render `SessionsTable` or `SessionsList`.
  - `useState` in `SessionsPage` will manage the state for the confirmation dialogs (`sessionToRevoke: SessionViewModel | null` and `isLogoutAllDialogOpen: boolean`).
  - Sorting state (`sorting: SortingState`) will be managed within `SessionsTable` using `@tanstack/react-table`.
- **Custom Hook:** A `useSessions` hook can be created to encapsulate the query, mutations, and the mapping logic from DTO to `SessionViewModel`.

## 7. API Integration

- **`GET /api/me/sessions`**: Fetched by `useQuery` with `getUserSessionsApiMeSessionsGetOptions()`. The response `UserSessionResponse[]` will be mapped to `SessionViewModel[]`.
- **`DELETE /api/me/sessions/{session_id}`**: Called by a `useMutation` hook. The mutation will be triggered after the user confirms the action in `RevokeSessionDialog`.
- **`POST /api/auth/logout-all`**: Called by a `useMutation` hook. The mutation will be triggered after the user confirms the action in `LogoutAllDialog`.

## 8. User Interactions

- **View Sessions:** On load, a loading indicator is shown. Then, sessions are displayed as a table on desktop or a list of cards on mobile.
- **Revoke Session:**
  1.  User clicks "Revoke" on a session.
  2.  A confirmation dialog appears, showing device info.
  3.  User clicks "Confirm".
  4.  The session is revoked, a success toast appears, and the list refreshes.
- **Logout From All Sessions:**
  1.  User clicks "Logout From All Devices".
  2.  A confirmation dialog appears.
  3.  User clicks "Confirm".
  4.  The user is logged out, a success toast appears, and they are redirected to the login page.
- **Sort Sessions (Desktop):** User clicks on a table header to sort the data by that column.

## 9. Conditions and Validation

- The "Revoke" button will be disabled for the session marked as `isCurrent: true`. This is handled in `SessionItem` and `SessionsTable`.
- All destructive actions (`revoke`, `logoutAll`) require user confirmation via a modal dialog.

## 10. Error Handling

- **Data Fetching Error:** If the initial query to fetch sessions fails, an error message with a "Retry" button will be displayed in the main content area.
- **Mutation Error:** If `revokeSession` or `logoutAll` mutations fail, a descriptive error toast will be shown using the existing `useApiErrorToast` hook. The confirmation dialog will remain open for the user to retry the action.
- **Empty State:** If the API returns an empty array of sessions, a user-friendly message with an icon will be displayed, indicating that no other sessions were found.

## 11. Implementation Steps

1.  **Create ViewModel:** Define the `SessionViewModel` type and create a mapper function `(dto: UserSessionResponse, currentSessionId: string) => SessionViewModel`.
2.  **Refactor `SessionsPage`:**
    - Move the data fetching and mutation logic into a `useSessions` hook (optional but recommended).
    - Add state management for the confirmation dialogs (`sessionToRevoke`, `isLogoutAllDialogOpen`).
    - Implement the responsive layout using `useMediaQuery` to switch between `SessionsTable` and `SessionsList`.
3.  **Create `SessionsList` and `SessionItem`:** Build the card-based components for the mobile view.
4.  **Refactor `SessionsTable`:**
    - Extract the existing table into this component.
    - Implement sorting using `@tanstack/react-table` and `shadcn/ui`'s `DataTable` patterns.
5.  **Create Confirmation Dialogs:**
    - Implement `RevokeSessionDialog` and `LogoutAllDialog` using `shadcn/ui`'s `<ConfirmDialog>`.
6.  **Wire up Interactions:** Connect the buttons in the UI to open the dialogs, and connect the dialogs' "Confirm" buttons to the corresponding mutation functions.
7.  **Improve Error and Empty States:** Replace the simple text paragraphs with more robust components that include icons and retry functionality where applicable.
8.  **Testing:** Write unit/integration tests for the new components and hooks using Vitest and React Testing Library.
