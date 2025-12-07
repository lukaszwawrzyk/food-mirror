# Product Requirements Document (PRD) - Food Assistant: Products & Categories MVP

## 1. Product Overview

This PRD defines the Products & Categories module only. It delivers a shared catalog of products with nutritional data and an optional taxonomy of categories used for grouping in lists and pickers. The module emphasizes consistent naming, fast search, duplicate prevention, safe lifecycle operations (archive vs. delete), and a dedicated category management view.

Ownership and module boundaries

- Categories do not know about products; products reference categories.
- API ownership resides in the products domain. ProductCategory endpoints are exposed under the products API namespace (for example, DELETE /products/categories/{id}) to enable safe detachment of products during deletion and to present counts for user confirmation.
- Internally, products have access to category rows for joins; category-specific operations may be implemented in a ProductCategoriesService that is orchestrated by the products domain.
- Frontend directories are split: features/products and features/product_categories.

Out of scope for this PRD: authentication, recipes, meal planning, shopping lists, inventory, stores/aisles, home locations, imports/exports, analytics.

## 2. User Problem

Collaborative planning and shopping break down when product data is inconsistent, duplicates creep in, categories are hard to manage, or old items clutter pickers. Users need a simple, fast way to define products with good nutrition data, organize them with optional categories, find and edit them quickly, and safely hide or remove them without breaking downstream references.

## 3. Functional Requirements

### 3.1 Data model and validation

Products

- Fields: id (UUID), name (string), normalized_name (string, derived), category_id (UUID nullable), kcal (int ≥ 0), protein/fat/carbs (Decimal(5,1) each ≥ 0), is_archived (bool, default false).
- Uniqueness: normalized_name is unique across all products.
- Normalization rules: request validators and services trim and collapse whitespace; the repository stores a lower-cased, trimmed normalized_name without applying unaccent.
- Nutrition validation:
  - kcal integer ≥ 0; macros Decimal(5,1) ≥ 0.
Frontend only:
  - Soft warnings (non-blocking) if kcal deviates from the 4/4/9 estimation by a configurable tolerance (default ±20%).
  - Soft warning if protein + fat + carbs > 100 g.

Categories

- Fields: id (UUID), name (string), normalized_name (derived).
- Uniqueness: normalized_name unique (trim/collapse/lower for comparison).
- Optionality: product.category_id is nullable.
- Delete semantics: deleting a category sets product.category_id to NULL (ON DELETE SET NULL).
- Presentation: responses surface `category_id = null` for uncategorized products; clients can render a synthetic “(uncategorized)” group.

### 3.2 Listing, search, sort, filter

Products list

- Volume target: ≈1,000 records in MVP.
- Pagination: offset-based, default page_size 50; client may request page and page_size.
- Sorts: name, kcal, protein, fat, carbs; each asc/desc; default sort name ascending.
- Filters:
  - query: case-insensitive substring search tolerant of multiple spaces.
  - category_id[]: zero or more category IDs; uncategorized items are returned with `category_id = null` and require client-side filtering.
  - include_archived: default false.
- Search enhancements:
  - PostgreSQL `unaccent` and `pg_trgm` extensions back diacritics-insensitive substring search with trigram similarity (threshold fixed at 0.2).
  - Ranking: exact substring matches of the normalized name first, then fuzzy matches sorted by similarity in descending order.

Categories list

- Returns categories with optional product counts (`with_counts` flag, default true).
- Search by substring (case-insensitive, unaccent, trigram-backed).
- Sort order is fixed to name ascending; pagination is available when needed.

Database/extensions and indexes

- Enable extensions: unaccent and pg_trgm are installed during migration.
- Constraints and indexes:
  - `normalized_name` columns are unique on both products and categories to enforce duplicate prevention.
  - No dedicated trigram indexes are currently created; add them later if query performance requires it.

### 3.3 Create and edit flows

Products

- Create: user enters name, optional category, kcal and macros; frontend cleans the name before submit; backend enforces duplicate rules.
- Edit: update any field; duplicate and nutrition rules apply.

Categories

- Create: via categories view or inline modal from product form.
- Edit: rename with uniqueness validation.

Inline category creation

- From the product form, “New category” modal validates uniqueness, saves, closes, and selects the new category without losing form state.

Duplicate handling

- Duplicate names raise a `products.duplicate_name` domain error (HTTP 409) without additional conflict metadata.
- UI surfaces “go to existing” and “rename” actions.

### 3.4 Lifecycle controls

Products

- Archive: set is_archived = true; archived products are excluded from pickers by default; include_archived filter reveals them with clear "archived" status and an Unarchive action.
- Unarchive: set is_archived = false.
- Delete: hard delete allowed only if the product has no foreign references in other modules; enforced by FK RESTRICT; return 409 with guidance to archive instead.

Categories

- Delete: `DELETE /products/categories/{id}` immediately removes the category (204). Clients can call `GET /products/categories/{id}?with_counts=true` beforehand if they need the current attachment count. Products are detached via ON DELETE SET NULL and fall back to the uncategorized state.
- Add/rename/delete directly in the categories view.

### 3.5 API (high level)

