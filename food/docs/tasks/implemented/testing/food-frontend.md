### Add high-value unit/integration tests
- ✅ COMPLETED: useApiMutation (core/query/useApiMutation.ts)
  - Test maps variables through mutationFn.
  - Test onMutate/onSuccess/onError/onSettled compose base and user handlers correctly and context precedence.
  - Test throws when factory lacks mutationFn.
  - Location: frontend/src/core/query/useApiMutation.test.ts

- ✅ COMPLETED: useApiErrorHandler (shared/errors/useApiErrorHandler.ts)
  - Maps ApiError.fieldErrors to RHF fields: exact key match, last segment match, first segment fallback.
  - Does not set errors for unknown fields.
  - Respects showToast option and delegates to useApiErrorToast for non-form/unknown errors.
  - Location: frontend/src/shared/errors/useApiErrorHandler.test.ts

- ✅ COMPLETED: useApiErrorToast (shared/errors/useApiErrorToast.ts)
  - Translates messageKey with primitive params only; falls back to explicit message; final fallback to internal.error.
  - Location: frontend/src/shared/errors/useApiErrorToast.test.ts

- ✅ COMPLETED: Product form validation schema (features/products/form/utils/productFormValidation.ts)
  - name: trim, min/max length.
  - categoryId: uuid or null/undefined transforms to null.
  - kcal: required, number, integer, comma normalization, negative values rejected, correct error messages.
  - macros: required, number, >= 0, comma normalization, rounded to 1 decimal with .toFixed(1), correct messages.
  - Location: frontend/src/features/products/form/utils/productFormValidation.test.ts

- ✅ COMPLETED: Product form transformers (features/products/form/utils/productFormTransformers.ts)
  - parseFormNumber: handles empty/invalid, commas, numbers.
  - mapFormToCreate/update: correct numeric conversions and name normalization (collapse internal whitespace).
  - mapProductToFormValues: decimal formatting (1dp) and empty strings for nulls.
  - Location: frontend/src/features/products/form/utils/productFormTransformers.test.ts

- ✅ COMPLETED: Nutrition warnings (features/products/shared/utils/nutritionCalculations.ts)
  - kcalDeviation threshold boundary at 0.2 (just below and above).
  - macrosSum boundary at 100.
  - Missing values short-circuit to no warnings.
  - Location: frontend/src/features/products/shared/utils/nutritionCalculations.test.ts

- ✅ COMPLETED: Debounce hooks
  - useDebouncedValue (shared/hooks/useDebouncedValue.ts): various value types, delayed updates, cleanup.
  - useDebouncedSearch (features/product_categories/hooks/useDebouncedSearch.ts): immediate input update, debounced query, clear and submit handling.
  - Location: frontend/src/shared/hooks/useDebouncedValue.test.ts, frontend/src/features/product_categories/hooks/useDebouncedSearch.test.ts

- ✅ COMPLETED: Products list URL/search state
  - useProductsSearchState (features/products/list/hooks/useProductsSearchState.ts): query input, page reset, category/archive filter changes, URL state sync.
  - Location: frontend/src/features/products/list/hooks/useProductsSearchState.test.ts

- ✅ COMPLETED: Products sorting (features/products/list/hooks/useProductsSorting.ts)
  - Map search.sortBy to table column id; handle empty nextState to reset defaults; toggling desc flips sortOrder and resets page.
  - Location: frontend/src/features/products/list/hooks/useProductsSorting.test.ts

- ✅ COMPLETED: Delete-with-restrict flow (shared/hooks/useDeleteWithRestrict.ts)
  - Success path clears deleteTarget and calls onDeleteSuccess.
  - 409 ApiError switches to restrictTarget; archive path calls archive mutation and clears restrictTarget; pending flags reflect active target.
  - Location: frontend/src/shared/hooks/useDeleteWithRestrict.test.ts

### Minor test improvements (PENDING)
- Expand listState.url tests with a couple more edge cases:
  - categoryIds filtering preserves reference when unchanged (identity preservation path).
  - sortOrder defaults when invalid value provided.
- Add i18n-agnostic testing utilities:
  - Small helper to wrap with TranslationProvider and default language to reduce duplication in component tests.

- Ensure all new tests follow project rules:
  - Place tests alongside modules.
  - Use Vitest with RTL where components involved; fake timers for debounce hooks.
  - Avoid brittle snapshot tests; assert behaviors and outputs.

- After implementing tests:
  - Run ./check.sh --detailed (add --no-docker if needed) and fix any failures.
