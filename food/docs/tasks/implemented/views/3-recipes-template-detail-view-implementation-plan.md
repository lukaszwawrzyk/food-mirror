# View Implementation Plan — Recipe Template Detail

## 1. Overview

The Recipe Template Detail view lets authenticated users create a new recipe template or edit an existing one. It presents a controlled form for template metadata (name, notes, allowed meal slots) and a structured ingredient editor that supports searching products, entering gram amounts, and summarising nutrients per portion. The page reuses the recipes feature design language, integrates with TanStack Query for data fetching/mutations, and mirrors patterns from the products and categories modules for form state, validation, and dialog handling.

## 2. View Routing

- Routes live under `src/routes/recipes/templates/` using TanStack Router.
  - `/recipes/templates/new` → renders `TemplateDetailPage` in "create" mode.
  - `/recipes/templates/$templateId` → renders `TemplateDetailPage` in "edit" mode (param typed as string UUID).
- Both routes remain guarded with `requireAuth({ location })` in `beforeLoad`.
- Each route’s `component` returns the shared page component. The detail route additionally wires `Route.useParams()` to supply `templateId` and uses `useRouterState` to read navigation `state` (e.g., originating list search) similar to `ProductDetailsPage`.
- After saving or deleting, navigation returns to the templates list while preserving originating search params via `router.navigate({ to: '/recipes/templates', search: originSearch })`.

## 3. Component Structure

- `TemplateDetailPage`
  - `Page` layout wrapper (`maxWidth="narrow"`).
  - Conditional `TemplateDetailSkeleton`, `TemplateDetailErrorState`, `TemplateNotFoundState`.
  - `TemplateDetailHeader`
    - Title + subtitle; optional breadcrumbs/back button.
  - `TemplateForm` (react-hook-form provider)
    - `BasicInfoSection`
      - `NameField`
      - `NotesField`
    - `AllowedSlotsSection`
      - `AllowedSlotsMultiSelect`
    - `IngredientEditor`
      - `IngredientList`
        - `IngredientRow` × N
          - `IngredientProductField`
          - `IngredientMassField`
          - `IngredientRowActions`
      - `AddIngredientButton`
      - `IngredientSearchDialog`
    - `NutrientsSummary` (reuse from shared templates components)
    - `FormActionsBar` (sticky footer with Save/Cancel)
  - `TemplateDetailDialogs`
    - `DeleteTemplateDialog`
    - `UnsavedChangesDialog` (optional, triggered by navigation attempts)

## 4. Component Details

### TemplateDetailPage

- **Description**: Entry point for both create and edit flows. Orchestrates data fetching, form initialisation, mutations, and global layout.
- **Main elements**: `Page` wrapper, header, conditional skeleton/error states, `TemplateForm`, deletion dialog.
- **Handled interactions**:
  - Determine mode by checking route (presence of `templateId` vs `/new`).
  - Fetch template details (edit mode) using `useQuery` with key `['recipeTemplate', templateId]`.
  - Prefetch meal slots with `useMealSlotsQuery()` and pass to allowed slots component.
  - Manage mutation hooks (`useTemplateMutations`) for create, update, delete.
  - Handle cancellation (navigate back to templates list using stored origin search).
  - Guard against navigating away with dirty form via router `onBeforeUnload` / prompt pattern reused from products if available.
- **Validation**: Blocks render until query resolves; ensures `templateId` is valid UUID before fetching (use TanStack Router `validateParams`).
- **Types**:
  - `TemplateDetailRouteParams = { templateId: string }` (edit only).
  - `TemplateDetailPageMode = 'create' | 'edit'`.
  - `TemplateDetailPageState` (see Types section).
- **Props**: None (direct route component).

### TemplateDetailHeader

- **Description**: Displays title, optional subtitle, and back navigation.
- **Main elements**: Heading (`h1`), muted description, optional breadcrumb/back button (link to `/recipes/templates` with origin search).
- **Interactions**: `Back` button triggers `handleCancel` provided by page state.
- **Validation**: None beyond accessibility (heading hierarchy, aria-label on button).
- **Types**: `{ mode: TemplateDetailPageMode; templateName?: string; onBack(): void }`.
- **Props**: `mode`, `templateName`, `onBack`.

### TemplateForm