Products

- GET /products
  - Query params: page, page_size, sort, order, query, category_id (repeatable), include_archived.
- POST /products
- GET /products/{id}
- PATCH /products/{id}
- DELETE /products/{id} (409 if referenced)
- POST /products/{id}/archive
- POST /products/{id}/unarchive

Categories (owned by products domain)

- GET /products/categories
  - Query params: page, page_size, query, with_counts (bool, default true); results are sorted by name ascending.
- POST /products/categories
- GET /products/categories/{id}
- PATCH /products/categories/{id}
- DELETE /products/categories/{id}
  - Returns HTTP 204 with no body; relies on the database FK (SET NULL) to detach products.

Error shape

- Error payloads follow `{"error": {"messageKey": str, "args": []}}`.
- Domain errors set HTTP status codes (for example `products.duplicate_name` on duplicate creation returns 409) but no conflict payload is included.

### 3.6 Performance and quality

- Target latencies on ≈1k products (LAN/dev conditions):
  - GET /products with filters/sorts: under 400 ms.
  - CRUD operations: under 400 ms.
- Search quality:
  - Query tolerant of case, extra spaces, and diacritics differences via unaccent.
  - Fuzzy matches included and ranked by similarity for common typos.
- Empty states, loading skeletons, non-destructive validation and error handling.

### 3.7 Internationalization and accessibility

- MVP UI is multi-language using the existing translations system; all UI strings for this module are localized.
- Entity data (product/category names) are user-provided and not auto-translated.
- Search remains diacritics-insensitive via unaccent.
- Accessibility: all key interactions (forms, modals, lists) are keyboard-navigable with proper labels and focus management.

### 3.8 Out-of-scope and backlog

- CSV import/export (schema, dry-run, collision report).
- Stores/aisles, home locations, category sorting logic beyond name asc (future).
- Audit metadata (created_by/updated_by).
- Real-time push updates.
- End-to-end tests at this stage (unit/integration tests and manual acceptance will cover scope).
- Backend-provided nutrition warnings or duplicate-conflict metadata.
- Dedicated trigram indexes beyond the unique normalized_name constraints.

## 4. Product Boundaries

In scope

- Products: CRUD, duplicate prevention, nutrition validation, archive/unarchive, delete with RESTRICT.
- Categories: CRUD, uniqueness, inline creation, delete with ON DELETE SET NULL, counts.
- Products list: pagination, sort, filter, unaccent + fuzzy search.
- Dedicated categories management view with counts, search, add, rename, delete.
- API namespace and orchestration under products domain.

Out of scope

- AuthN/AuthZ, recipes, planners, shopping lists, inventory, stores, home locations, analytics, imports/exports, audit trails.

Assumptions

- Hidden products are excluded from pickers by default across the app.
- Other modules reference products by id; referential integrity is enforced by the backend.
- Unaccent and pg_trgm are available in the target Postgres environment.

## 5. User Stories

US-001 Create category (categories view)

- Description: As a user, I can create a category from the categories view to organize products.
- Acceptance Criteria:
  - Given a unique category name (trim/collapse/lower comparison), when I submit, the category appears in the list.
  - Given a duplicate name differing only by case/spacing, the system blocks save with a clear error.

US-002 List categories with counts (categories view)

- Description: As a user, I can see my categories and how many products each contains.
- Acceptance Criteria:
  - The list shows name and product_count.
  - Search by substring is case-insensitive and diacritics-insensitive.
  - Sort by name asc; pagination available when needed.

US-003 Rename category

- Description: As a user, I can rename a category.
- Acceptance Criteria:
  - Uniqueness is enforced (trim/collapse/lower).
  - Existing product assignments remain linked to the category.

US-004 Delete category with confirmation

- Description: As a user, I can delete a category after reviewing the number of attached products.
- Acceptance Criteria:
  - Clients can call `GET /products/categories/{id}?with_counts=true` before issuing the delete to retrieve the latest count.
  - `DELETE /products/categories/{id}` returns 204 and the FK detaches products to the uncategorized state.
  - After deletion, categories list updates and product counts reflect the change.

US-005 Create product

- Description: As a user, I can create a product with optional category and nutrition data.
- Acceptance Criteria:
  - Required fields: name, kcal, protein, fat, carbs.
  - Frontend cleans the name (trim, collapse spaces, lower) prior to submit.
  - On success, the product appears in lists and pickers (unless archived).

US-006 Duplicate product handling

- Description: As a user, I get clear resolution when I attempt to create or rename to a duplicate product.
- Acceptance Criteria:
  - Backend returns HTTP 409 with `products.duplicate_name` in the error payload (no conflict metadata).
  - UI offers “go to existing” and “rename” without losing form state.

US-007 Edit product

- Description: As a user, I can edit any product field.
- Acceptance Criteria:
  - Validations apply (kcal ≥ 0; macros ≥ 0 to 1 decimal).
  - Duplicate rules apply with 409 and guided resolution.

US-008 Archive product

- Description: As a user, I can archive a product to hide it from default pickers.
- Acceptance Criteria:
  - Archived products are excluded from pickers and from the list unless include_archived is enabled.
  - Archived items display a distinct “archived” status and provide Unarchive.

