# Account Deleted View Revamp Plan

## 1. Overview

This document outlines the plan to revamp the `Account Deleted` view, located at `/account-deleted`. The current implementation is a basic informational page. The goal is to enhance the user experience by providing a more visually appealing, reassuring, and clear confirmation of account deletion, along with well-defined next steps for the user. The revamp will focus on improving the layout, messaging, and visual design using the existing `shadcn/ui` component library and Tailwind CSS.

## 2. View Routing

- **Path:** `/account-deleted`
- **Access:** Public. Users are redirected here after successfully soft-deleting their account from the profile page.

## 3. Component Structure

The view will be built using a single page component, `AccountDeletedPage`, which will be centered within the main `Page` layout. The component hierarchy will be simple and focused on clear presentation.

```
<Page maxWidth="narrow">
  <Card>
    <CardHeader>
      <div (Icon container)>
        <CheckCircleIcon />
      </div>
      <CardTitle />
      <CardDescription />
    </CardHeader>
    <CardFooter>
      <Button (primary CTA for Register) />
      <Button (secondary CTA for Login) />
    </CardFooter>
  </Card>
</Page>
```

## 4. Component Details

### `AccountDeletedPage.tsx`

This is the main component for the view.

- **Component Description:** A page component that renders a centered card confirming the successful deletion of the user's account. It uses an icon, a clear title, a descriptive message, and provides two calls-to-action: creating a new account or navigating to the login page.
- **Main HTML Elements & Child Components:**
  - `Page`: A layout component to provide consistent max-width and padding.
  - `Card`: The main container for the content, providing a visually distinct block.
    - `CardHeader`: Contains the icon, title, and description, all center-aligned.
      - An `Icon` component (e.g., `CheckCircleIcon` from a library like `lucide-react`) to provide a positive visual cue.
      - `CardTitle`: A large heading, e.g., "Account Deleted Successfully."
      - `CardDescription`: A paragraph explaining what happened and what the user can do next. e.g., "Your account has been permanently deleted. We're sorry to see you go. If you'd like to join us again, you can create a new account anytime."
    - `CardFooter`: Contains the action buttons, arranged to suggest a primary and secondary action.
      - `Button` (primary): A link to the registration page. Text: "Create a New Account".
      - `Button` (secondary, variant="ghost"): A link to the login page. Text: "Go to Login Page".
- **Handled Events:**
  - Clicking the "Create a New Account" button navigates the user to `/register`.
  - Clicking the "Go to Login Page" button navigates the user to `/login`.
- **Props:** None.

## 5. User Interactions

- **User lands on the page:** The user sees a confirmation card telling them their account was deleted. The message is clear and provides a sense of finality and success.
- **User clicks "Create a New Account":** The user is taken to the `/register` route to start the registration process. This is the primary, recommended action.
- **User clicks "Go to Login Page":** The user is taken to the `/login` route. This allows them to log in with a different account if they have one.

## 6. Implementation Steps

1.  **Update `AccountDeletedPage.tsx`:**
    - Remove the existing red-themed `Card` styling (`border-red-200`, `bg-red-50`, `text-red-700`).
    - Modify the `Card` and its children to be center-aligned using flexbox utilities (`flex`, `flex-col`, `items-center`, `text-center`).
    - Add an icon component (e.g., `CheckCircleIcon` from `lucide-react`). Ensure `lucide-react` is a dependency.
    - Update the text content for `CardTitle` and `CardDescription` using `useTranslation`. The new translation keys and values will be:
      - `accountDeleted.title`: "Account Deleted Successfully"
      - `accountDeleted.description`: "Your account has been permanently deleted. We're sorry to see you go. If you'd like to join us again, you can create a new account anytime."
      - `accountDeleted.createAccount`: "Create a New Account"
      - `accountDeleted.loginAgain`: "Go to Login Page"
    - Restructure the action buttons inside a `CardFooter`.
    - The "Create a New Account" button should be the default variant.
    - The "Go to Login Page" button should use a less prominent variant, such as `ghost` or `link`.
    - Ensure both buttons use the `<Link>` component from `@tanstack/react-router` wrapped by the `asChild` prop on the `Button` component.
2.  **Update Translation Files:**
    - Add/update the new keys (`accountDeleted.title`, `accountDeleted.description`, `accountDeleted.createAccount`, `accountDeleted.loginAgain`) in the relevant i18n JSON files (e.g., `en.json`, `pl.json`) with the English text provided above and their Polish equivalents.
3.  **Verify Dependencies:**
    - Check `package.json` to ensure `lucide-react` is installed. If not, add it.
4.  **Testing:**
    - Manually verify the page renders correctly at `/account-deleted`.
    - Confirm that the text and icon are displayed as expected.
    - Test the navigation of both buttons to ensure they lead to `/register` and `/login` respectively.
