# View Revamp Plan: Change Password

## 1. Overview

This document outlines the plan to revamp the "Change Password" view, currently located at `/me/change-password`. The goal is to enhance the user experience by implementing a mobile-first, card-based layout, improving user feedback, and strengthening validation, in line with the project's PRD and tech stack. The key changes include adding an informational alert about session revocation, introducing password visibility toggles, and providing a clearer success state upon completion.

## 2. View Routing

The view will remain accessible at the existing path:
- **Path:** `/me/change-password`
- **Access:** Requires user authentication.

## 3. Component Structure

The revamped view will adopt a more structured and centered layout. The component hierarchy will be as follows:

```
- ChangePasswordPage (Route Component)
  - PageLayout
    - div (Centering container)
      - Card (shadcn/ui)
        - CardHeader
          - CardTitle
          - CardDescription
        - CardContent
          - (Conditional Rendering)
            - IF NOT isSuccess:
              - Alert (Info about session revocation)
              - ChangePasswordForm
                - FormField (currentPassword) -> PasswordInput
                - FormField (newPassword) -> PasswordInput
                - FormField (confirmPassword) -> PasswordInput
                - Button (Submit)
            - IF isSuccess:
              - ChangePasswordSuccess
                - Success Icon
                - Success Message
                - Link (to Profile Page)
```

## 4. Component Details

### `ChangePasswordPage.tsx` (Modified)

-   **Component description:** The main route component that structures the page. It will now center a `Card` component that contains all the view's content, providing a focused and clean UI.
-   **Main elements:**
    -   A root `div` to center the card on larger screens (`min-h-screen flex items-center justify-center`).
    -   `<Card>`: A container for the form and related information. It will have a max-width for desktop and be full-width on mobile.
    -   `<CardHeader>`: Contains the title ("Change Password") and a description ("Update your password. For your security, all other active sessions will be logged out.").
    -   `<CardContent>`: Will conditionally render either the `ChangePasswordForm` or the `ChangePasswordSuccess` component based on the submission status.
-   **Handled interactions:** Manages the `isSuccess` state to toggle between the form and the success view.
-   **Props:** None.

### `ChangePasswordForm.tsx` (Modified)

-   **Component description:** The form for changing the password. It will be refactored to include better validation, improved inputs, and an informational alert.
-   **Main elements:**
    -   `<Alert>`: A `shadcn/ui` Alert component with an `Info` icon, prominently displayed above the form fields, explaining that submitting will log the user out of other devices.
    -   `<PasswordInput>`: A new, reusable component will be used for `currentPassword`, `newPassword`, and `confirmPassword` fields to provide a show/hide password toggle.
    -   `<Button>`: The submit button will show a loading state during the API call.
-   **Handled events:** Form submission, which triggers validation and the API call via the `useChangePassword` hook.
-   **Validation conditions:** The Zod schema will be updated to enforce stricter password rules.
-   **Props:**
    -   `onSuccess: () => void`: A callback function to be called when the password change is successful, used to update the parent's state.

### `PasswordInput.tsx` (New)

-   **Component description:** A reusable wrapper around the `shadcn/ui` `Input` component that includes a button to toggle password visibility.
-   **Main elements:**
    -   A `div` with `relative` positioning.
    -   `<Input>`: The input field. Its `type` will be toggled between `text` and `password`.
    -   `<Button>`: An icon-only button positioned at the end of the input, toggling visibility and switching between an `Eye` and `EyeOff` icon.
-   **Handled interactions:** Click on the toggle button.
-   **Props:** It will forward all standard `React.InputHTMLAttributes` to the underlying `<Input>` component, making it a seamless replacement.

### `ChangePasswordSuccess.tsx` (New)

-   **Component description:** A component displayed after a successful password change, providing clear feedback to the user.
-   **Main elements:**
    -   A `div` with flexbox to center content (`flex flex-col items-center gap-4`).
    -   An icon, such as `<CheckCircle2>`, to visually confirm success.
    -   A paragraph with a success message: "Your password has been changed successfully."
    -   A `<Link>` component from TanStack Router styled as a `Button` to navigate the user back to the main profile page (`/me`).
-   **Props:** None.

## 5. Types

### `ChangePasswordFormSchema` (ViewModel)

The Zod schema for form validation will be updated to enforce stronger password complexity, as required by the PRD.

