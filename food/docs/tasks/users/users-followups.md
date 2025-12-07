# Auth Flow Revamp Plan: Proactive Refresh & Centralized Session Restoration

## 1. Overview

This document outlines the plan to enhance the authentication system by adopting two key improvements:

1.  **Proactive Token Refresh**: Implement a `TokenRefresher` mechanism to silently refresh access tokens in the background before they expire, preventing session interruptions for active users.
2.  **Centralized Session Restoration**: Implement a root-level check that displays a loading state and pauses the entire application until the user's session status is determined on initial load. This simplifies route protection and prevents content flicker.

These changes will improve session resilience and enhance the user experience by preventing premature redirects and layout shifts on protected routes.

## 2. Component & Hook Structure

### `useTokenRefresher.ts` (New Hook)

- **Description:** A new hook responsible for the entire proactive token refresh lifecycle. It will be consumed exclusively by `AuthProvider`.
- **Responsibilities:**
  - On login/refresh, it receives the new access token.
  - It decodes the token to read its expiration timestamp (`exp`).
  - It schedules a `setTimeout` to trigger a refresh mutation approximately 60 seconds before the token expires.
  - It cancels any pending refresh timers on logout or when the component unmounts.
  - It uses a `BroadcastChannel` (`'auth-channel'`) to notify other tabs. On logout, it sends `{ type: 'logout' }`. On refresh, it sends `{ type: 'refreshed', payload: { ...tokens } }` so other tabs can sync their state without making redundant API calls.
- **Dependencies:** `jwt-decode`, TanStack Query's `useMutation` (for the refresh call), `tokenStorage`.

### `AuthProvider.tsx` (Modified)

- **Description:** The central auth provider will be updated to integrate the token refresher and to provide more detailed status information.
- **Changes:**
  1.  **Expose `isRestoringSession` state:** A new boolean state, `isRestoringSession`, will be added to the `AuthContext`. It will be `true` from the moment the provider mounts until the initial session check (attempting to refresh from `localStorage`) is complete. This allows the root of the application to display a loading indicator and pause routing until the authentication state is known.
  2.  **Integrate `useTokenRefresher`:** The provider will call the `useTokenRefresher()` hook, passing it the access token whenever a session is established or updated.
- **Snippet (`AuthContext`):**
  ```typescript
  interface AuthContextType {
    // ... existing properties
    isRestoringSession: boolean;
  }
  ```

### `main.tsx` (Modified)

- **Description:** The application's entry point will be modified to block rendering of the router while the session is being restored.
- **Logic:**
  1. It will contain a small wrapper component (`App`) that consumes the `AuthContext`.
  2. If `isRestoringSession` is `true`, it will render a full-page loading component (e.g., `PageSpinner`).
  3. If `isRestoringSession` is `false`, it will render the `<RouterProvider>`.
- **Usage (`main.tsx`):**

  ```tsx
  const App = () => {
    const { isRestoringSession } = useAuth(); // From AuthProvider

    // While the app tries to load the session, show a loader
    if (isRestoringSession) {
      return <PageSpinner />;
    }

    // Once resolved, render the router with a known auth state
    return <RouterProvider router={router} />;
  };

  // In the main render function:
  root.render(
    // ... other providers
    <AuthProvider>
      <App />
    </AuthProvider>
    // ...
  );
  ```

## 3. State Management

The primary change to state management is the introduction of the `isRestoringSession` flag in the `AuthContext`.

- **Initial State:** When `AuthProvider` first mounts, `isRestoringSession` is set to `true`.
- **Resolution:** The flag is set to `false` after the initial attempt to refresh the token from `localStorage` has completed (either successfully or not).
- **Purpose:** This flag provides a clear signal to the root of the application that the authentication status is currently being determined. By pausing rendering until this flag is `false`, we ensure that route guards (`beforeLoad`) only run with a definitive session state, preventing premature redirects.

## 4. User Experience & Flows

