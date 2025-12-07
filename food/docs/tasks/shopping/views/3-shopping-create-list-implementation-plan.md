# View Implementation Plan Shopping — Create Shopping List (Overlay)

## 1. Overview

- Purpose: Provide an overlay to create a new shopping list for a selected date range and decide whether to carry over unpurchased items from the latest list.
- Context: Launched from Planner (prefilled dates) or from the Shopping view when no list exists or when user wants a new one. On submit, initializes the list and returns to the Shopping view.
- UX: Desktop uses Dialog; mobile uses Drawer/Sheet. Preloads unpurchased preview, Enter submits, Esc closes, focus returns to opener.

## 2. View Routing

- Route: `/shopping/new`
- Search params: `from` (YYYY-MM-DD), `to` (YYYY-MM-DD)
- TanStack Router file: `frontend/src/routes/shopping/new.tsx`
  - `validateSearch`: coerce to `{ from?: string; to?: string }` and ensure valid ISO dates when present.
  - `component`: `CreateShoppingListOverlay`
  - On close or success: navigate to `/shopping` (preserve prior search if needed).

## 3. Component Structure

- CreateShoppingListOverlay (route component; decides Dialog vs Sheet)
- CreateShoppingListForm (form body and actions)
- DateRangePicker (start/end; built on `Calendar` with range mode)
- CarryOverSwitch (single source of truth)
- UnpurchasedPreview (compact list; optional enrichment of product names)
- Submit/Cancel actions

## 4. Component Details

### CreateShoppingListOverlay

- Component description: Route-level overlay that wraps the form in Dialog (desktop) or Sheet (mobile). Reads prefill from search params.
- Main elements: `Dialog`/`Sheet` title, `CreateShoppingListForm` as content.
- Handled interactions: Open on mount; Esc/backdrop close → navigate to `/shopping`; return focus to opener using ref.
- Handled validation: Blocks open if user not authenticated (reuse guards); disables submit while pending.
- Types: `CreateShoppingListVM`, `CreateShoppingListFormValues`.
- Props: none (route component).

### CreateShoppingListForm

- Component description: Captures date range and carry-over flag; shows unpurchased preview; submits creation.
- Main elements: `DateRangePicker`, `CarryOverSwitch`, `UnpurchasedPreview`, `Button` submit, `Button` cancel.
- Handled interactions: Change start/end; toggle carry-over; submit via Enter; cancel/close.
- Handled validation:
  - Both dates required; `to` >= `from`; dates valid ISO.
  - If no unpurchased items, carry-over defaults to off.
- Types: `CreateShoppingListFormValues`.
- Props: `{ initialRange?: DateRange; initialCarry?: boolean; unpurchased: UnpurchasedItemVM[]; onSubmit(values): void; onCancel(): void; pending: boolean }`.

### DateRangePicker

- Component description: Range selector over `Calendar` (react-day-picker) with `mode="range"`.
- Main elements: `Calendar` with range, two labels for From/To; optional manual inputs in `Input` fields for YYYY-MM-DD.
- Handled interactions: Click to select range; type to edit; validation on change.
- Handled validation: Dates in ISO; `to` not earlier than `from`.
- Types: `DateRange`.
- Props: `{ value: DateRange | null; onChange(v: DateRange | null): void; disabled?: boolean }`.

### CarryOverSwitch

- Component description: Toggle to include unpurchased items into the new list at creation.
- Main elements: `Switch` with label and helper text showing count.
- Handled interactions: Toggle boolean; disabled when unpurchased length is 0.
- Handled validation: N/A beyond disabled state.
- Types: boolean.
- Props: `{ checked: boolean; onCheckedChange(next: boolean): void; count: number }`.

### UnpurchasedPreview

- Component description: Compact, pageless list of unpurchased items from latest list; shows name (if resolvable) and grams.
- Main elements: list of `ListItemCard` rows with `name | rawText`, `quantity.grams`.
- Handled interactions: None (read-only preview).
- Handled validation: Truncates long names; caps visual list to N items with "+X more".
- Types: `UnpurchasedItemVM`.
- Props: `{ items: UnpurchasedItemVM[]; maxVisible?: number }`.

## 5. Types

- API DTOs (generated):
  - `CreateShoppingListRequest` → `{ dateRange: DateRange; carryOverUnpurchased?: boolean }`
  - `DateRange` → `{ startDate: string; endDate: string }`
  - `UnpurchasedItemsResponse` → `{ items: ShoppingListItemOutput[] }`
  - `ShoppingListItemOutput` → `{ id: ProductShoppingListItem | UncataloguedShoppingListItem; quantity: MassOutput }`
