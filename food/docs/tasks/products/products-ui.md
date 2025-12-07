# UI Architecture for Food Assistant — Products & Categories MVP

## 1. UI Structure Overview

A focused module that lets users create, browse, edit, archive, and safely delete **Products** and manage **Categories** (with counts). The UI is split into two feature areas with shared primitives:

- **Products** (`/products`, `/products/new`, `/products/:id`)
- **Categories** (`products/categories`)
- **Global dialogs**: Duplicate conflict, Delete confirmation

Key characteristics:

- **List-first workflow** with quick search, sort, filters, and infinite loading (desktop table, mobile cards).
- **Single product form** used for create & edit (same validations; soft nutrition warnings).
- **Inline category management** on the dedicated Categories page; pre-flight counts before delete.
- **URL = list state** (camelCase): `page`, `pageSize`, `sortBy`, `sortOrder`, `query`, `categoryIds`, `includeArchived`.
- **Internationalization**: `products`, `product_categories` namespaces; entity names displayed case-preserving.
- **Accessibility**: keyboard navigable lists and dialogs, focus management, visible focus states.
- **Security**: respects 401 boundaries (auth outside scope); no role logic in this module.

## 2. View List

### A. Products List

- **Path**: `/products`
- **Main purpose**: Discover, scan, and act on products quickly; jump to create/edit; manage archive visibility.
- **Key information to display**:
  - Columns (desktop): **Name**, **Category** (empty when uncategorized), **kcal**, **Protein**, **Fat**, **Carbs**, **Actions**
  - Mobile cards: name (primary), category (sublabel), nutrients line (kcal | P/F/C)
  - Archive state is implied by styling (reduced opacity); still clickable
- **Key view components**:
  - **SearchInput** (debounced)
  - **CategoryMultiSelect** (selection only; no creation here)
  - **IncludeArchivedToggle** (adds archived items to the list; default off)
  - **DataTable** (desktop) / **CardsList** (mobile)
  - **ColumnSortHeaders** (name, kcal, protein, fat, carbs)
  - **InfiniteLoader** (IntersectionObserver + "Load more" fallback)
  - **RowOverflowMenu**: Edit, Archive/Unarchive, Delete
  - **EmptyStates**: “No active products” / “No products (with current filters)”
- **UX, accessibility, security considerations**:
  - Keyboard: `/` focuses search; Arrow keys/Tab navigate rows/actions; Enter opens details.
  - Clear loading skeletons while fetching; maintain scroll & loaded pages on return from details.
  - `includeArchived=false` by default; never “only archived” mode.
  - On 5xx/network errors → toast; on 409/validation → inline messages.

---

### B. New Product

- **Path**: `/products/new`
- **Main purpose**: Create a product quickly, including optional category selection or inline category creation (modal).
- **Key information to display**:
  - **Name**, **Category (optional)**, **Nutrients** (kcal, protein, fat, carbs)
  - **Soft warnings**: kcal deviation from 4/4/9 (±20% default), macros sum > 100 g
- **Key view components**:
  - **ProductForm** (shared with Edit)
  - **InlineCreateCategoryModal** (validates uniqueness; on success selects new category)
  - **SectionBanner** for soft nutrition warnings; per-field hints
  - **Primary actions**: Save, Cancel (returns to list)
- **UX, accessibility, security considerations**:
  - Non-destructive validation; form state preserved on errors and after closing category modal.
  - Numeric input accepts `.` or `,` for decimals; normalized on submit.
  - After success: toast “Created” and return to `/products`, briefly highlight the new row.

---

### C. Product Details/Edit

- **Path**: `/products/:id`
- **Main purpose**: View and edit one product in the same form (identical to New).
- **Key information to display**:
  - Current values; same validations and warnings as New
- **Key view components**:
  - **ProductForm** (Edit mode)
  - **Row actions** in header/overflow: Archive/Unarchive, Delete
  - **RestrictDeleteDialog** (when DELETE returns 409 RESTRICT → suggest Archive)
- **UX, accessibility, security considerations**:
  - On save: toast “Saved” and return to list, keep prior list state & scroll.
  - Cancel: return to list (no unsaved-changes warning in MVP).

---

### D. Categories List & CRUD

- **Path**: `products/categories`
- **Main purpose**: Manage categories (create, rename, delete) and see product counts.
- **Key information to display**:
  - Columns: **Name** (inline editable), **Product count**
  - Search (case/space/diacritics-insensitive), Sort by name (asc/desc), Pagination/infinite load
- **Key view components**:
  - **SearchInput** (debounced)
  - **DataTable** with inline **EditableCell** for Name (Enter = save, Esc = cancel, onBlur = save)
  - **AddCategoryRow** (inline create)
  - **DeleteCategoryFlow**:
    - Pre-flight GET with `withCounts=true`
    - If `productCount > 0`: warning dialog explains detachment to “(uncategorized)”
    - Confirm → DELETE; refresh list
