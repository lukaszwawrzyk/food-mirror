### View Plan: New Product (/products/new)

This document provides a detailed implementation plan for the New Product view. It follows established frontend patterns used in the users feature (react-hook-form + Zod validation, `useApiErrorHandler`, TanStack Router/Query, shadcn UI, toasts, i18n).

References

- PRD: `docs/tasks/products/products-prd.md`
- Endpoint: `backend/src/foodapp/features/products/api.py` → POST `/api/products`
- Types & hooks: `frontend/src/api/gen/types.gen.ts`, `frontend/src/api/gen/@tanstack/react-query.gen.ts`
- Frontend rules: `docs/rules/frontend.md`
- Error handling: `frontend/src/shared/errors/useApiErrorHandler.ts`

---

#### Route

- Create a dedicated route for the page: `frontend/src/routes/products.new.tsx` exporting a `Route` via `createFileRoute('/products/new')`.
  - Guard with `requireAuth({ location })` in `beforeLoad` (pattern from `routes/products.tsx`).
  - `component: NewProductPage`.
  - After merging routes, regenerate route tree if required by tooling.

#### Page component

- `frontend/src/features/products/pages/NewProductPage.tsx`
  - Responsibilities:
    - Render `ProductForm` configured for create mode
    - Own the `InlineCreateCategoryModal` open/close state
    - Wire up TanStack mutation (`createProductApiProductsPostMutation`) and navigation
    - Show soft nutrition warnings (non-blocking)
  - Behavior:
    - On successful create: `toast.success(t('products.new.toastCreated'))`, navigate to `/products` and pass `{ newId: created.id }` via router state to highlight the new row on the list page
    - On cancel: navigate to `/products`
    - On error: use `useApiErrorHandler(form)` to map field errors and show a toast

Skeleton

```tsx
// NewProductPage.tsx – high-level outline
export const NewProductPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const handleApiError = useApiErrorHandler(form);

  const mutation = useMutation(createProductApiProductsPostMutation(), {
    onSuccess: (product) => {
      toast.success(t("products.new.toastCreated"));
      // Invalidate lists/pickers
      queryClient.invalidateQueries({
        queryKey: listProductsApiProductsGetQueryKey()[0],
      });
      navigate({ to: "/products", state: { newId: product.id } });
    },
    onError: handleApiError,
  });

  const onSubmit = (values: ProductFormValues) => {
    const body = mapFormToCreateRequest(values); // name cleaned, numbers normalized
    mutation.mutate({ body });
  };

  return (
    <Page>
      <Header
        title={t("products.new.title")}
        subtitle={t("products.new.subtitle")}
      />
      <SectionBanner warnings={computeWarnings(form.getValues())} />
      <ProductForm
        mode="create"
        form={form}
        onSubmit={onSubmit}
        onCancel={() => navigate({ to: "/products" })}
      />
      <InlineCreateCategoryModal /* controlled by local state */ />
    </Page>
  );
};
```

#### Form: `ProductForm`

- File: `frontend/src/features/products/components/ProductForm.tsx` (shared for Create/Edit; if a legacy version exists, replace with the new API and UX per PRD)
- Props:
  - `mode: 'create' | 'edit'`
  - `form: UseFormReturn<ProductFormValues>`
  - `onSubmit(values)`
  - `onCancel()`
  - `initialProduct?: ProductView` (for edit mode only)
- Internal structure:
  - Name: `Input`
  - Category: searchable Combobox with async list powered by `listCategoriesApiProductsCategoriesGetOptions`
    - Right-side action "New category" → opens `InlineCreateCategoryModal`
  - Nutrients group: `kcal` (int), `protein`/`fat`/`carbs` (decimal 1dp)
  - Soft hints below fields (kcal formula, macros sum)
  - Actions: Primary "Save", Secondary "Cancel"
  - Form uses `noValidate` attribute and relies on Zod for validation
- Accessibility:
  - Proper `FormLabel`/`aria-*` attributes, keyboard support for combobox and modal

#### InlineCreateCategoryModal

- File: `frontend/src/features/product_categories/components/InlineCreateCategoryModal.tsx`
  - Props: `isOpen`, `onClose()`, `onCreated(category: ProductCategoryView)`
  - Internals:
    - Simple form with `name` and submit
    - Mutation: `createCategoryApiProductsCategoriesPostMutation`
    - On 409 duplicate: inline error via `useApiErrorHandler`
    - On success: close and call `onCreated`, parent selects this category in `ProductForm` without resetting other fields
  - Ensure focus is trapped and returned on close

#### Validation

- Use Zod schema assembled in the page or a shared `schemas.ts`:
  - `name`: string, `min(1)`, `max(120)`, trimmed; we also “clean” before submit: trim, collapse spaces, lower-case (for normalization). Displayed value can remain as typed; only the submitted value is normalized.
  - `kcal`: integer ≥ 0
  - `protein`, `fat`, `carbs`: number ≥ 0 with up to 1 decimal
