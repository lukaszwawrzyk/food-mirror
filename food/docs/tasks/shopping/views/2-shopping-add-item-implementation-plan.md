# Component Implementation Plan Shopping — Add Item

## 1. Overview

- Purpose: Provide an inline/overlay control on the Shopping view to add either a catalogued product or an uncatalogued text item with a grams quantity.
- Modes: Desktop opens a focused modal overlay; mobile renders inline in the header/footer area. Optional `?add=1` search param opens/focuses the control.
- Outcomes: On submit, POSTs to add the item to the latest shopping list, then updates the list (optimistic and/or invalidate/refetch), and returns focus to the list context.

## 2. Component Location

- Feature slice: `frontend/src/features/shopping/add/`
  - `components/`
    - `AddItemControl.tsx` (entry; decides desktop vs mobile presentation)
    - `AddItemForm.tsx` (shared form body: product combobox, quantity input, submit)
    - `ProductComboboxWithCreate.tsx` (search + create uncatalogued option)
    - `QuantityInput.tsx` (grams input with validation hints)
    - `AddItemOverlay.tsx` (desktop Dialog wrapper)
    - `AddItemInline.tsx` (mobile inline wrapper)
  - `hooks/`
    - `useAddItem.ts` (mutation + side-effects)
    - `useAddItemOpenState.ts` (syncs `?add=1` search param, keyboard focus)
  - `services/`
    - `shopping.add.api.ts` (wrap SDK add item call)
  - `shared/`
    - `types.ts` (VMs + form types)
    - `format.ts` (grams formatting/parsing)
- Integration with Shopping view (from plan 1): `ShoppingLatestListPage` imports and renders `AddItemControl` in the header area. The page passes `disabled={!list}` and reads/writes search param `add` to open/close the control.

## 3. Component Structure

- AddItemControl
  - Decides container (Dialog vs inline) using `useMobileLayout()`.
  - Hosts AddItemForm and wires open/close state (search param).
- AddItemOverlay (desktop)
  - `Dialog` with focus trap; title, AddItemForm, actions.
- AddItemInline (mobile)
  - Inline panel inside header/footer; keeps page scroll.
- AddItemForm
  - ProductComboboxWithCreate, QuantityInput, Submit/Cancel actions.
- ProductComboboxWithCreate
  - ARIA combobox using `Command` primitives; searches products; provides an “Add as uncatalogued” row.
- QuantityInput
  - `Input` with numeric mask; shows “g”; validates > 0.

## 4. Component Details

### AddItemControl

- Component description: Entry component mounted by Shopping page to add items; controls open state and mode.
- Main elements: container; renders `AddItemOverlay` (desktop) or `AddItemInline` (mobile) with `AddItemForm`.
- Handled interactions: Open/close (search param), Escape to close, focus management.
- Handled validation: Disables open/submit when latest list is unavailable.
- Types: `AddItemFormValues`, `AddItemTarget` (union product/uncatalogued), `OpenState`.
- Props: `{ disabled?: boolean }`.

### AddItemOverlay

- Component description: Desktop modal using `Dialog`; autofocuses search input.
- Main elements: `Dialog`, title, `AddItemForm`, primary/secondary actions.
- Handled interactions: Close on backdrop/Escape; prevent close while submitting.
- Handled validation: Disable actions when invalid or pending.
- Types: None besides form types.
- Props: `{ open: boolean; onOpenChange(open: boolean): void; disabled?: boolean }`.

### AddItemInline

- Component description: Mobile inline panel; minimal chrome, stays within header/footer.
- Main elements: container with `AddItemForm` and small action row.
- Handled interactions: Collapse/expand; scroll into view on open.
- Handled validation: Same as overlay.
- Types: None besides form types.
- Props: `{ open: boolean; onOpenChange(open: boolean): void; disabled?: boolean }`.

### AddItemForm

- Component description: The form body for selecting/creating the item and entering grams.
- Main elements: `ProductComboboxWithCreate`, `QuantityInput`, `Button` submit, `Button` cancel.
- Handled interactions:
  - Enter selects highlighted result; Enter with no highlight creates uncatalogued; Shift+Enter forces uncatalogued.
  - On submit: calls mutation and resets/close based on mode.
- Handled validation:
  - Requires either selected product or non-empty uncatalogued text.
  - Grams required for product items; optional for uncatalogued items.
  - When provided, grams must be parsed to positive number; caps at 100000.
- Types: `AddItemFormValues`, `ProductOptionVM`.
- Props: `{ onSubmit(values: AddItemFormValues): void; onCancel(): void; pending: boolean; }`.

### ProductComboboxWithCreate

- Component description: Searchable product picker with explicit “Add ‘{query}’ as uncatalogued” option.
- Main elements: `Popover` + `Command`, `CommandInput`, `CommandGroup`, `CommandItem` for results and the create option; live region for result count.
- Handled interactions: Debounced search; highlight navigation; Enter/Shift+Enter path; clear selection.
- Handled validation: Announce empty/no-match states; label and aria attributes for combobox.
- Types: `ProductView`, `ProductOptionVM`.
- Props: `{ value: ProductOptionVM | null; onChange(v: ProductOptionVM | null): void; onForceCreate(raw: string): void; disabled?: boolean }`.

### QuantityInput

- Component description: Numeric grams input with formatting helpers and inline validation.
- Main elements: `Input` with suffix "g"; helper text for errors; placeholder text when optional.
- Handled interactions: OnChange normalizes decimal separator; onBlur formats.
- Handled validation: > 0, <= 100000, numeric (when provided).
- Types: none beyond simple `{ grams?: string }` in form.
- Props: `{ value?: string; onChange(v: string): void; disabled?: boolean; error?: string; required?: boolean }`.

