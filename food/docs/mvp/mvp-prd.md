# Product Requirements Document (PRD) - Food Assistant

## 1. Product Overview

Food Assistant is a minimal viable product (MVP) that helps small households collaboratively plan weekly meals and generate an accurate, editable shopping list. One deployment equals one shared environment where all data is globally visible to all authenticated users in that instance. There are no roles or permissions; the database is unversioned and there is no history.

Key characteristics

- Open registration and sign-in; all data in the instance is shared among users.
- Weekly meal planning view (Monday–Sunday, ISO) with three daily slots: breakfast, lunch, dinner.
- Recipes are defined as templates with ingredients in grams per one portion; when scheduled, each plan entry materializes an independent recipe copy scaled by portion.
- Shopping list is generated for a continuous date range; quantities are summed per product in grams and grouped by category; list can be edited, items checked off, and ad-hoc items added.
- No live updates; other users’ changes appear after manual refresh.
- Security: JWT; logout invalidates the session token; no session timeout. System expected to run behind VPN; no rate limits in MVP.

Primary objective

- Enable users to plan a week of meals and generate an accurate shopping list for the selected date range in 10 minutes or less, once products and recipes are in the system.

## 2. User Problem

Households often spend significant time coordinating meal plans and calculating what to buy. Manual summation of ingredients across multiple recipes, portions, and people is error-prone, leading to mismatches between planned meals and purchased items. Users need a fast, reliable way to plan meals together and produce a single, precise shopping list that reflects the plan.

## 3. Functional Requirements

3.1 Users and authentication

- Registration, login, change password (no password reset).
- User profile: display name, photo/avatar upload.
- Soft-delete account (hard-delete only when no references).
- All authenticated users can create and edit shared data objects (products, categories, recipes, plans, shopping lists).
- JWT-based auth; logout invalidates current token; no session timeout; no rate limits in MVP.

  3.2 Products

- Fields (required): name, category, kcal per 100 g, protein per 100 g, fat per 100 g, carbs per 100 g.
- Name uniqueness: case-insensitive uniqueness after trimming whitespace.
- Validation: numeric fields must be non-negative; gram-based quantities strictly positive where applicable.
- Lifecycle: products referenced by recipes or plan materializations cannot be hard-deleted; they can be archived/hidden. Unused products can be deleted.
- Search and listing: filter by name; optionally include hidden.
- Hidden products remain valid in existing references but are not suggested by default in pickers.

  3.3 Categories

- Flat, user-defined set; category is optional
- Editing allowed; deletion blocked if any products are assigned to that category (user must reassign first).

  3.4 Recipe templates

- Fields: name, list of ingredients (product reference + grams per one portion).
- Ingredient validation: grams > 0; product must exist or be created inline.
- Inline product creation from the recipe editor via modal; upon return, the editor state is preserved.
- Macro calculation: per-template macros computed from product macros per 100 g multiplied by ingredient grams; round per-nutrient to 1 g for display.
- Deleting a recipe template does not impact already materialized recipes/plan entries.

  3.5 Meal planning and materialization

- Weekly planner view (Mon–Sun) with 3 fixed slots per day.
- EatingPlanEntry = date + slot + assigned user + portion (Decimal precision 3,1; valid range e.g., 0.1–9.9) + reference to recipe template.
- Materialization: when saving an entry, a materialized recipe is created for that entry with ingredient grams scaled by the portion hint; later edits to the template do not affect the materialized copy, and vice versa.
- Edits to a plan entry (portion, assigned user, or template) re-materialize as needed.
- Materialized recipe editing: ingredient grams in the materialized copy can be adjusted; macro sums update accordingly; rounding to 1 g for totals and macro outputs.
- No live updates; users must manually refresh to see others’ changes.

  3.6 Shopping list

- Generate for a continuous date range (e.g., Mon–Sun). Backend selects included plan entries by date range.
- Aggregation: sum ingredient grams per product across all included materialized recipes; group by product category.
- Display per item: product name, total grams, category, and hints of source recipes/plan entries.
- Editing: users can modify item quantities, add ad-hoc items (free-text, grams), and remove items.
- Check-off: items can be checked/unchecked; status is shared across users.
- Regeneration: full overwrite of the list for the same date-range set; warn the user before overwrite. There is only a single “latest” list per given date-range set.
- Rounding: totals and macros rounded to 1 g.

  3.7 Data model constraints and rounding