- **Silent Background Refresh:** An active user will have their session extended automatically without any visible indicators or interruptions. If a background refresh fails, the user is not immediately logged out. The session will simply expire, and they will be prompted to log in again upon their next action that requires authentication.
- **Initial Load of Protected Page:** When a user navigates directly to a protected URL (e.g., `/me`), they will see a full-page loading spinner while `AuthProvider` attempts to restore the session. Once resolved, they will either see the page content or be redirected to the login screen by the `beforeLoad` guard.
- **Cross-Tab Syncing:**
  - If a user logs out in one tab, the `BroadcastChannel` will notify all other open tabs to clear their session state and redirect.
  - If a token is refreshed in one tab, it broadcasts a `refreshed` event with the new tokens. Other tabs listen for this, update their local storage and in-memory state, and restart their own refresh timers. This prevents a cascade of redundant refresh API calls.

## 5. Implementation Steps

1.  **Add Dependency:**

    - Add the `jwt-decode` library to `frontend/package.json`.
    - Run the appropriate package manager command to install it.

2.  **Create `useTokenRefresher.ts`:**

    - Implement the hook with the logic described in section 2.
    - It should accept an access token as an argument.
    - Use `jwt_decode(token).exp` to get the expiration time.
    - Set up a `setTimeout` to call the refresh mutation. Handle timezone and unit conversions (JWT `exp` is in seconds).
    - Implement the `BroadcastChannel` with the specific message protocol for `logout` and `refreshed` events.

3.  **Refactor `AuthProvider.tsx`:**

    - Add the `isRestoringSession` state to the component and the context value.
    - Implement the logic to set `isRestoringSession` to `false` after the initial hydration/refresh attempt concludes.
    - Call `useTokenRefresher` within the provider whenever the access token changes.

4.  **Update `main.tsx`:**

    - Create the `App` wrapper component as described in section 2.
    - Use `useAuth` to get `isRestoringSession` and conditionally render `<PageSpinner>` or `<RouterProvider>`.
    - Ensure the `<App />` component is rendered inside the `<AuthProvider>`.
    - Create a simple, centered `PageSpinner` or similar component if one does not already exist.

5.  **Verify Route Guards:**

    - Ensure all protected routes continue to use the `beforeLoad` helper function for authentication checks. No changes should be necessary to the routes themselves, as the root-level loading now prevents premature redirects.

6.  **Testing:**

    - Manually test the proactive refresh by setting a short token expiry time and observing the network tab.
    - Verify the loading state appears correctly on a hard refresh of a protected route.
    - Test the logout functionality across multiple tabs to ensure the `BroadcastChannel` is working.
    - Confirm that a failed background refresh does not log the user out, but a subsequent API call correctly triggers a redirect.

7.  **Update Documentation:**
    - After implementation is complete, update the `@architecture-frontend.md` document to reflect the new proactive token refresh mechanism and the root-level session restoration flow.

## 8. Critical Review & Refinements

This plan is well-structured and follows modern best practices for frontend authentication. The proposed changes will significantly improve user experience and session resilience. The following points are not flaws but rather refinements and considerations to ensure maximum robustness.

### Interaction with Existing Reactive Refresh

- **Observation:** The current architecture (`@architecture-frontend.md`) describes a _reactive_ token refresh mechanism within `authFetch.ts` that triggers on a `401 Unauthorized` response. The proposed plan introduces a _proactive_ refresh mechanism.
- **Recommendation:** It's crucial that these two systems coexist. The proactive refresh should be the primary mechanism for session extension, while the reactive 401-retry logic should be retained as a critical fallback. This creates a more resilient system that can handle edge cases where a proactive refresh might fail (e.g., temporary network loss, system sleep). The plan implicitly supports this, but it's worth stating explicitly.

### Cross-Tab Refresh Coordination

- **Observation:** The plan excellently specifies using a `BroadcastChannel` to notify other tabs _after_ a refresh is complete, preventing a cascade of redundant API calls. This is the correct approach.
- **Recommendation:** Ensure the implementation is precise. The tab that successfully performs the refresh should be the sole announcer. All other tabs should be passive listeners that, upon receiving the `'refreshed'` event, update their internal state and token storage, and then reset their own refresh timers based on the new token's expiration. This prevents race conditions where multiple tabs might attempt to initiate a refresh simultaneously.