```typescript
import { z } from 'zod';

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { message: 'Current password is required.' }),
  newPassword: z.string()
    .min(8, { message: 'Password must be at least 8 characters long.' })
    .refine(
      (password) => {
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumber = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*()]/.test(password);
        return [hasUpperCase, hasLowerCase, hasNumber, hasSpecialChar].filter(Boolean).length >= 2;
      },
      {
        message: 'Password must contain characters from at least two of the following categories: uppercase, lowercase, numbers, or special characters.',
      }
    ),
  confirmPassword: z.string(),
}).refine(data => data.newPassword === data.confirmPassword, {
  message: "New passwords do not match.",
  path: ["confirmPassword"], // Apply error to the confirmation field
});

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
```

## 6. State Management

-   **Local State:** The `ChangePasswordPage` will manage a single local state variable:
    -   `const [isSuccess, setIsSuccess] = useState(false);`
    -   This boolean state will control the conditional rendering of the `ChangePasswordForm` versus the `ChangePasswordSuccess` component. It is set to `true` via the `onSuccess` prop passed to the form.
-   **Custom Hooks:**
    -   `useChangePassword`: This existing hook (wrapping `useMutation`) will be used. Its `onSuccess` callback will be modified to:
        1.  Display a more informative success toast: "Password changed. All other sessions have been logged out."
        2.  Invalidate the user profile query to ensure the UI reflects the updated `passwordChangedAt` timestamp: `queryClient.invalidateQueries({ queryKey: ['me'] })`.
        3.  Trigger the `onSuccess` callback passed via props to update the page's view state.

## 7. API Integration

-   **Endpoint:** `POST /api/auth/change-password`
-   **Request DTO:** `ChangePasswordRequest` from `types.gen.ts`.
    ```typescript
    {
      "currentPassword": "string",
      "newPassword": "string"
    }
    ```
-   **Success Response:** `204 No Content`.
-   **Error Response:** `422 Unprocessable Entity` with `HTTPValidationError` body for issues like an incorrect current password.
-   **Integration:** The `useChangePassword` hook will handle the API call. The form will pass the validated `currentPassword` and `newPassword` fields.

## 8. User Interactions

-   **Typing in password fields:** The user receives real-time validation feedback based on the Zod schema.
-   **Toggling password visibility:** Clicking the eye icon in any password field shows or hides the entered text.
-   **Submitting the form:**
    -   On success, the form is replaced by the `ChangePasswordSuccess` component, and a success toast is shown.
    -   On failure (e.g., incorrect current password), an error toast appears with a descriptive message, and the form remains active.

## 9. Conditions and Validation

-   **Authentication:** The view is protected by the `requireAuth` guard. API calls are made using `authFetch`, which handles token injection and refresh.
-   **Form Fields:**
    -   `currentPassword`: Must not be empty.
    -   `newPassword`: Must be at least 8 characters and meet the 2-category complexity rule.
    -   `confirmPassword`: Must match `newPassword`.
-   All validation is performed client-side before submission to provide immediate feedback.

## 10. Error Handling

-   **Incorrect Current Password:** The API will return a `422` error. The `onError` handler in `useChangePassword` will catch this and display a specific toast message, e.g., "The current password you entered is incorrect. Please try again."
-   **Network/Server Errors:** Generic errors (e.g., 500) will be handled by `useApiErrorToast`, showing a message like "An unexpected error occurred. Please try again later."
-   **Validation Errors:** Zod-based validation errors are displayed inline under each form field as the user types or on submission attempt.

## 11. Implementation Steps

1.  **Create `PasswordInput.tsx`:** Develop the new reusable password input component with a visibility toggle. Ensure it's a fully compatible replacement for the standard `Input`.
2.  **Create `ChangePasswordSuccess.tsx`:** Build the static success component with an icon, message, and a link back to the profile page.
3.  **Update Zod Schema:** Modify `changePasswordSchema` in `ChangePasswordForm.tsx` to include the new, stricter password complexity rule.
4.  **Refactor `ChangePasswordForm.tsx`:**
    -   Replace the existing `<Input>` fields with the new `<PasswordInput>` component.
    -   Add the `<Alert>` component above the form fields to inform users about session revocation.
    -   Update the `useChangePassword` hook's `onSuccess` callback to invalidate the query and call the `onSuccess` prop.
5.  **Revamp `ChangePasswordPage.tsx`:**
    -   Introduce the `Card`-based layout and the centering container.
    -   Add the `CardHeader` with the title and description.
    -   Implement the `isSuccess` state and the conditional logic in `CardContent` to switch between the form and the success component.
    -   Pass the `setIsSuccess` function as the `onSuccess` prop to `ChangePasswordForm`.
6.  **Testing:** Manually test all user flows: successful change, incorrect current password, validation errors, and password visibility toggling. Verify responsiveness on different screen sizes.