US-009 Unarchive product

- Description: As a user, I can unarchive a product to restore it to default visibility.
- Acceptance Criteria:
  - After unarchive, the product appears in pickers and default lists.

US-010 Delete product without references

- Description: As a user, I can permanently delete a product not referenced by other modules.
- Acceptance Criteria:
  - Operation succeeds and the product disappears from all lists and pickers.

US-011 Delete product with references (blocked)

- Description: As a user, I am prevented from deleting a product referenced elsewhere.
- Acceptance Criteria:
  - Backend returns 409 due to FK RESTRICT.
  - UI explains why and suggests archiving.

US-012 Products list: pagination and sorting

- Description: As a user, I can page and sort products for quick scanning.
- Acceptance Criteria:
  - Pagination is offset-based; default page_size 50.
  - Sort by name, kcal, protein, fat, carbs (asc/desc).
  - Default sort is name asc.

US-013 Products list: filters

- Description: As a user, I can filter products by name query, category, and archived state.
- Acceptance Criteria:
  - query filter supports case-insensitive, space-tolerant, diacritics-insensitive matches.
  - category_id filter supports multiple categories.
  - include_archived defaults to false.

US-014 Fuzzy search tolerance

- Description: As a user, I still find products when I mistype the name slightly.
- Acceptance Criteria:
  - Trigram similarity is used for fuzzy matches with a configurable threshold.
  - Exact substring matches rank above fuzzy matches.

US-015 Inline category creation in product form

- Description: As a user, I can add a category without leaving the product form.
- Acceptance Criteria:
  - “New category” opens a modal; on save with a unique name, the modal closes and selects the new category.
  - Form state is preserved on validation errors and after modal close.

US-016 Nutrition soft warnings

- Description: As a user, I see warnings when nutrition entries look inconsistent but I can still save.
- Acceptance Criteria:
  - Warn when kcal deviates ±20% from 4/4/9 estimate.
  - Warn when protein + fat + carbs > 100 g.
  - Saving remains enabled.

US-017 Show uncategorized group

- Description: As a user, I can identify products without a category.
- Acceptance Criteria:
  - API responses return `category_id = null` so clients can render a synthetic “(uncategorized)” group.
  - No dedicated filter exists; clients filter for null category IDs when needed.

US-018 ProductCategory deletion via products API namespace

- Description: As a developer, I call DELETE /products/categories/{id} to remove a category with safe detachment.
- Acceptance Criteria:
  - Counts can be retrieved via `GET /products/categories/{id}?with_counts=true` before issuing the delete.
  - The delete call returns 204 and the FK detaches products (category_id set to NULL).

US-019 Case/space/diacritics normalization rules

- Description: As a developer, I have deterministic name normalization and uniqueness behavior.
- Acceptance Criteria:
  - Duplicate detection compares trimmed, collapsed, lower-cased names.
  - Search uses unaccent(lower(name)) for tolerant matching.

US-020 Robust error messaging and non-destructive forms

- Description: As a user, errors are clear and do not erase my work.
- Acceptance Criteria:
  - Backend responses provide `error.messageKey` plus optional field errors; clients map these to human-readable messaging.
  - Form inputs remain populated after errors.

US-021 Authentication boundary (integration)

- Description: As a security requirement, protected endpoints require an authenticated user session.
- Acceptance Criteria:
  - Products and categories endpoints are currently accessible without authentication; add protection later if required.
  - This module does not define roles/permissions; authorization is out of scope.

US-022 Categories view: add, rename, delete directly

- Description: As a user, I manage categories from a dedicated page.
- Acceptance Criteria:
  - I can add, rename, and delete categories from this view with the same validations and delete confirmation rules.
  - The view shows product counts and supports search and pagination.

## 6. Success Metrics

Data correctness

- Zero duplicate products by normalized_name during normal operations.
- ProductCategory deletions consistently detach products, which appear under “(uncategorized)”.

Search quality

- Queries are case-, space-, and diacritics-insensitive via unaccent.
- Fuzzy search returns relevant misspelled matches ranked by similarity, with exact substring matches ranked higher.

Usability

- Create a product and assign or create a category inline in 30 seconds or less during acceptance testing.
- Resolve a duplicate product attempt via conflict resolution UI in under 20 seconds.

Performance

- GET /products with filters/sorts responds under 400 ms on ≈1,000 products in LAN/dev conditions.
- CRUD for products and categories responds under 400 ms.

Lifecycle semantics

- Archived products are excluded from pickers and default lists unless include_archived is enabled.
- Attempts to delete referenced products return 409 with archive guidance.
- ProductCategory deletion detaches products via FK SET NULL; clients request counts separately when confirmation is required.

Internationalization and accessibility

- All UI strings for this module are localized using the existing translations system.
- Key flows are keyboard-navigable with correct focus management and labels.

Testing approach

- Unit and integration tests cover validation, duplicate handling, search logic (unaccent/fuzzy), lifecycle operations, and API contracts.
- Manual acceptance covers usability timings and sanity checks for categories and products views.