- Portion is Decimal(3,1) and serves as a scaling factor at materialization time.
- Gram-based sums and macro sums are rounded to nearest 1 g for display and list aggregation.
- Product name uniqueness enforced after TRIM and case-folding.

  3.8 Concurrency and consistency

- No real-time sync. Manual refresh triggers re-fetch from server.
- Conflict-handling rules are backend-defined; UI assumes last write wins and displays generic error messages for failed writes.

  3.9 Non-functional requirements

- Usability: generate a weekly plan and list for 2+ people in 10 minutes after initial setup.
- Performance: typical CRUD operations respond in under 400 ms on local network; list generation completes under 2 s for a typical week plan.
- Availability: single-instance deployment; expected to run behind VPN.
- Internationalization: MVP UI in one language; week starts Monday (ISO).
- Accessibility: standard keyboard navigation and form labels.
- Telemetry: none in-app for MVP; manual measurement for success metrics.
- Export/print: none in MVP.

  3.10 Error handling and UX

- Clear validation messages for required fields and numeric ranges.
- Overwrite confirmation dialog for shopping-list regeneration; simple in-memory undo for accidental regeneration is out of scope for MVP.
- Empty states for no products, no recipes, no plan entries, or no items in the selected date range.
- Image upload constraints for user photo: max size 5 MB, formats jpg/png/webp; square crop recommended.

## 4. Product Boundaries

Explicitly out of scope for MVP

- Units other than grams, converters, and package sizes.
- Inventory/stock management, home locations, quantities on hand, thawing workflows.
- Store/aisle metadata, sort-by-store-path, external integrations (e.g., Cookidoo), voice assistants, notifications, timers.
- Subrecipes/steps, cooking plan, done/eaten markers, cooking time tracking, advanced auto-planning.
- Tags, advanced analytics/statistics.
- Live updates, conflict-resolution UI, activity history or versioning.
- Printing/exporting.

## 5. User Stories

US-001 Register an account
Description: As a new user, I want to register with email and password so I can access the shared workspace.
Acceptance Criteria:

- Given a unique email and valid password, when I submit the form, then my account is created and I am signed in.
- Given an existing email (case-insensitive), when I submit, then I see a duplicate-email error.
- Password validation rules are enforced and errors shown inline.

US-002 Log in
Description: As a user, I want to log in so I can access the shared data.
Acceptance Criteria:

- Given valid credentials, when I sign in, then I receive a JWT and access the app.
- Given invalid credentials, I see an error and remain logged out.

US-003 Change password
Description: As a signed-in user, I want to change my password.
Acceptance Criteria:

- Given the correct current password and a valid new password, change succeeds and subsequent logins require the new password.
- Given an incorrect current password, change is rejected with an error.

US-004 Log out and invalidate session
Description: As a user, I want to log out so that my session token becomes invalid.
Acceptance Criteria:

- Upon logout, my JWT is invalidated server-side; subsequent API calls with that token are rejected.

US-005 Edit profile (display name, photo)
Description: As a user, I want to set my display name and photo.
Acceptance Criteria:

- I can upload a square photo (jpg/png/webp, up to 5 MB); cropping guidance is shown.
- Display name updates immediately; other users see it after refresh.

US-006 Soft-delete my account
Description: As a user, I want to de-activate my account without removing referenced data.
Acceptance Criteria:

- Soft-deleting marks the user inactive; existing plan entries still display the user attribution.
- Soft-deleted users cannot log in; they are not assignable in new plan entries.

US-010 Create product
Description: As a user, I want to add a product with required nutritional fields.
Acceptance Criteria:

- Required fields: name, category, kcal/100 g, protein/100 g, fat/100 g, carbs/100 g.
- All numeric fields must be non-negative.
- Save is disabled until required fields are valid.

US-011 Enforce unique product name (case-insensitive, trimmed)
Description: As a user, I should not be able to create two products with effectively the same name.
Acceptance Criteria:

- Leading/trailing spaces are trimmed before validation.
- Case-insensitive uniqueness is enforced; a clear error is shown on conflict.

US-012 Edit product
Description: As a user, I want to edit a product’s fields.
Acceptance Criteria:

- Changes persist and appear in search/results.
- Existing references remain intact.

