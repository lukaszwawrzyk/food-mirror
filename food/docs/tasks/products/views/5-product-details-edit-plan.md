## Product Details/Edit — Implementation Plan

### Scope and route

- Path: `/products/:id`
- Purpose: View and edit a single product in the same form (identical form to New, but prefilled). Provide lifecycle actions: Archive/Unarchive, Delete with RESTRICT handling.
- Backend alignment:
  - Get: `GET /api/products/{product_id}` → `ProductView`
  - Update: `PATCH /api/products/{product_id}` → `ProductView`
  - Delete: `DELETE /api/products/{product_id}` → 204; 409 (RESTRICT) → show guidance to archive
  - Archive/Unarchive: `POST /api/products/{product_id}/archive` / `POST /api/products/{product_id}/unarchive` → `ProductView`

### Files and structure (frontend)

- Route: `frontend/src/routes/products.$productId.tsx` (dynamic segment)
  - `export const Route = createFileRoute('/products/$productId')({ beforeLoad: requireAuth, component: ProductDetailsPage })`
  - Provide `parseParams` if needed; param name `productId`
- Page: `frontend/src/features/products/pages/ProductDetailsPage.tsx`
  - Owns data fetching and mutations
  - Renders header with actions and the shared `ProductForm` in `edit` mode
  - Handles duplicate 409 flow and delete RESTRICT flow
- Shared form (from New): `frontend/src/features/products/components/ProductForm.tsx`
  - Props: `{ mode: 'create' | 'edit'; form; onSubmit; onCancel; initialProduct?: ProductView }`
  - For edit: use `initialProduct` to populate default values without uncontrolled resets
- Dialogs (from global dialogs plan):
  - `DuplicateConflictDialog.tsx`
  - `RestrictDeleteDialog.tsx`

### Data and API layer

- Types (generated): `ProductView`, `UpdateProductRequest`
- API client wrappers (reuse from list/new):
  - `getProduct(id: string): Promise<ProductView>`
  - `updateProduct(id: string, body: UpdateProductRequest): Promise<ProductView>` (if not present yet, add to `products.api.ts`)
  - `archiveProduct(id: string)`, `unarchiveProduct(id: string)`, `deleteProduct(id: string)`
- React Query hooks:
  - `useQuery` for product details: key `['product', productId]`
  - `useMutation` for update/archive/unarchive/delete
  - On success, invalidate:
    - `['product', productId]`
    - `['products']` list keys (to refresh list views and pickers)

### Page component responsibilities — `ProductDetailsPage`

- Fetch product by `productId` param; show skeleton/loading state
- Render header with:
  - Title: product name
  - Subtitle: category and archived status badge (if archived)
  - Overflow/row actions: Archive/Unarchive, Delete
- Render `SectionBanner` for non-blocking nutrition warnings (computed from form values)
- Render `ProductForm` with:
  - `mode="edit"`
  - `initialProduct={product}`
  - `onSubmit` → calls update mutation with normalized values
  - `onCancel` → navigate back to `/products` (preserve previous list state)
- Duplicate 409 handling on update:
  - Open `DuplicateConflictDialog` with `{ conflict_with_product_id, conflict_name }`
  - Actions: Go to existing (navigate to `/products/:id`), Rename (close and focus `name`)
- Delete flow:
  - Open `ConfirmDeleteDialog` → call DELETE
  - If 409 (RESTRICT): open `RestrictDeleteDialog` with CTA to archive; call archive mutation on confirm
- Archive/Unarchive:
  - Buttons reflect pending state; on success, toast and refresh product + list

### Validation and normalization (same as New)

- Zod schema (assembled in page or shared):
  - `name`: string, min/max, trimmed; normalize on submit (trim, collapse spaces, lower-case)
  - `kcal`: integer ≥ 0
  - `protein`, `fat`, `carbs`: number ≥ 0, 1 decimal
- Parsing/normalization:
  - Accept `.` or `,` in inputs; normalize to dot on submit
  - Round to 1 decimal
  - Map to `UpdateProductRequest` shape

### Error handling

- Use `useApiErrorHandler(form)` for mapping server `fieldErrors` and showing toasts
- Duplicate update (409) opens `DuplicateConflictDialog` and sets inline error on `name`
- Keep form values intact on any error; do not reset form

### Navigation & list-state preservation

- On successful save: `toast.success(t('products.details.toastSaved'))`, navigate to `/products` and preserve list search/sort/scroll
  - Strategy: read current `router.state` (if we navigated from list) and pass it back; or simply `navigate({ to: '/products' })` and rely on list’s URL-synced state to restore scroll and filters