- **Description**: Controlled form using `react-hook-form` and `zodResolver`. Renders sections for metadata, allowed slots, ingredients, summary, and sticky actions.
- **Main elements**: `<Form>` wrapper, `BasicInfoSection`, `AllowedSlotsSection`, `IngredientEditor`, `NutrientsSummary`, `FormActionsBar`.
- **Interactions**:
  - Submit via `onSubmit` (calls create/update mutation).
  - Cancel via `onCancel`.
  - Watch ingredient array to recompute nutrient totals.
  - Auto-focus name field in create mode.
- **Validation**:
  - Schema described in section 9 (name, notes, allowed slots array, ingredient constraints).
  - Disable submit while pending or invalid.
- **Types**:
  - `TemplateFormValues` (see Types section).
  - `TemplateFormProps = { mode: TemplateDetailPageMode; form: UseFormReturn<TemplateFormValues>; onSubmit(values): void; onCancel(): void; isSubmitting?: boolean; nutrients: TemplateNutritionTotals; mealSlots: MealSlotOption[]; }`.
- **Props**: `mode`, `form`, `onSubmit`, `onCancel`, `isSubmitting`, `nutrients`, `mealSlots`, optional `disabled` state from pending mutations.

### BasicInfoSection

- **Description**: Collects template name and notes.
- **Main elements**: Two `FormField`s with `Input` and `Textarea` components, helper descriptions from i18n.
- **Interactions**: Input change updates `react-hook-form` state.
- **Validation**: `name` required, trimmed, max length (e.g., 120). `notes` optional, max 2000 characters.
- **Types**: uses `TemplateFormValues['name' | 'notes']`.
- **Props**: `mode` for autofocus, `form` (passed via context).

### AllowedSlotsSection & AllowedSlotsMultiSelect

- **Description**: Multi-select control listing meal slots (breakfast, dinner, etc.). Reuses Shadcn `Popover` + checkboxes as in categories selectors.
- **Main elements**: Field label, `Button` trigger, `Command` list with checkboxes, selected chips summary.
- **Interactions**: Toggle slot selection, support keyboard navigation, `clear all` action.
- **Validation**: Accepts empty array (means all slots). Ensures selected IDs exist in `mealSlots` list.
- **Types**: `MealSlotOption = { id: string; label: string }` derived from API `MealSlot`.
- **Props**: `{ selectedIds: string[]; options: MealSlotOption[]; onChange(nextIds: string[]): void; isDisabled?: boolean; }`.

### IngredientEditor

- **Description**: Manages dynamic ingredient list using `useFieldArray`. Provides product search, grams input, and accessible keyboard navigation.
- **Main elements**: `<fieldset>` with legend, grid list of rows, Add button, optional helper text.
- **Interactions**:
  - Add ingredient (append new item with empty product/grams).
  - Remove ingredient row.
  - Reorder via drag handle or up/down buttons (opt-in; at minimum provide move up/down buttons with sr-only labels).
  - Launch `IngredientSearchDialog` to pick a product.
  - Auto-fill product label after selection.
  - Inline validation feedback per row.
- **Validation**:
  - Each row requires `productId` selected; show message if missing.
  - `grams` must be numeric > 0, allow decimals up to one decimal.
  - Prevent duplicate product usage? (Optional; warn but allow if API permits).
- **Types**: `TemplateIngredientFormValue` (see Types section), `IngredientEditorProps = { fields: FieldArrayWithId[]; onAdd(): void; onRemove(index): void; onMove(from, to): void; control: Control<TemplateFormValues>; productCache: ProductsCache; }`.
- **Props**: Derived from `useFieldArray` plus caching for product details.

### IngredientRow & Subcomponents

- **Description**: One ingredient line with product selector, grams input, and actions.
- **Main elements**: Grid with `IngredientProductField`, `IngredientMassField`, action buttons.
- **Interactions**:
  - Product field opens dialog, supports typing to search (debounced) using `useProductSearch` hook hitting `/api/products` with pagination.
  - Display selected product name, `isArchived` badge if necessary.
  - Mass field allows numeric input with live validation.
  - Delete/move buttons accessible via keyboard.
