# View Implementation Plan Shopping — Item Detail (Overlay)

## 1. Overview

- Purpose: Provide a focused overlay to view and edit a shopping list item: change grams, toggle bought, reset to calculated amount (plan-based items only), rename uncatalogued items, and remove the item. Also show meal-plan sources that contribute to this item.
- Outcome: Mutations persist via shopping endpoints and the latest list re-renders (invalidate/refetch or optimistic where safe). Overlay uses the list page context and closes back to `/shopping` when done.

## 2. View Routing

- Route: `/shopping` with search param `item=<opaque-id>`
- Opaque ID: URL-safe encoding of discriminated union for `ShoppingListItemId`.
  - product: `product:<uuid>`
  - uncatalogued: `uncat:<base64url(rawText)>`
- Router integration: Extend `frontend/src/routes/shopping.tsx` route created in plan 1:
  - `validateSearch`: `{ add?: boolean; item?: string }`
  - Open overlay when `item` is present; close by clearing `item` and navigating to `/shopping`.
- Deep-linking: Landing on `/shopping?item=...` loads latest list then selects the item; shows not-found UI if the item is absent.

## 3. Component Structure

- ItemDetailOverlay (route-scoped overlay; decides Dialog vs Sheet by `useMobileLayout()`)
- ItemDetailForm (main detail content and actions)
  - ItemHeader (name, type badge; rename input for uncatalogued)
  - AmountEditor (grams input with +/- and “Reset to calculated” when applicable)
  - BoughtToggle (checkbox mirroring list)
  - Tabs: Details | Sources
    - DetailsTab: summary chips (overridden, bought), destructive Remove action
    - SourcesTab: compact list of source rows (recipe, date, grams)
  - Footer actions: Save and Cancel

## 4. Component Details

### ItemDetailOverlay

- Component description: Mounts a Dialog/Sheet overlay on top of the Shopping page when `item` param is set; wires open/close and focus return.
- Main elements: `Dialog`/`Sheet` from shadcn/ui, title, `ItemDetailForm`.
- Handled interactions: Close on Esc/backdrop or Cancel; onSave closes and clears `item` param; position focus back to the previously focused row in the list if available.
- Handled validation: Blocks interactions while any mutation is pending.
- Types: `ItemDetailVM` (view model), `ItemIdVM` (discriminated union).
- Props: `{ id: ItemIdVM }`.

### ItemDetailForm

- Component description: Displays editable fields and actions for the item; manages local form state and dispatches mutations.
- Main elements: `ItemHeader`, `AmountEditor`, `BoughtToggle`, `Tabs`, footer buttons.
- Handled interactions: Submit (Save), Cancel; keyboard Enter submits; Esc cancels (delegated to overlay).
- Handled validation: Zod schema ensures grams numeric > 0 and <= 100000 for amount edits; prevents Save when invalid or unchanged.
- Types: `ItemDetailFormValues`.
- Props: `{ item: ItemDetailVM; onSave(values): Promise<void>; onCancel(): void; pending: boolean }`.

### ItemHeader

- Component description: Displays item identity and allows rename for uncatalogued items.
- Main elements: Title (`item.name`), optional `Input` for uncatalogued rename, type badge (Catalogued / Uncatalogued).
- Handled interactions: Change uncatalogued name; commit name on Save (or immediate commit via Enter in field if we choose).
- Handled validation: Non-empty trimmed name when uncatalogued; disable for catalogued.
- Types: none beyond `ItemDetailFormValues`.
- Props: `{ item: ItemDetailVM; value: string; onChange(v: string): void; disabled?: boolean }`.

### AmountEditor

- Component description: Numeric grams editor with +/- steppers and contextual Reset button. Supports empty state for uncatalogued items without quantity.
- Main elements: `Input` for grams, two small `Button` +/- (step 10 by default), "Reset to calculated" `Button` (only when allowed).
- Handled interactions: OnChange normalize decimals (comma→dot); +/- adjust; Reset sends reset mutation. Can set quantity on items that don't have one.
- Handled validation: grams > 0 and <= 100000 when provided; reset only if `item.isPlanBased && item.isOverridden`.
- Types: none beyond `ItemDetailFormValues`.
- Props: `{ value?: string; onChange(v: string): void; canReset: boolean; onReset(): void; disabled?: boolean; placeholder?: string }`.