- **UX, accessibility, security considerations**:
  - Clear duplicate name errors (trim/collapse/lower semantics).
  - Focus management for inline editing; visible focus states.
  - After delete: list refresh; counts reflect detach (products appear as uncategorized in Products views).

---

### E. Global Dialogs

- **DuplicateConflictDialog** (Products)
  - Trigger: POST/PATCH returns 409 with `{ conflict_with_product_id, conflict_name }`
  - Actions: **Go to existing** (navigates to `/products/:id`), **Rename** (returns to form with state intact)
- **ConfirmDeleteDialog**
  - Products: direct confirm; if 409 RESTRICT → RestrictDeleteDialog with CTA “Archive instead”
  - Categories: shows current `productCount` prior to confirm

## 3. User Journey Map

**Primary flow: Create a product and assign/create a category**

1. User opens **/products** → searches (debounced) to avoid duplicates.
2. Clicks **New** → **/products/new**.
3. Fills **Name**, **Nutrients**, optionally opens **New Category** modal to create a unique category (modal closes and selects it).
4. Soft warnings may appear (section banner + hints); user can still **Save**.
5. On success → return to **/products**, toast “Created”, new row briefly highlighted.

**Duplicate handling**

1. On Save, if backend returns 409 → **DuplicateConflictDialog** shows existing name + actions.
2. User picks **Go to existing** (navigates to details) or **Rename** (dialog closes; form state preserved).

**Archive / Unarchive**

1. In **/products** row menu (or product detail header), select **Archive** → optimistic update (reduced opacity).
2. To reveal archived in list: toggle **Include archived**; **Unarchive** from row menu reverses state.

**Delete category with confirmation**

1. In **/categories**, click **Delete** on a row → fetch with `withCounts=true`.
2. If `count > 0`: dialog explains detachment to “(uncategorized)”; user confirms.
3. After delete, list refreshes; counts update; affected products show empty Category in **/products**.

**Browse & refine list**

- Adjust **categoryIds** (multi select), **sortBy/sortOrder**, **pageSize**; the **URL updates** to mirror state.
- Infinite scrolling loads more; filters reset the cursor and replace loaded pages.

## 4. Layout and Navigation Structure

- **App shell** (module scope):
  - **Top bar**: Location title, Search focus shortcut (`/`), toast region.
  - **Primary nav**: **Products**, **Categories**.
- **Routes**:
  - `/products` (list) → `/products/new` (page) → `/products/:id` (details/edit)
  - `/categories` (list + inline CRUD)
- **State in URL** (camelCase): `page`, `pageSize`, `sortBy`, `sortOrder`, `query`, `categoryIds` (array, persisted in URL), `includeArchived`.
- **Mobile**:
  - Sticky search at top; **Filters Drawer** exposes categories, includeArchived, sort.
  - Row actions consolidated into an overflow menu.
- **Back navigation**:
  - Returning from edit/new to list restores prior scroll and loaded pages.
  - “Go to existing” in conflict dialog preserves filters in history.

## 5. Key Components

- **SearchInput (debounced)**  
  Input with debounce and clear button; `/` to focus; updates `query` in URL.

- **CategoryMultiSelect**  
  Multi-select of existing categories (no inline creation from the filter). Persists `categoryIds` in URL; body-posts `categoryIds` for `/api/products` list requests.

- **IncludeArchivedToggle**  
  Boolean; default `false`; when on, archived rows appear with reduced opacity yet remain clickable.

- **DataTable / CardsList**  
  Desktop table with sortable headers and consistent row height; mobile cards layout with compact nutrient line and overflow actions.

- **InfiniteLoader**  
  IntersectionObserver that fetches subsequent pages; “Load more” fallback. Resets when any filter/sort changes.

- **ColumnSortHeaders**  
  Toggle ascending/descending on `name | kcal | protein | fat | carbs`; persists `sortBy`, `sortOrder` in URL.

- **ProductForm**  
  Fields: Name, Category (select + “New category” modal), Nutrients (kcal int; P/F/C 1 decimal). Section banner for soft warnings (±20% kcal deviation, macros > 100g). Non-blocking validation. Accepts `.`/`,` input; normalizes on submit.

- **InlineCreateCategoryModal**  
  Name input with duplicate prevention (trim/collapse/lower). On success selects new category and returns to ProductForm with state intact.

- **DuplicateConflictDialog**  
  Shows `conflict_name` and navigable link to `conflict_with_product_id`. Actions: **Go to existing**, **Rename** (close dialog).

- **ConfirmDeleteDialog / RestrictDeleteDialog**  
  Products: if 409 RESTRICT, show an explanatory dialog with CTA to **Archive** instead.  
  Categories: shows `productCount` and detachment consequence; confirm to proceed.

