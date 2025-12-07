# Products: Global Dialogs — Implementation Plan

## Scope

- Implement global dialogs for products and categories per PRD:
  - DuplicateConflictDialog (Products)
  - ConfirmDeleteDialog (Products, Categories)
  - RestrictDeleteDialog (Products only, on 409 RESTRICT)
- Replace any ad-hoc dialogs in products with the standardized patterns used in users (e.g., `ConfirmDialog`).

## UX Flows

- Duplicate product conflict (create/update):
  - Trigger: POST/PATCH returns 409 with payload `{ conflict_with_product_id, conflict_name }`.
  - Dialog shows conflict name, link to existing product details `/products/:id`.
  - Actions:
    - Go to existing: navigate to `/products/:id`.
    - Rename: close dialog and return focus to the name field with previous form state intact.
- Product delete:
  - Primary flow: show `ConfirmDeleteDialog` and attempt DELETE.
  - If DELETE returns 409 due to FK RESTRICT: show `RestrictDeleteDialog` explaining references and offering CTA "Archive instead" that calls archive mutation.
- Category delete:
  - Pre-flight: fetch `GET /api/products/categories/{id}?with_counts=true`.
  - Show `ConfirmDeleteDialog` with `productCount` in copy.
  - On confirm: call DELETE; on success, list refreshes.

## Components

- Reuse shared primitives from users:
  - `frontend/src/shared/components/dialogs/ConfirmDialog.tsx` for generic confirmations.
  - `frontend/src/shared/components/ui/dialog.tsx` for base UI.
- New product-specific wrappers:
  - `DuplicateConflictDialog.tsx`
    - Props: `open`, `onOpenChange`, `conflictName`, `conflictWithProductId`, `onRename`, `onGo`.
    - Renders name, link button to existing, secondary to rename.
  - `RestrictDeleteDialog.tsx`
    - Props: `open`, `onOpenChange`, `onArchive`, `isArchiving`.
    - Copy explains why deletion is blocked and suggests archive.
  - `CategoryDeleteDialog.tsx`
    - Props: `open`, `onOpenChange`, `categoryName`, `productCount`, `onConfirm`, `isProcessing`.
    - Uses `ConfirmDialog` under the hood with dynamic description.

## Hooks and State

- Error handling for mutations uses existing `useApiMutation` and `useApiErrorHandler(form)`:
  - On 409 with `conflict_with_product_id` and `conflict_name`, set `duplicateConflict` state to open `DuplicateConflictDialog`.
  - Keep form state intact; on Rename action, focus the `name` field (`form.setFocus('name')`).
- Product delete handler:
  - Open `ConfirmDialog` first.
  - If DELETE fails with 409 (RESTRICT), set `restrictDeleteOpen = true` and allow user to archive.
- Category delete handler:
  - Before dialog open, fetch `with_counts` to get `productCount`.
  - Pass the count into dialog description.

## API Integration

- Products:
  - `POST /api/products` and `PATCH /api/products/{product_id}`: intercept 409 payload shape `{ conflict_with_product_id, conflict_name }`.
  - `DELETE /api/products/{product_id}`: if 409, trigger `RestrictDeleteDialog`.
  - `POST /api/products/{product_id}/archive` for archive CTA.
- Categories:
  - `GET /api/products/categories/{id}?with_counts=true` on delete request.
  - `DELETE /api/products/categories/{id}` on confirm.

## Routing

- Use `useNavigate` to go to `/products/:id` from duplicate dialog.
- Preserve current search state when navigating back from details if applicable.

## i18n

- Add namespaced strings under `products.dialogs.*`:
  - duplicate.title, duplicate.description, duplicate.goToExisting, duplicate.rename
  - delete.title, delete.description
  - restrict.title, restrict.description, restrict.archiveCta
  - categories.delete.title, categories.delete.description(count)

## Accessibility

- All dialogs: focus trap, labeled title/description, ESC to close, return focus to invoker.
- On Rename: programmatically focus the `name` input.
- Ensure link/button roles are correct; `Go to existing` is a button that navigates.

## Empty/Error States and Toasts

- Validation errors map to form fields via `useApiErrorHandler(form)`.
- For network/5xx, show toasts; for 409 duplicate, prefer dialog + inline error on `name`.
- Keep dialogs open when an action fails to allow retry.

## Testing

- Unit tests for dialog components render and callbacks.
- Integration tests for:
  - 409 duplicate during create and update triggers dialog; rename keeps state.
  - Delete product → 409 → restrict dialog → archive success path.
  - Category delete shows productCount fetched pre-flight, confirms and refreshes.

## Implementation Steps

1. Create components:
   - `frontend/src/features/products/components/DuplicateConflictDialog.tsx`
   - `frontend/src/features/products/components/RestrictDeleteDialog.tsx`
   - `frontend/src/features/product_categories/components/CategoryDeleteDialog.tsx`
2. Wire into products form submit handlers (create/update):
   - Catch 409, set duplicate dialog state with payload.
3. Wire into products list/detail delete handlers:
   - Show confirm; on 409, open restrict dialog; archive on CTA.
4. Wire into categories view delete flow:
   - Fetch counts, show dialog, confirm delete.
5. Add i18n keys and copy.
6. Add tests and update docs.

## Notes and Patterns Borrowed from Users

- Mirror `ConfirmDialog` usage pattern as in `ProfileView` and sessions dialogs.
- Keep dialog open on failed async confirm to allow retry.
- Pass `isProcessing` to disable buttons and show spinner during actions.