- ViewModels (new):
  - `UnpurchasedItemVM`:
    - `id: { type: 'product'; productId: string } | { type: 'uncatalogued'; rawText: string }`
    - `name: string` (for product: resolved via product lookup; for uncatalogued: `rawText`)
    - `grams: string`
  - `CreateShoppingListFormValues`:
    - `from: string` (YYYY-MM-DD)
    - `to: string` (YYYY-MM-DD)
    - `carryOver: boolean`
  - `CreateShoppingListVM`:
    - `initialRange?: DateRange`
    - `unpurchased: UnpurchasedItemVM[]`

## 6. State Management

- React Query:
  - `useUnpurchasedItemsQuery()`
    - key: `['shopping','latest','unpurchased']`
    - fetcher: `getUnpurchasedItemsApiShoppingLatestItemsUnpurchasedGet`
    - enabled: overlay open
  - `useCreateListMutation()`
    - mutation: `createShoppingListApiShoppingPost`
    - onSuccess: invalidate `['shopping','latest']`; navigate to `/shopping`; toast success
- Local state:
  - Form state with `react-hook-form` + `zodResolver`
  - Derived default for carryOver: `unpurchased.length > 0`
  - Focus refs to return focus to opener

## 7. API Integration

- Get unpurchased items:
  - SDK: `getUnpurchasedItemsApiShoppingLatestItemsUnpurchasedGet({ throwOnError: true })`
  - Response: `UnpurchasedItemsResponse`
  - Enrichment: collect productIds from items with `type='product'` and fetch names via existing helper `fetchProductsByIds(ids)`; map to `UnpurchasedItemVM`
- Create shopping list:
  - SDK: `createShoppingListApiShoppingPost({ body: { dateRange: { startDate: from, endDate: to }, carryOverUnpurchased: carryOver }, throwOnError: true })`
  - Response: `204 No Content`
  - After: `queryClient.invalidateQueries({ queryKey: ['shopping','latest'] })`, navigate to `/shopping`

## 8. User Interactions

- Open overlay: From Planner or Shopping; focus first actionable control (From date if empty; otherwise CarryOver switch).
- Toggle carry-over: Updates boolean; disabled when there are no unpurchased items.
- Adjust dates: Select via calendar or edit inputs; validation messages appear inline.
- Submit (Enter or button): Runs creation; disables controls during pending; closes on success and returns to Shopping view.
- Cancel/Close (Esc, backdrop, or Cancel button): Navigates back to `/shopping`; focus returns to the opener.

## 9. Conditions and Validation

- Date validation:
  - `from` and `to` must be valid ISO `YYYY-MM-DD`
  - `to` must be same or after `from`
- Carry-over applicability:
  - If `unpurchased.length === 0`, force `carryOver=false` and disable switch
- Auth:
  - Route guard ensures only authenticated users access overlay

## 10. Error Handling

- Network/API errors: Use `useApiErrorToast()` to display errors
- Validation errors: Inline under date inputs; prevent submission when invalid
- Domain errors: If no latest list exists for unpurchased fetch, show empty preview and allow creation with `carryOver=false`
- Submission failures: Keep overlay open, re-enable controls, preserve user input

## 11. Implementation Steps

1. Add route `frontend/src/routes/shopping/new.tsx` with `createFileRoute('/shopping/new')`, `validateSearch`, and component `CreateShoppingListOverlay`.
2. Create feature slice `frontend/src/features/shopping/create/` with components: `CreateShoppingListOverlay`, `CreateShoppingListForm`, `DateRangePicker`, `CarryOverSwitch`, `UnpurchasedPreview`.
3. Add services/hooks: `shopping.create.api.ts` (wrap SDK create), `useUnpurchasedItemsQuery`, `useCreateListMutation`.
4. Implement VM mappers: map `UnpurchasedItemsResponse` to `UnpurchasedItemVM` using `fetchProductsByIds` for names.
5. Build form with `react-hook-form` + `zodResolver`; validation for dates and carry-over.
6. Wire Dialog (desktop) and Sheet (mobile) behaviors with focus management and close navigation.
7. Integrate entry points:
   - From Planner: navigate to `/shopping/new?from=YYYY-MM-DD&to=YYYY-MM-DD`
   - From `ShoppingEmptyState` (plan 1): prefer opening overlay instead of direct POST to allow carry-over selection
8. On submit success: invalidate `['shopping','latest']` and navigate to `/shopping`.
9. Test flows: prefilled vs manual dates, empty vs non-empty unpurchased, keyboard (Enter/Esc), error cases, navigation back to `/shopping`.