## 5. Types

- API DTOs (generated):
  - `AddItemRequest` → `{ id: ProductShoppingListItem | UncataloguedShoppingListItem; quantity?: MassInput }`
  - `ProductShoppingListItem` → `{ type?: 'product'; productId: string }`
  - `UncataloguedShoppingListItem` → `{ type?: 'uncatalogued'; rawText: string }`
  - `MassInput` → `{ grams: number | string }`
  - `ProductView` (search results)
- ViewModels / Form types (new):
  - `AddItemFormValues`:
    - `mode: 'product' | 'uncatalogued'`
    - `product?: { id: string; name: string } | null`
    - `rawText?: string` (when mode = uncatalogued)
    - `grams?: string` (UI string; optional for uncatalogued; parsed to number on submit when provided)
  - `ProductOptionVM`:
    - `id: string; name: string`
  - `AddItemTarget` (derived at submit):
    - `({ type: 'product'; productId: string }) | ({ type: 'uncatalogued'; rawText: string })`

## 6. State Management

- Local form state via `react-hook-form` + `zodResolver`:
  - Schema: requires (product OR rawText), and grams numeric > 0 and <= 100000 when provided.
  - Grams required for product items; optional for uncatalogued items.
  - Normalize commas to dots for decimals; round to 3 decimals before send.
- Async state via React Query:
  - Search: reuse `useProductSearch({ query, limit: 10, enabled: open })`.
  - Mutation: `useAddItem()` using `useApiMutation` wrapping SDK `addItemApiShoppingLatestItemsPost`.
  - On success: invalidate `['shopping','latest']` and optionally optimistically insert (optional, not required initially).
- Open state:
  - `useAddItemOpenState()` syncs `add` search param with open boolean; controls focus on open.

## 7. API Integration

- Search products:
  - SDK: `listProductsApiProductsGet({ query: { page: 1, page_size: 10, sort_by: 'name', sort_order: 'asc', query } })`
  - Response: `PaginatedProductView.items: ProductView[]`
- Add item:
  - SDK: `addItemApiShoppingLatestItemsPost({ body: { id, quantity: { grams } }, throwOnError: true })`
  - Request mapping:
    - Product: `id = { type: 'product', productId }`
    - Uncatalogued: `id = { type: 'uncatalogued', rawText }`
    - `grams: number` parsed from form string
  - Response: `204 No Content`
- After submit:
  - `queryClient.invalidateQueries({ queryKey: ['shopping','latest'] })`

## 8. User Interactions

- Open control:
  - Click “Add item” button in Shopping header or visit `/shopping?add=1` → control opens and focuses search input.
- Search:
  - Typing filters results; result count announced via `aria-live`.
- Select product:
  - Arrow navigate, Enter selects; quantity remains focused/validated.
- Create uncatalogued:
  - Enter with no highlight creates uncatalogued with current query; Shift+Enter forces uncatalogued even if a result is highlighted.
- Submit:
  - If valid, POST; show success toast; clear form. Desktop closes; mobile remains open for rapid entry (configurable prop, default keep open with cleared fields).
- Cancel/Close:
  - Esc/backdrop close on desktop; mobile “Cancel” collapses panel; removes `add` from search params.

## 9. Conditions and Validation

- Latest list existence: When no latest list (`ShoppingLatestListPage` has `null`), disable opening and show tooltip/inline note.
- Required inputs:
  - Either product or non-empty uncatalogued text.
  - Grams required for product items; optional for uncatalogued items.
  - When grams provided: numeric > 0 and <= 100000.
- Payload correctness:
  - Trim rawText; validate `productId` UUID format if helpful (optional; backend validates).
  - When grams not provided for uncatalogued items, send `quantity: undefined` or omit from request.
- A11y conditions:
  - Combobox roles/aria attributes; `aria-live='polite'` for result count; label association and instructions.
  - QuantityInput shows "Optional for uncatalogued items" hint when not required.

## 10. Error Handling

- Network/API errors: Use `useApiErrorToast()` to surface errors.
- Validation errors: Inline messages under inputs; prevent submission.
- Race conditions: Disable submit while pending; prevent duplicate submissions.
- Backend domain errors (e.g., missing latest list): Show toast; keep control open; suggest creating latest list.

## 11. Implementation Steps

1. Create feature folders under `frontend/src/features/shopping/add/` with components/hooks/services/shared files.
2. Implement `shopping.add.api.ts` with `addItem(body: AddItemRequest): Promise<void>` using SDK.
3. Implement `useAddItem()` with `useApiMutation` and `useInvalidateQuery(() => ['shopping','latest'])` on success.
4. Implement `useAddItemOpenState()` to read/write `add` search param (TanStack Router `useSearch` + `useNavigate`) and manage focus.
5. Build `ProductComboboxWithCreate` using `Popover` + `Command` primitives and reuse `useProductSearch` + `useDebouncedValue`.
6. Build `QuantityInput` with formatting helpers and inline errors.
7. Build `AddItemForm` with `react-hook-form` + `zodResolver`, wiring Enter/Shift+Enter keyboard flows.
8. Build `AddItemOverlay` (Dialog) and `AddItemInline` (inline panel) that host `AddItemForm` with proper actions and pending states.
9. Build `AddItemControl` to choose between overlay/inline based on `useMobileLayout()`, and expose `{ disabled }` prop.
10. Integrate into `ShoppingLatestListPage` header from plan 1; pass `disabled={!list}`; optionally add an “Add” button in `ShoppingHeader` to open the control.
11. Update `/shopping` route to `validateSearch` `{ add?: boolean }` and preserve/clear it on close.
12. Test flows manually: product add, uncatalogued add, grams validation, desktop modal focus trap, mobile inline behavior, error toasts, and list refresh.