- **Validation**: `Product` required; `grams` > 0, max e.g., 10,000.
- **Types**: `IngredientRowProps = { field: FieldArrayWithId<TemplateIngredientFormValue>; index: number; control: Control<TemplateFormValues>; productOptions: ProductOptionMap; onRemove(index): void; onMove(from,to): void; disabled?: boolean; }`.
- **Props**: as above.

### IngredientSearchDialog

- **Description**: Modal or popover for picking a product (reuse patterns from `CategorySelectorField` command list).
- **Main elements**: Search input (debounced), results list (virtualised for pagination), highlight matched text, infinite scroll or "Load more" button.
- **Interactions**:
  - Search field updates query parameter (debounced 300 ms) hitting `list_products` endpoint with `query` and `page`.
  - Selecting item returns `ProductView` to parent.
  - Keyboard accessible (arrow keys, Enter, Escape).
- **Validation**: Ensure product is active (if API returns archived, mark visually but still selectable).
- **Types**: `ProductOption = { id: string; name: string; nutrients: NutrientsOutput; isArchived: boolean; }`.
- **Props**: `{ open: boolean; onOpenChange(open): void; onSelect(option: ProductOption): void; initialQuery?: string; }`.

### NutrientsSummary (reuse)

- **Description**: Display aggregated per-portion macros using existing component.
- **Main elements**: `NutrientsSummary` paragraph with localised string.
- **Interactions**: Updates when computed totals change.
- **Validation**: Accept numbers (0 default). Provide sr-only label describing summary.
- **Types**: `TemplateNutritionTotals` (kcal/protein/fat/carbs numbers).
- **Props**: `className`, `kcal`, `protein`, `fat`, `carbs` (existing API).

### FormActionsBar

- **Description**: Sticky footer actions consistent with products detail forms.
- **Main elements**: Container pinned at bottom of viewport (using `position: sticky` + `backdrop-blur`), `Save` primary button, `Cancel` outline button, optional `Delete` button (edit mode) aligned right.
- **Interactions**: Save triggers form submit; Cancel triggers `onCancel`; Delete triggers dialog open.
- **Validation**: Disable Save when form invalid or mutation pending; disable Delete when delete pending.
- **Types**: `{ mode: TemplateDetailPageMode; onSubmit(): void; onCancel(): void; onDelete?: () => void; isSubmitting: boolean; isDeletePending: boolean; isDirty: boolean; }`.
- **Props**: as above.

### TemplateDetailDialogs / DeleteTemplateDialog

- **Description**: Manage destructive action confirmation and post-delete navigation.
- **Main elements**: `ConfirmDialog` with title, description (localised), confirm and cancel buttons.
- **Interactions**: Confirm triggers `deleteTemplateMutation.mutate`; success closes dialog and navigates back; failure surfaces via toast.
- **Validation**: Block closing while delete pending; require typing confirm? (not necessary; use confirm text).
- **Types**: `{ open: boolean; onOpenChange(open): void; onConfirm(): void; isPending: boolean; templateName?: string; }`.
- **Props**: as above.

## 5. Types

Define in `features/recipes/templates/shared/types.ts` (extend existing exports) and `features/recipes/templates/detail/types.ts` if separation preferred.

- `TemplateDetailVM`:
  - `id: string`
  - `name: string`
  - `notes: string | null`
  - `allowedSlotIds: string[]`
  - `ingredients: TemplateIngredientVM[]`
- `TemplateIngredientVM`:
  - `id: string` (stable key, e.g., `${productId}-${index}` or generated UUID)
  - `productId: string`
  - `productName: string`
  - `productNutrients: NutrientsOutput`
  - `grams: number`
- `TemplateFormValues`:
  - `name: string`
  - `notes: string`
  - `allowedSlotIds: string[]`
  - `ingredients: TemplateIngredientFormValue[]`
- `TemplateIngredientFormValue`:
  - `lineId: string` (client-generated key for useFieldArray)
  - `productId: string | null`
  - `productName: string`
  - `grams: string`
- `TemplateNutritionTotals`:
  - `kcal: number`
  - `protein: number`
  - `fat: number`
  - `carbs: number`
- `TemplateDetailPageState` (React state shape):
  - `deleteDialogOpen: boolean`
  - `unsavedDialogOpen: boolean`
  - `originSearch: TemplatesListSearchState | null`
  - `duplicateConflict?: ApiError | null`
- `MealSlotOption`:
  - `id: string`
  - `label: string`