- On cancel: navigate to `/products` (no unsaved-changes warning in MVP)

### i18n keys (examples)

- `products.details.title` (fallback to product name)
- `products.details.archive`
- `products.details.unarchive`
- `products.details.delete`
- `products.details.toastSaved`
- `products.form.*` (reuse from New)
- `products.dialogs.restrict.title` / `.restrict.description` / `.restrict.archiveCta`
- `products.conflict.*` (reuse from duplicates plan)

### Accessibility

- Header actions are reachable via keyboard; proper labels and aria attributes
- Dialogs use focus trap; return focus to invoker upon close
- Form controls are labeled; combobox and modal are keyboard-accessible

### Styling & UX

- Use shadcn UI (`Card`, `Form`, `Input`, `Button`, `Badge`, `DropdownMenu`, `Dialog`)
- Archived state: show a `Badge` in header and reduce opacity subtly for non-critical elements
- Loading states: show skeleton for header and form while fetching
- Disable action buttons during pending mutations

### Skeletons and states

- Loading: header skeleton title + few form field skeletons
- Error: inline card with error message and retry button for product fetch
- Empty (not found/404): show message and link back to list

### Component outline

```tsx
// ProductDetailsPage.tsx — high-level outline
export const ProductDetailsPage: React.FC = () => {
  const { productId } = useParams({ from: "/products/$productId" });
  const navigate = useNavigate();
  const { t } = useTranslation();
  const qc = useQueryClient();
  const form = useForm<ProductFormValues>({ resolver: zodResolver(schema) });
  const handleApiError = useApiErrorHandler(form);

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProduct(productId),
  });

  const updateMutation = useMutation({
    mutationFn: (values: ProductFormValues) =>
      updateProduct(productId, mapToUpdate(values)),
    onSuccess: (updated) => {
      toast.success(t("products.details.toastSaved"));
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products"] });
      navigate({ to: "/products" });
    },
    onError: (error) => {
      // if duplicate 409 → open DuplicateConflictDialog
      handleApiError(error);
    },
  });

  // archive, unarchive, delete mutations similarly; delete 409 → RestrictDeleteDialog

  if (productQuery.isLoading) return <DetailsSkeleton />;
  if (!productQuery.data)
    return <NotFoundCard onBack={() => navigate({ to: "/products" })} />;

  return (
    <Page>
      <Header
        title={productQuery.data.name}
        archived={productQuery.data.is_archived}
        onArchive={handleArchive}
        onUnarchive={handleUnarchive}
        onDelete={handleDelete}
        pending={anyPending}
      />
      <SectionBanner warnings={computeWarnings(form.getValues())} />
      <ProductForm
        mode="edit"
        form={form}
        initialProduct={productQuery.data}
        onSubmit={(v) => updateMutation.mutate(v)}
        onCancel={() => navigate({ to: "/products" })}
      />
      <DuplicateConflictDialog /* controlled by duplicate state */ />
      <RestrictDeleteDialog /* controlled by restrict state */ />
    </Page>
  );
};
```

### Testing checklist

- Loads existing product and pre-fills form
- Validation: required fields; decimal parsing; non-negative; rounding to 1dp
- Warnings: kcal ±20% detection; macros sum > 100 g
- Duplicate 409 on update triggers dialog; rename keeps state and focuses name
- Archive/Unarchive actions update header badge and invalidate list
- Delete: confirm path succeeds; 409 RESTRICT opens restrict dialog; archive from dialog succeeds
- Navigation: save shows toast and returns to `/products`; list state preserved
- Accessibility: labels, keyboard nav for dropdown and dialogs; focus return on modal close

### Implementation steps (summary)

1. Add route `routes/products.$productId.tsx` with auth guard → `ProductDetailsPage`
2. Implement `ProductDetailsPage` with details query, update/archive/unarchive/delete mutations, toasts, dialogs wiring
3. Ensure `ProductForm` supports `edit` mode with `initialProduct`
4. Integrate duplicate 409 and restrict delete flows per global dialogs plan
5. Invalidate product and products list queries on relevant mutations
6. Add i18n keys and copy; add loading/error/404 states
7. Manual test against PRD acceptance criteria (US-007 to US-011)

### Notes and patterns borrowed from users

- Follow `react-hook-form` + Zod resolver composition and `useApiErrorHandler` mapping from users Profile
- Use `createFileRoute` and `requireAuth` like existing `/products` and `/me` routes
- Keep dialogs open during async operations and disable buttons with `isProcessing`