- **Toasts & InlineErrors**  
  Success: create/update/archive/unarchive.  
  Inline messages for 409/validation; toasts for network/5xx.

## 6. API Compatibility Matrix

| UI action / view           | Endpoint                                                      | Notes                                                                                              |
| -------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| List products (infinite)   | `GET /api/products`                                           | Query params: `page`, `pageSize`, `sortBy`, `sortOrder`, `query`, `includeArchived`, `categoryIds` |
| Create product             | `POST /api/products`                                          | On 409 duplicate → show conflict dialog                                                            |
| Product details            | `GET /api/products/{product_id}`                              | Used for edit screen                                                                               |
| Update product             | `PATCH /api/products/{product_id}`                            | On 409 duplicate → conflict dialog                                                                 |
| Delete product             | `DELETE /api/products/{product_id}`                           | On 409 RESTRICT → suggest Archive                                                                  |
| Archive product            | `POST /api/products/{product_id}/archive`                     | Optimistic update allowed                                                                          |
| Unarchive product          | `POST /api/products/{product_id}/unarchive`                   | Optimistic update allowed                                                                          |
| List categories            | `GET /api/products/categories`                                | Params: `page`, `pageSize`, `query`, `withCounts`                                                  |
| Create category            | `POST /api/products/categories`                               | Used both from Categories and ProductForm modal                                                    |
| Get category (with counts) | `GET /api/products/categories/{category_id}?with_counts=true` | Pre-flight delete                                                                                  |
| Update category            | `PATCH /api/products/categories/{category_id}`                | Inline rename                                                                                      |
| Delete category            | `DELETE /api/products/categories/{category_id}`               | After confirmation; detaches products                                                              |

## 7. User Story Coverage

- **US-001/002/003/004/022** → Categories list with inline create/rename/delete, counts, search, sort, confirmation.
- **US-005/007/015/016/020** → ProductForm (create/edit), inline category modal, soft warnings, non-destructive validation.
- **US-006** → DuplicateConflictDialog with “Go to existing / Rename”.
- **US-008/009** → Archive/Unarchive actions (row & details), includeArchived toggle on list.
- **US-010/011** → Delete product success vs 409 RESTRICT path (RestrictDeleteDialog).
- **US-012/013/014/017/019** → Products list: pagination (infinite), sort, filters, fuzzy tolerant search, show “(uncategorized)” as empty category field.
- **US-018** → Category deletion flows via products namespace with counts.
- **US-021** → 401 handling (generic boundary; not custom UI beyond error messaging).

## 8. Requirements → UI Elements Mapping

- **Normalized uniqueness (case/space)** → Duplicate prevention in **InlineCreateCategoryModal** & **ProductForm**; conflict dialogs on 409.
- **Fuzzy/unaccent search** → **SearchInput** (debounced) + backend handles tolerance; results ranked server-side.
- **Archive visibility** → **IncludeArchivedToggle**; archived rows styled with reduced opacity.
- **Uncategorized group** → Empty **Category** cell; filter supports `categoryIds` excluding uncategorized by default.
- **Nutrition soft rules** → **SectionBanner** + per-field hints; Save stays enabled.
- **Performance** → **InfiniteLoader**, stable row heights, list cache & prefetch strategy (outside scope of this document’s implementation details).
- **i18n/a11y** → Namespaces; keyboard shortcuts; focus-trap in dialogs.

## 9. Edge Cases & Error States

- **409 Duplicate (create/update product)**: Conflict dialog; preserve form state.
- **409 RESTRICT (delete product)**: RestrictDeleteDialog; propose Archive instead.
- **Category delete with products**: Pre-flight counts; explicit detachment notice; confirm to proceed.
- **Network/5xx**: Non-blocking toast; allow user retry; maintain inputs.
- **Empty states**: Differentiate between “no active products” and “no results” due to filters.
- **Pagination edges**: Graceful end-of-list; avoid duplicate page fetch on rapid filter toggles.
- **Input locale**: Accept `.` and `,` decimals; format to 1 decimal for macros, int for kcal.
- **401 Unauthorized**: Show generic session error; redirect behavior handled globally (outside this module).

## 10. Layout & Navigation Patterns (Recap)

- **Primary nav**: Products | Categories
- **Secondary controls** (per view): search, filters (categoryIds, includeArchived), sort headers
- **Action placement**: Row overflow menus; global “New” prominent in Products; inline “+ New” first row in Categories
- **Mobile**: Filters Drawer; sticky search; actions in overflow; cards instead of table

## 11. Non-Goals / Out of Scope (for this UI)

- AuthN/AuthZ UI, imports/exports, stores/aisles, inventory, analytics, audit metadata, real-time updates, E2E tests.