- `ProductOption`:
  - `id: string`
  - `name: string`
  - `nutrients: NutrientsOutput`
  - `isArchived: boolean`

Add mapping utilities:

- `mapTemplateDetailToFormValues(template: RecipeTemplateDetailView, products: ProductView[]) => TemplateFormValues`
- `mapFormValuesToCreateRequest(values: TemplateFormValues) => CreateRecipeTemplateRequest`
- `mapFormValuesToUpdateRequest(values: TemplateFormValues) => UpdateRecipeTemplateRequest`
- `computeTemplateNutritionTotals(formValues: TemplateFormValues, productMap: Record<string, ProductOption>) => TemplateNutritionTotals`

## 6. State Management

- Use `react-hook-form` with `useForm<TemplateFormValues>({ defaultValues, resolver: zodResolver(schema), mode: 'onChange' })`.
- Manage ingredients with `useFieldArray({ control: form.control, name: 'ingredients', keyName: 'fieldId' })`.
- Watch `ingredients` array via `form.watch('ingredients')` to compute nutrient totals using memoised selector/hook (`useTemplateNutritionTotals(form, productCache)`).
- Keep `productCache` (Map `<productId, ProductOption>`) in component state to avoid refetching selected products.
- Manage dialogs using `React.useState` booleans and pass controls to `TemplateDetailDialogs`.
- For navigation guard, reuse existing `useBeforeUnload` / router `Route.useBeforeLeave` to warn when `form.formState.isDirty`.
- Query state using TanStack Query for detail fetch (`useQuery`), meal slots, and product search (custom hook with `useInfiniteQuery`).
- Mutation state using `useMutation` wrappers aggregated in `useTemplateMutations` to expose `createMutation`, `updateMutation`, `deleteMutation` plus invalidation logic (`queryClient.invalidateQueries({ queryKey: ['templates'] })`).

## 7. API Integration

- **Fetch detail**: `getRecipeTemplateApiRecipeTemplatesTemplateIdGet` (generated) returning `RecipeTemplateDetailView`. Wrap in `getRecipeTemplate(templateId)` service.
- **Create**: `createRecipeTemplateApiRecipeTemplatesPost` returning `RecipeTemplateDetailView`; use for POST.
- **Update**: `updateRecipeTemplateApiRecipeTemplatesTemplateIdPatch` returning updated view.
- **Delete**: `deleteRecipeTemplateApiRecipeTemplatesTemplateIdDelete` returning 204; on success, invalidate templates list and navigate away.
- **Meal slots**: Already via `listMealSlots` service (prefetched, reused from list view).
- **Product search**: Use `list_products` endpoint with query + pagination (existing products API). Implement `searchProducts` service using `listProductsApiProductsGet` with `query`, `page`, `page_size=20`.
- **Product detail**: For pre-filling existing template ingredient names/nutrients, fetch `get_product` for each unique `productId` (parallel `Promise.all`) and seed `productCache` before mapping to form values.
- Handle HTTP errors through `ApiError`, mapping `fieldErrors` to form using `useApiErrorHandler(form)` as in products feature.

## 8. User Interactions

1. **Load page** → skeleton while fetching (edit), blank form (create).
2. **Edit name/notes** → form updates, validation feedback shown inline.
3. **Select allowed slots** → multi-select toggles chips; summary updates.
4. **Add ingredient** → new row appended with focus on product field.
5. **Search product** → type to filter, select item to populate row; product stored in cache and grams field auto-focused.
6. **Enter grams** → numeric validation; totals recompute live.
7. **Reorder/remove ingredient** → updates array, totals recompute.
8. **View nutrients summary** → shows aggregated macros per portion.
9. **Save** → triggers POST/PATCH; on success, toast + navigate back or stay (per PRD? use toasts consistent with products), form resets dirty state.
10. **Cancel** → prompts if dirty; otherwise navigates back with search state.
11. **Delete (edit only)** → opens confirm dialog; on confirm, calls delete API, toast success, navigate to list.
12. **Retry on error** → error state in page (e.g., network) offers retry button.

## 9. Conditions and Validation