US-013 Archive/hide product
Description: As a user, I want to hide a product from pickers without breaking existing references.
Acceptance Criteria:

- Hidden products do not appear in default searches or pickers.
- Existing recipes and plan materializations referencing the product remain valid.

US-017 Delete unused product
Description: As a user, I want to delete a product that is not referenced.
Acceptance Criteria:

- If product has no references, deletion succeeds.
- If product is referenced, the system blocks deletion and suggests archiving.

US-018 Toggle visibility filter for hidden products
Description: As a user, I can include hidden products in search.
Acceptance Criteria:

- A filter reveals hidden products in lists; hidden products are labeled.

US-020 Create category
Description: As a user, I want to create a new product category.
Acceptance Criteria:

- ProductCategory name is required and unique within the instance.

US-021 List categories
Description: As a user, I want to view all categories.
Acceptance Criteria:

- List displays category names and product counts.

US-022 Edit category name
Description: As a user, I want to rename a category.
Acceptance Criteria:

- Renaming updates immediately; existing products retain the updated category reference.

US-023 Delete category without products
Description: As a user, I want to delete an unused category.
Acceptance Criteria:

- Deletion succeeds if category has zero products.

US-024 Prevent category deletion if in use
Description: As a user, I should be blocked from deleting a category with assigned products.
Acceptance Criteria:

- Attempting deletion shows an error and suggests reassigning products first.

US-030 Create recipe template
Description: As a user, I want to define a recipe with ingredients in grams per one portion.
Acceptance Criteria:

- Each ingredient row requires a valid product reference and grams > 0.
- Template saves successfully and is available in the planner.

US-031 Create missing product from recipe editor
Description: As a user, if a needed product does not exist, I can create it via modal without losing recipe form state.
Acceptance Criteria:

- Modal allows full product creation; on save, the new product is selected in the ingredient row; all prior form inputs persist.

US-032 Edit recipe template
Description: As a user, I want to edit an existing recipe template.
Acceptance Criteria:

- Edits save; existing plan materializations remain unchanged.

US-033 Show template macro sums
Description: As a user, I want to see per-portion macro sums calculated from ingredient products.
Acceptance Criteria:

- Macros are computed from product per-100 g values scaled by grams and rounded to 1 g for display.

US-034 Validate ingredient rows
Description: As a user, I want clear validation for ingredient rows.
Acceptance Criteria:

- Invalid product or grams ≤ 0 is marked inline; save is disabled until all rows are valid.

US-036 Browse and search recipe templates
Description: As a user, I want to list and search recipe templates by name.
Acceptance Criteria:

- Search by substring matches; results are paginated if needed.

US-037 Delete recipe template
Description: As a user, I want to delete a recipe template that I no longer need.
Acceptance Criteria:

- Deleting the template does not affect existing plan entries or shopping lists that were already materialized.

US-040 View weekly planner
Description: As a user, I want a weekly calendar view with three slots per day.
Acceptance Criteria:

- Week starts Monday; slots are breakfast, lunch, dinner; navigation between weeks is available.

US-041 Add plan entry and materialize
Description: As a user, I want to schedule a recipe template with a portion and assigned user.
Acceptance Criteria:

- Portion accepts Decimal with 0.1 precision (e.g., 1.1).
- Saving creates an EatingPlanEntry and a materialized recipe scaled by portion.

US-042 Edit plan entry
Description: As a user, I want to change the portion, assigned user, or recipe template for an entry.
Acceptance Criteria:

- Adjusting portion re-scales the materialized recipe.
- Changing the template replaces the materialized recipe accordingly.

US-043 Remove plan entry
Description: As a user, I want to delete a plan entry.
Acceptance Criteria:

- The entry and its materialized recipe are removed; related shopping-list data will reflect the deletion on next generation.

US-044 Edit materialized recipe
Description: As a user, I want to fine-tune ingredient grams in the materialized recipe for a plan entry.
Acceptance Criteria:

- Ingredient changes update macro sums and are rounded to 1 g for display.

US-045 Show materialized macro sums
Description: As a user, I want to see macro sums for the materialized recipe.
Acceptance Criteria:

- Displayed macros reflect the current ingredient grams and are rounded to 1 g.

US-047 Manual refresh
Description: As a user, I want to manually refresh data to see others’ changes.
Acceptance Criteria:

