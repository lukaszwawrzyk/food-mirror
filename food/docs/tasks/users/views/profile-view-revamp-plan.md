# View Revamp Plan: Profile

## 1. Overview

This document outlines the revamp plan for the user Profile view (`/me`). The current implementation displays user details, security options, and language settings as a vertical stack of separate cards. This approach is functional but lacks cohesion and is not optimal for mobile devices, requiring excessive scrolling.

The goal of this revamp is to:

1.  **Redesign the UI** into a more integrated, user-friendly layout using tabs.
2.  **Improve User Experience (UX)** by implementing optimistic updates for profile changes, providing a more responsive feel.
3.  **Enhance visual feedback** by adding loading states to asynchronous actions.

## 2. View Routing

The view will remain accessible at the following protected path:

- **Path:** `/me`

## 3. Component Structure

The existing card-based components will be removed and replaced by a single, tabbed component. The page logic will remain in `ProfilePage`, which will now render the new `ProfileView`.

```
- ProfilePage
  - Page
    - h1: "My Profile"
    - ProfileView
      - Tabs (shadcn/ui component)
        - TabsList
          - TabsTrigger ("Profile")
          - TabsTrigger ("Security")
          - TabsTrigger ("Settings")
        - TabsContent ("Profile")
          - Form
            - FormField (displayName)
            - FormField (avatar)
            - Button (submit)
        - TabsContent ("Security")
          - (Info: last login, password changed)
          - Button (link to /me/change-password)
          - Button (link to /me/sessions)
          - Button (logout)
          - Button (logout all)
        - TabsContent ("Settings")
          - LanguageSelector
          - Separator
          - DeleteAccountSection
            - Button (opens confirmation)
      - ConfirmDialog (for delete account)
```

## 4. Component Details

### `ProfilePage.tsx` (Modified)

- **Component description:** The main page component that fetches user data, manages the form state with `react-hook-form`, and handles all API interactions (`updateProfile`, `logout`, etc.). It will be simplified to render the new `ProfileView` component, passing down the necessary props.
- **Main elements:** `Page` layout component, `ProfileView`.
- **Handled events:** All logic for form submission, logout, logout all, and account deletion will be handled here. The form submission logic will be updated to include optimistic updates.
- **Types:** Uses `ProfileFormValues`, `UserProfile`, `UpdateProfileRequest`.
- **Props:** None.

### `ProfileView.tsx` (New)

- **Component description:** A presentational component that implements the new tabbed layout for the profile page. It receives all data and event handlers from `ProfilePage`.
- **Main elements:** `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` from `shadcn/ui`. It will structure the profile form, security actions, and settings into three distinct tabs.
- **Handled interactions:** Renders the UI and connects user interactions (button clicks, form inputs) to the handlers passed down via props.
- **Types:** `ProfileFormValues`.
- **Props:**
  - `form`: The `UseFormReturn` object from `react-hook-form`.
  - `onSubmit`: Form submission handler.
  - `isSubmitting`: Boolean to indicate form submission state.
  - `user`: The `UserProfile` object.
  - `onLogout`, `onLogoutAll`, `onDeleteAccount`: Handlers for security actions.
  - `language`, `languageOptions`, `onLanguageChange`: Props for the language selector.

### Deleted Components

- `ProfileDetailsCard.tsx`
- `ProfileSecurityCard.tsx`
- `ProfileLanguageCard.tsx`

## 5. Types

No new or modified types are required. The existing `ProfileFormValues`, `UserProfile`, and `UpdateProfileRequest` types are sufficient.

## 6. State Management

The core form state will continue to be managed by `react-hook-form` within `ProfilePage.tsx`. The key change is the introduction of optimistic updates for profile changes using TanStack Query.

- **Optimistic Updates:** The `handleSubmit` function in `ProfilePage` will be rewritten to leverage TanStack Query's mutation features:
  - **`onMutate`:** Before the API call, the local query cache for `['me']` will be updated instantly with the new `displayName` or `avatar` using `queryClient.setQueryData`. The old user data will be saved in context for potential rollback.
  - **`onError`:** If the API call fails, the cache will be reverted to the old data using the context saved in `onMutate`. An error toast will be displayed.
  - **`onSettled`:** The `['me']` query will be invalidated to re-fetch from the server, ensuring eventual consistency.

## 7. API Integration

- **`PATCH /api/me`:** The integration will be enhanced with the optimistic update flow described above. The request payload logic (sending only changed fields) will be preserved.
- All other API calls (`logout`, `delete`, etc.) remain unchanged but will have loading indicators on the buttons that trigger them to improve user feedback.

## 8. User Interactions

- **Editing Profile:** User changes their display name. The UI updates immediately. The "Save Changes" button shows a loading state while the request is in-flight. On failure, the UI reverts to the original state.
- **Navigating Tabs:** User clicks on "Security" or "Settings" tab. The content area switches instantly to the corresponding options. The layout will be responsive, potentially switching to a vertical navigation list on smaller screens.
- **Performing Security Actions:** User clicks "Logout". The button becomes disabled and shows a spinner. Upon completion, the user is redirected.
- **Deleting Account:** User clicks "Delete Account". A `ConfirmDialog` appears. The confirm button in the dialog will have a loading state during the API call.

## 9. Conditions and Validation

- **Client-side:** Validation for `displayName` (required, max length) will be handled by the existing Zod schema. `AvatarUploader` will continue to handle validation for avatar files (size, type).
- **Server-side:** The logic for only sending changed fields to the `PATCH /api/me` endpoint will be preserved, preventing unnecessary API calls.

## 10. Error Handling

- **Optimistic Update Failure:** If the `PATCH /api/me` call fails, the UI will roll back to its previous state, and a toast notification will inform the user of the failure.
- **Field-Specific Errors:** If the API returns a 422 validation error, the optimistic update will be rolled back, and the specific error message will be displayed on the corresponding form field.
- **Other Actions:** Failures in logout or account deletion will be communicated via toast notifications.

## 11. Implementation Steps

1.  **Create `ProfileView.tsx`:**
    a. Build the new tabbed layout using `Tabs` from `shadcn/ui`.
    b. Create three tabs: "Profile", "Security", and "Settings".
    c. Migrate the JSX and logic from the old `Profile...Card.tsx` components into the appropriate tabs. This component will be purely presentational.
2.  **Refactor `ProfilePage.tsx`:**
    a. Remove the rendering of the old card components.
    b. Render the new `ProfileView` component, passing all necessary data and handlers as props.
    c. Rewrite the `handleSubmit` function to implement optimistic updates using TanStack Query's `useMutation` hook (or a custom hook that wraps it).
    d. Add loading states to the `logout`, `logoutAll`, and `deleteAccount` handlers.
3.  **Delete Old Components:** Remove the `ProfileDetailsCard.tsx`, `ProfileSecurityCard.tsx`, and `ProfileLanguageCard.tsx` files.
4.  **Styling and Responsiveness:**
    a. Ensure the new tabbed layout is fully responsive. On mobile, the tabs might be best displayed as a select menu or in a vertical list to save space.
5.  **Testing:**
    a. Manually test the optimistic update for both `displayName` and `avatar`. Verify success and failure (rollback) cases.
    b. Test all security actions and verify loading states.
    c. Verify the layout is correct and usable on various screen sizes.