- **Name**: Required, trimmed, 2–120 chars. Client trims before submit. Display error if blank or whitespace. Surface backend `409` duplicate via form error (e.g., `t('recipes.templates.form.errors.duplicateName')`).
- **Notes**: Optional, max 2000 chars, preserve blank as empty string but send `null` if trimmed empty.
- **Allowed slots**: Accept empty array for "all slots"; ensure only valid IDs from `MealSlotOption` set. Provide helper text explaining behaviour.
- **Ingredients**:
  - At least one ingredient required (enforce via schema `.min(1)`).
  - Each ingredient requires `productId` selected.
  - `grams` parsed as decimal > 0 and ≤ 10,000 (guard unrealistic values).
  - Normalize grams by replacing commas with dots before parsing.
- **Product selection**: Validate that selected product still exists (if fetch fails, show inline error prompting reselection).
- **API contract**: Convert form values to `CreateRecipeTemplateRequest` / `UpdateRecipeTemplateRequest` with numeric grams (use `parseFloat` and `toFixed(1)` where needed) and `notes` set to `null` when empty.

## 10. Error Handling

- **Fetch errors**: Show `TemplateDetailErrorState` with retry button; handle `404` separately (not found message + back button).
- **Mutation errors**:
  - Duplicate name (`409`): map to `form.setError('name', { message })` via `useApiErrorHandler`.
  - Validation errors (`422`): map field errors to specific ingredient indices (use error path like `ingredients.0.grams`).
  - Product missing (`400`/`404`): show toast + highlight affected ingredient row with message "Product no longer available".
  - Unauthorized (`401`): rely on global auth fetch to redirect to login.
  - Network errors: show destructive toast and keep form dirty; allow retry.
- **Delete errors**: Keep dialog open, show inline error message and disable confirm until user closes.
- **Navigation away with dirty form**: Confirm dialog (custom or use router `beforeLeave`), preventing data loss.

## 11. Implementation Steps

1. **Scaffold detail feature directory**: create `features/recipes/templates/detail/` with `TemplateDetailPage.tsx`, `components/`, `hooks/`, `types.ts`, `index.ts` re-export.
2. **Add API services**: extend `services/templates.api.ts` with `getRecipeTemplate`, `createRecipeTemplate`, `updateRecipeTemplate`, `deleteRecipeTemplate`; add `services/products.api.ts` helper for search/detail if needed.
3. **Define shared types & transformers**: add form/view model types to `shared/types.ts` (or new detail types file) and utilities for mapping API ↔ form values and computing nutrient totals.
4. **Build hooks**:
   - `useTemplateForm({ initialTemplate })` for form schema/resolver/defaults.
   - `useTemplateDetailQuery(templateId)` to fetch detail + associated products (seed product cache).
   - `useTemplateMutations` wrapping create/update/delete with query invalidation and toasts.
   - `useTemplateNutritionTotals(form, productCache)` that memoises macro calculations.
   - `useTemplateProductSearch` using `useInfiniteQuery` for ingredient picker.
5. **Implement components** in `detail/components/`:
   - `TemplateDetailHeader`, `TemplateDetailSkeleton`, `TemplateDetailErrorState`, `TemplateNotFoundState`.
   - `TemplateForm` with subcomponents (`BasicInfoSection`, `AllowedSlotsSection`, `IngredientEditor`, `FormActionsBar`, dialogs).
   - `IngredientEditor` with field array row components and search dialog.
6. **Wire TemplateDetailPage**: combine hooks, manage state, render skeleton/error states, pass props to form, handle navigation.
7. **Update routes**: replace placeholders in `/recipes/templates/new.tsx` and `/recipes/templates/$templateId.tsx` to load `TemplateDetailPage` (imported from feature index). Ensure route params validated.
8. **Integrate translations**: add i18n keys under `recipes.templates.detail.*` for labels, helper text, dialog copy, errors, and toasts (update locale files).
9. **Add to feature index**: export `TemplateDetailPage` from `features/recipes/templates/index.ts`.
10. **Ensure query invalidation**: when mutations succeed, invalidate `['templates']` list queries and optionally refetch detail (update mode) or navigate.
11. **Write tests**: create unit tests for mapping utilities, nutrition calculations, and ingredient validator; add component tests for IngredientEditor interactions (focus on keyboard nav and validation messaging).
12. **Run project checks**: execute `pnpm lint`, `pnpm test`, and `./check.sh --no-docker` to verify formatting, types, and tests.