### BoughtToggle

- Component description: Checkbox mirroring list toggle; changes `isBought` with immediate feedback.
- Main elements: `Checkbox` with label.
- Handled interactions: Toggle sends mutation; optimistic update of list cache.
- Handled validation: Disabled while pending.
- Types: none beyond `ItemDetailVM`.
- Props: `{ checked: boolean; onChange(next: boolean): void; disabled?: boolean }`.

### DetailsTab

- Component description: Shows state chips (Overridden, Bought), and destructive Remove action.
- Main elements: chips/badges, `ConfirmDialog` for Remove confirmation.
- Handled interactions: Remove opens confirm; on confirm calls remove mutation and closes overlay.
- Handled validation: Disabled when pending.
- Types: none beyond `ItemDetailVM`.
- Props: `{ item: ItemDetailVM; onRemove(): void; pending?: boolean }`.

### SourcesTab

- Component description: Displays list of sources for plan-based items; empty state for uncatalogued/ad-hoc.
- Main elements: `Table`/list of rows: recipe name, planned date, grams.
- Handled interactions: None (read-only).
- Handled validation: N/A.
- Types: `SourceVM`.
- Props: `{ sources: SourceVM[] }`.

## 5. Types

- API DTOs (generated):
  - `ShoppingListItemViewOutput`, `ShoppingItemSourceViewOutput`, `MassOutput`, `MassInput`
  - Mutations: `ChangeItemAmountRequest`, `ResetItemAmountRequest`, `ChangeItemBoughtStatusRequest`, `RemoveItemRequest`, `ChangeUncataloguedItemNameRequest`
- ViewModels (new):
  - `ItemIdVM` (discriminated union): `{ type: 'product'; productId: string } | { type: 'uncatalogued'; rawText: string }`
  - `ItemDetailVM`:
    - `id: ItemIdVM`
    - `name: string`
    - `grams?: string` (optional for uncatalogued items without quantity)
    - `isBought: boolean`
    - `isOverridden: boolean`
    - `isPlanBased: boolean` (derived: `sources.length > 0`)
    - `sources: SourceVM[]`
  - `SourceVM`:
    - `recipeName: string`
    - `plannedDate: string` (ISO)
    - `grams: string`
  - `ItemDetailFormValues`:
    - `name?: string` (only for uncatalogued)
    - `grams?: string` (optional for uncatalogued items)
    - `isBought: boolean`
- ID serialization helpers:
  - `serializeShoppingItemId(id: ItemIdVM): string` → `product:<uuid>` | `uncat:<base64url(rawText)>`
  - `parseShoppingItemId(s: string): ItemIdVM | null`

## 6. State Management

- Source of truth: React Query caches the latest list `['shopping','latest']`.
- Selecting the item:
  - Use `useQuery` for latest list (reuse from plan 1) and derive item by matching ID.
  - If not found, show “Item not found or removed” state with a Close button.
- Mutations (via `useApiMutation`):
  - `useChangeAmount()` → `changeItemAmountApiShoppingLatestItemsAmountPost`
  - `useResetAmount()` → `resetItemAmountApiShoppingLatestItemsAmountResetPost`
  - `useToggleBought()` → `changeItemBoughtStatusApiShoppingLatestItemsBoughtPost` (optimistic update for `isBought`)
  - `useRemoveItem()` → `removeItemApiShoppingLatestItemsRemovePost`
  - `useRenameUncatalogued()` → `changeUncataloguedItemNameApiShoppingLatestItemsUncataloguedNamePatch`
- Cache updates:
  - On success of amount/reset/remove/rename: invalidate `['shopping','latest']`. For remove also close overlay.
  - For bought: optimistic move between active/purchased sections and update this overlay’s local state accordingly.
- Local state:
  - `form` values for name (uncatalogued) and grams; dirty tracking to enable Save.
  - `activeTab: 'details' | 'sources'`.
  - `pending` flags per mutation to disable controls.

## 7. API Integration