- Clicking refresh re-fetches current week plan, products, categories, templates, and the current shopping list if applicable.

US-050 Generate shopping list for date range
Description: As a user, I want to generate a shopping list for a continuous date range.
Acceptance Criteria:

- Selecting a start and end date generates a list; included plan entries are chosen by backend.
- If no plan entries exist in the range, an empty-state message is shown.

US-051 Aggregate grams per product
Description: As a user, I want totals per product across the range.
Acceptance Criteria:

- Quantities per product are summed across all materialized recipes and rounded to 1 g.

US-052 Group items by category
Description: As a user, I want products grouped by category.
Acceptance Criteria:

- Group headers show category names; items appear beneath their category.

US-053 Show source recipe hints
Description: As a user, I want to see which recipes contributed to each item.
Acceptance Criteria:

- Each item shows a compact list of contributing recipes/entries.

US-054 Edit item quantity
Description: As a user, I want to edit the quantity of a shopping-list item.
Acceptance Criteria:

- Value accepts grams > 0; rounded to 1 g; edits persist.

US-055 Add ad-hoc item
Description: As a user, I want to add an ad-hoc free-text item with grams.
Acceptance Criteria:

- Item requires a name and grams > 0; appears in a generic category or “Other”.

US-056 Remove item from list
Description: As a user, I want to delete a shopping-list item.
Acceptance Criteria:

- Removing an item updates the list immediately.

US-057 Check off items
Description: As a user, I want to check and uncheck items during shopping.
Acceptance Criteria:

- Check state persists and is shared; other users see it after refresh.

US-058 Regenerate list with overwrite warning
Description: As a user, I want to regenerate the list for the same date range and be warned that it will overwrite current contents.
Acceptance Criteria:

- A confirmation dialog explains that all edits and ad-hoc items will be lost.
- Upon confirm, the list is fully regenerated.

US-059 Maintain one “latest” list per date-range set
Description: As a user, I want the system to maintain only the latest list for a given date range.
Acceptance Criteria:

- Generating a list for the same date range replaces any previous list for that range.

US-060 Empty-state handling
Description: As a user, I want clear empty-state messages.
Acceptance Criteria:

- No products, no recipes, no plan entries, or no list items show helpful calls to action.

US-070 Handle backend write conflicts gracefully
Description: As a user, I want failed saves due to conflicts to show a clear error with retry guidance.
Acceptance Criteria:

- On 409/412 or similar, the UI shows a generic conflict message and suggests refresh and retry.

US-080 Require authentication for all data APIs
Description: As the system, I must protect all data with JWT authentication.
Acceptance Criteria:

- Unauthenticated API calls return 401.
- Authenticated calls with expired/invalid tokens return 401 and prompt re-login.

US-081 Logout invalidates token immediately
Description: As the system, I must reject any requests using a logged-out token.
Acceptance Criteria:

- Post-logout, any call with the old JWT returns 401.

US-090 Validation error display
Description: As a user, I want clear validation feedback on forms.
Acceptance Criteria:

- Required fields, numeric ranges, and uniqueness errors are shown inline; submit is disabled until resolved.

US-091 Network/server error display
Description: As a user, I want informative error messages when server errors occur.
Acceptance Criteria:

- Non-2xx responses show a toast or banner with retry guidance; app remains stable.

US-095 User photo upload constraints
Description: As a user, I want safe and predictable photo uploads.
Acceptance Criteria:

- Only jpg/png/webp up to 5 MB accepted; invalid files show an error; image preview is shown before save.

## 6. Success Metrics

Outcome metrics

- Users can register, log in, and change password without assistance.
- Users collaboratively add products and recipe templates; edits are visible to others after manual refresh.
- Users can plan a week of meals assigning portions to specific people and then generate and edit a shopping list.
- The shopping list exactly reflects the aggregated grams per product implied by the plan (after 1 g rounding), adjusted by any user edits.
- Macro sums per recipe are correctly calculated from product macros per 100 g and reflect portion scaling (rounded to 1 g).

Operational metric

- After initial data entry (products/recipes), preparing a weekly plan and shopping list for at least two people takes 10 minutes or less, measured via manual acceptance testing.

Guardrails

- No unauthorized access to data (all data APIs require valid JWT).
- No hard deletion of referenced products; archiving preserves integrity.
- Regeneration warning always precedes full overwrite of the shopping list.
