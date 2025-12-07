### Gaps and recommended tests

- Products API
  - Validation and error mapping
    - Create product with non-existent `category_id` → 400 `products.categories.invalid_reference`.
    - Create/update with empty/too-long names should yield 422 `validation.failed` with `field_errors` populated per `pydantic` validation.
    - Get/update/delete/unarchive/archive non-existent product → 404 `products.not_found`.
    - Category get/update/delete non-existent → 404 `products.categories.not_found`.
    - Create/update category duplicate name → 409 `products.categories.duplicate_name`.
  - Duplicates and normalization
    - Update product name to an existing normalized name should yield 409 `products.duplicate_name` (duplicate-on-update).
  - Listing behavior
    - `include_archived=true` returns archived records; default excludes them. Verify both modes.
    - Filter by `category_id` returns only matching products.
    - Search ranking: when `query` provided, results should be ordered by exact-like first, then similarity (assert the first few positions).
    - Sorting by each `sort_by` value (NAME/KCAL/PROTEIN/FAT/CARBS) ascending/descending.
    - Pagination: correct `total`, page boundaries, stable tie-breaker by `id`.
  - Delete conflicts
    - `ProductDeleteConflictError` (409) raised on FK violation in repository. If no referencing table exists yet, defer this test or add a minimal referencing relation later.