- Change amount:
  - SDK: `changeItemAmountApiShoppingLatestItemsAmountPost({ body: { id, quantity: { grams } }, throwOnError: true })`
  - Request types: `ChangeItemAmountRequest`
  - Response: `204`
- Reset amount:
  - SDK: `resetItemAmountApiShoppingLatestItemsAmountResetPost({ body: { id }, throwOnError: true })`
  - Request: `ResetItemAmountRequest`
  - Response: `204`
- Toggle bought:
  - SDK: `changeItemBoughtStatusApiShoppingLatestItemsBoughtPost({ body: { id, isBought }, throwOnError: true })`
  - Request: `ChangeItemBoughtStatusRequest`
  - Response: `204`
- Remove item:
  - SDK: `removeItemApiShoppingLatestItemsRemovePost({ body: { id }, throwOnError: true })`
  - Request: `RemoveItemRequest`
  - Response: `204`
- Rename uncatalogued:
  - SDK: `changeUncataloguedItemNameApiShoppingLatestItemsUncataloguedNamePatch({ body: { oldName, newName }, throwOnError: true })`
  - Request: `ChangeUncataloguedItemNameRequest`
  - Response: `204`

## 8. User Interactions

- Open detail from list row (click/Enter) → sets `item` param → overlay opens and focuses name (uncatalogued) or grams input.
- Edit grams with keyboard or +/- → Save commits change; Cancel discards. Can add quantity to items that don't have one.
- Toggle bought → updates immediately (optimistic); reflects in list and overlay.
- Reset to calculated (when available) → sends reset; updates grams and removes overridden badge.
- Rename uncatalogued → edit name field; Save commits rename.
- Remove item → confirm destructive action; on success closes overlay and item disappears from list.
- Close overlay → clears `item` param; returns focus to originating list row.
- Items without quantity show placeholder "No quantity" in the AmountEditor input field.

## 9. Conditions and Validation

- Item availability:
  - If latest list is `null` or item not present, show not-found state; disable all actions.
- Amount validation:
  - Grams must be numeric > 0, <= 100000 when provided; normalized decimals.
  - Grams can be empty for uncatalogued items.
- Reset visibility:
  - Show only if `isPlanBased && isOverridden && id.type === 'product'`.
- Rename visibility:
  - Show only if `id.type === 'uncatalogued'`.
- Remove action:
  - Always available when item exists; confirmation dialog required.
- Accessibility:
  - Proper labels/aria for inputs, checkbox, tabs; announce state changes for bought/overridden.
  - AmountEditor shows "No quantity" placeholder when grams is empty.

## 10. Error Handling

- Use `useApiErrorToast()` for all mutation errors.
- Optimistic bought toggle: revert cache on error and restore previous state.
- Rename/Amount/Reset/Remove: keep overlay open on error; surface message; re-enable controls.
- If remove fails with not found, close overlay and invalidate list.

## 11. Implementation Steps

1. Extend `/shopping` route to include `item?: string` search param and open overlay accordingly.
2. Add feature slice `frontend/src/features/shopping/item-detail/` with components: `ItemDetailOverlay`, `ItemDetailForm`, `ItemHeader`, `AmountEditor`, `DetailsTab`, `SourcesTab`.
3. Add helpers in `frontend/src/features/shopping/shared/`: `serializeShoppingItemId`, `parseShoppingItemId`, `formatMass` (reuse from plan 1); ensure base64url for uncatalogued.
4. Implement selectors to derive `ItemDetailVM` from `ShoppingListViewOutput` cache; include `isPlanBased` flag from `sources.length > 0`.
5. Implement mutations via `useApiMutation`; set up optimistic update for bought; invalidate `['shopping','latest']` on other mutations.
6. Build overlay UI with shadcn `Dialog`/`Sheet`, `Tabs`, `Input`, `Checkbox`, `Button`, `ConfirmDialog`.
7. Wire Save to aggregate changes (rename if uncatalogued, change amount if grams changed, bought toggle handled immediately) and run mutations in sequence with proper error handling.
8. Ensure focus management: autofocus primary field; restore focus to originating list row on close.
9. Add empty/not-found state and guard rails when item cannot be resolved.
10. Manual QA: deep-link, rename, amount edit, reset, bought toggle, remove; verify list cache updates and cursor focus return.