- Parsing/normalization:
  - Accept `.` or `,` for decimals in the inputs; normalize to dot on submit
  - Round to 1 decimal where needed
  - Map to `CreateProductRequest` shape:
    - `name`: cleaned
    - `categoryId`: UUID or `null`
    - `nutrients`: `{ kcal: number, protein: number|string, fat: number|string, carbs: number|string }` (generator accepts numbers; send numbers)

Schema outline

```ts
const schema = z.object({
  name: z
    .string()
    .min(1)
    .max(120)
    .transform((v) => v.trim()),
  categoryId: z.string().uuid().nullable().optional(),
  kcal: z.coerce.number().int().min(0),
  protein: decimal1().min(0),
  fat: decimal1().min(0),
  carbs: decimal1().min(0),
});

function decimal1() {
  return z
    .string()
    .transform((v) => v.replace(",", "."))
    .pipe(z.coerce.number())
    .refine((n) => Number.isFinite(n) && n >= 0)
    .transform((n) => Math.round(n * 10) / 10);
}
```

#### Soft warnings (non-blocking)

- `SectionBanner` displayed above the form when warnings exist:
  - Kcal deviation from 4/4/9 by ±20% (default; make tolerance configurable via constant)
  - Sum of macros > 100 g
- Implementation:
  - Compute warnings from current form values via `useWatch`
  - Do not disable Save; visually present info-level Alert with links to learn more

Computation

```ts
const estimateKcal = (p: number, f: number, c: number) => 4 * p + 9 * f + 4 * c;
const kcalDeviationPct = (kcal: number, est: number) =>
  est === 0 ? 0 : Math.abs(kcal - est) / est;
const hasKcalWarning =
  kcalDeviationPct(
    values.kcal,
    estimateKcal(values.protein, values.fat, values.carbs)
  ) > 0.2;
const hasMacrosSumWarning = values.protein + values.fat + values.carbs > 100;
```

#### Data layer

- Types: `CreateProductRequest`, `ProductView`
- Create mutation: `createProductApiProductsPostMutation`
  - Request body: `{ name, categoryId, nutrients: { kcal, protein, fat, carbs } }`
  - On success: invalidate `listProductsApiProductsGetQueryKey()` and any pickers relying on product lists
- Categories list for combobox:
  - Query: `listCategoriesApiProductsCategoriesGetOptions({ query: { page: 1, page_size: 50, with_counts: true, query } })`
  - Implement client-side debounced search field feeding `query`

#### Error handling

- Use `useApiErrorHandler(form)` for network/validation errors
- Duplicate product (409): backend sends `{ conflict_with_product_id, conflict_name }`
  - Show a dedicated conflict dialog with two actions:
    - "Go to existing" → navigate to `/products` and optionally pre-fill the list search with `conflict_name`
    - "Rename" → keep the modal/form open, focus the `name` field with suggestion
- All errors keep form state intact

#### Navigation & list highlight

- After creation: navigate to `/products` with router `state: { newId }`
- In `ProductsPage`, read router state and briefly highlight the row (e.g., `bg-accent/20` for 3 seconds). Clear state after highlight.

#### i18n keys (examples)

- `products.new.title`
- `products.new.subtitle`
- `products.form.nameLabel`
- `products.form.categoryLabel`
- `products.form.kcalLabel`
- `products.form.proteinLabel`
- `products.form.fatLabel`
- `products.form.carbsLabel`
- `products.form.newCategory`
- `products.new.toastCreated`
- `products.warnings.kcalDeviation`
- `products.warnings.macrosSum`
- `products.conflict.title`
- `products.conflict.goToExisting`
- `products.conflict.rename`

#### Styling & UX

- Use shadcn components (`Card`, `Form`, `Input`, `Button`, `Alert`, `Dialog`, `Command`/`Popover` for combobox)
- Respect Tailwind semantic tokens (`text-foreground`, `bg-background`)
- Loading states: disable Save while submitting; show spinner in button
- Preserve input values through errors and after closing the inline category modal

#### Testing checklist

- Validation: required fields; decimal parsing; non-negative; rounding to 1dp
- Warnings: kcal ±20% detection; macros sum > 100 g
- Duplicate flow: 409 handled with dialog; both actions work; form state preserved
- Categories: inline create success selects new category; uniqueness error displayed
- Navigation: success toast and redirect; list row highlight appears
- Accessibility: labels, keyboard nav for modal/combobox, focus return on modal close

#### Implementation steps (summary)

1. Add route `routes/products.new.tsx` with auth guard → `NewProductPage`
2. Implement `NewProductPage` with create mutation, toasts, navigation, warnings computation
3. Implement/replace `ProductForm` to new spec (shared with edit)
4. Add `InlineCreateCategoryModal` with create mutation and uniqueness handling
5. Wire categories combobox with debounced search
6. Integrate `useApiErrorHandler`, duplicate 409 resolution UI
7. Invalidate products list queries on success; pass `newId` to list page for highlighting
8. Add i18n keys and copy
9. Manual test against PRD acceptance criteria

Notes

- Numeric inputs accept `.` or `,`, normalized on submit; do not mutate displayed value unexpectedly while typing
- Keep name normalization at submit time; do not force lower-case in the input UI
- Follow users feature patterns for form composition, error handling and toasts
