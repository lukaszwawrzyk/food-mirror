# Product Requirements Document (PRD) - Food Assistant: Recipes & Meal Planning

## 1. Product Overview

This document outlines the requirements for the Recipes and Meal Planning module. The core objective is to provide users with a robust system for creating reusable recipe templates and using them to build a collaborative weekly meal plan.

The system distinguishes between two key entities:

- `RecipeTemplate`: A master blueprint for a recipe, defining its name, notes, and a flat list of ingredients (product and grams per single portion). These are created and managed by users and serve as the source for meal planning.
- `Recipe`: A meal instance within the plan. It can be a materialized copy of a `RecipeTemplate` or an ad-hoc recipe created directly in the planner. It is fully independent and can be modified without affecting any template. It may have a `source_template_id` for reference if created from a template.

The planning interface will feature a weekly calendar view where users can assign recipes to specific meal slots (breakfast, dinner, supper) for multiple people. The system is designed for collaboration, treating a meal shared by several people as a single logical unit for ingredient editing and deletion, while still allowing for individual portion adjustments. A "split" feature provides further flexibility, enabling a user to create a unique version of a shared meal for full personalization.

## 2. User Problem

Households, particularly those with multiple members, face significant challenges in efficiently planning weekly meals. Key pain points include:

- The tedious process of creating and reusing recipes, often leading to inconsistent data.
- The difficulty of finding recipes based on available ingredients.
- The complexity of coordinating a single plan that accommodates the different portion needs of each person.
- The rigidity of shared plans, where modifying a meal for one person requires cumbersome manual adjustments for everyone else.

This module aims to solve these problems by providing a centralized, flexible, and collaborative tool for recipe management and meal scheduling, streamlining the entire process from recipe creation to a finalized weekly plan.

## 3. Functional Requirements

### 3.1 Data Models and Naming

- `RecipeTemplate`:
  - A master template for a recipe.
  - Contains `id`, `name`, `normalized_name`, optional `notes`, a list of `ingredients`, and a list of `allowed_slot_ids`.
  - `normalized_name` is only for the database optimization and search, it is not part of the domain.
  - `allowed_slot_ids` restricts the template to specific meal slots (e.g., Breakfast only). If empty, it is available for all slots.
  - Each ingredient specifies a `product_id` and `mass` in grams (`Decimal`).
  - Names must be unique after normalization (trimmed, lowercased).

- `Recipe`:
  - An independent recipe instance used within the meal plan.
  - It can be created ad-hoc directly in the planner or as a deep copy of a `RecipeTemplate`.
  - Contains an `id` and an optional `source_template_id` to reference its origin if created from a template.
  - Edits to a `Recipe` do not affect the `RecipeTemplate`.

- `EatingPlanEntry`:
  - Represents a single meal for a single user on a specific date and time.
  - Fields: `id`, `date`, `slot` (e.g., breakfast), `user_id`, `recipe_id`, and `portion`.
  - `portion` is a `Decimal(5, 2)` value, acting as a multiplier for the recipe's base ingredient quantities. No backend range validation is applied.

### 3.2 Recipe Template Management

- CRUD: Full Create, Read, Update, and Delete functionality for `RecipeTemplate` entities.
- Uniqueness: `RecipeTemplate` names are unique, enforced on a normalized version (case-insensitive, whitespace-trimmed).
- Search and Listing:
  - The recipe template list will support infinite scroll for pagination.
  - Search functionality will allow filtering by:
    - `name`: Using PostgreSQL's `unaccent` for diacritics-insensitive matching.
    - `ingredients`: By providing a list of product UUIDs, with the search logic performing an `AND` operation (i.e., finding recipes that contain all specified ingredients).
    - `allowed_slot_id`: To find templates suitable for a specific meal slot.
- Macro Calculation: Macro-nutrient totals (protein, fat, carbs, kcal) will be calculated based on the ingredients. Calculations are performed at full precision on the backend, with rounding handled by the frontend for display purposes.

### 3.3 Meal Planning (Eating Plan)

- View: The primary interface is a weekly calendar view. The start day of the week (Monday vs. Sunday) is configurable on the client-side and persisted in `localStorage`.
- Adding Meals (Group Operation for Users and Days):
  - Users can add a meal by selecting a `RecipeTemplate` or by creating an ad-hoc recipe.
  - The process allows selecting **one or more users** and **one or more dates** (e.g., planning the same dinner for Monday and Tuesday).
  - A single API request creates **one shared `Recipe` object** and one `EatingPlanEntry` for each selected user for each selected date, with all entries pointing to the same shared `Recipe`. This represents a single batch of food eaten over time.
- Editing Meals:
  - Shared Meal: When multiple users and/or days share a single `Recipe`, editing its ingredients affects the meal for all associated `EatingPlanEntry` records, regardless of user or date.
  - Individual Portions: The `portion` size can be adjusted individually for each user in an `EatingPlanEntry` without "splitting" the meal.
- Splitting Meals:
  - The system supports two types of "split" operations for maximum flexibility:
  - **Split by User**: A user-initiated action ("Edit just for...") creates a new, independent `Recipe` for a specific user within a shared meal. Their `EatingPlanEntry` is updated to point to the new `recipe_id`, decoupling it from the group.
  - **Split by Day**: When a meal is planned across multiple days using a shared `Recipe`, a user can choose to "Edit just for today". This action creates a new, independent `Recipe` for all participants on that specific day. The `EatingPlanEntry` records for that day are updated to point to the new `recipe_id`, decoupling that day's meal from the multi-day batch.
- Deleting Meals: The system provides three distinct levels of deletion to give users precise control:
  1.  **Remove My Entry**: A user can remove only their own `EatingPlanEntry` from a shared meal, leaving the meal intact for other participants. This is the most granular, non-destructive option for others.
  2.  **Delete Meal in Slot**: A user can delete an entire meal group (the `Recipe` and all participant `EatingPlanEntry` records) but **only from a specific day and slot**. This action does not affect the same meal planned on other days. This is the default "delete" action on a meal card.
  3.  **Delete All Occurrences of Recipe**: A powerful, destructive action that removes **all** `EatingPlanEntry` records associated with a specific `recipe_id` across the entire plan, regardless of date or slot. This action also deletes the `Recipe` itself. This option is available as a secondary, more explicit choice in the UI.

### 3.5 Planner UX Rework Additions

- Grid Orientation and Progress:
  - The planner grid is presented with rows as days and columns as meal slots (Breakfast, Dinner, Supper).
  - Each slot column shows a lightweight progress indicator (e.g., 5/7 planned days) — UI-only.

- Library-Driven Planning Flows:
  - Unified recipe list with search, quick slot filter, ingredient multi-filter (AND), and additional sorts (see below).
  - Three add paths:
    - Drag & drop from the recipe list to a planner cell.
    - Mini-selector (modal with 7×3 grid multi-select) that can fill multiple cells at once.
    - Auto-placement ("wand"): quickly places into the first free compatible cell within the visible week.

- Linked vs Independent Meals (within a week):
  - By default, when adding a template to the current week that already has a `Recipe` created from the same `RecipeTemplate`, the system reuses the existing `recipe_id` (linked editing across those entries).
  - Users can explicitly request an independent copy which creates a new `recipe_id` (edits do not affect others).

- Drag & Drop semantics in planner:
  - Move group across cells: dropping onto an occupied cell swaps the two groups (no confirmation).
  - Clone while moving: keyboard modifiers allow creating a linked clone (reuse `recipe_id`) or an independent clone (new `recipe_id`).

- Replace behavior from list:
  - Dropping a template onto an occupied cell replaces the existing group in that cell.

- Participants & Portions step:
  - Add flows default to all users and portion 1.0.
  - Holding Shift during add opens an optional participants and portions step to customize per-user assignment and default portion.

- Visual grouping (UI):
  - Cards are minimal (name, avatars, portion × shown only when != 1.0).
  - Color grouping based on `recipe_id` within the same `source_template_id` to indicate linked vs independent groups.

- Template sorting enhancements:
  - The template list supports additional sorts such as last eaten (last time planned) and most frequently eaten. When not available from the backend, the UI may fall back to client-side approximations; when available, server-provided fields are preferred.

### 3.4 API and Dependencies

- API Endpoints: The backend will expose dedicated RESTful endpoints for managing `RecipeTemplate`, `Recipe`, and `EatingPlanEntry` entities, including the specialized group-delete operation.
- User Module Dependency: A new endpoint, `GET /api/users`, must be implemented to provide a list of all users for assignment in the meal planner UI.
- Product Module Dependency: The system will enforce referential integrity. Deleting a `Product` that is used in any `RecipeTemplate` will be blocked by the database (`RESTRICT` constraint), consistent with existing module behavior.

## 4. Product Boundaries

### In Scope for MVP

- Full CRUD functionality for `RecipeTemplate`.
- Advanced search for templates by name (unaccent) and ingredients (`AND` logic).
- A weekly planner view with configurable start-of-week.
- Adding a recipe from a template to the plan for one or multiple users simultaneously.
- Creating a single shared `Recipe` instance for multi-user meals.
- Editing ingredient lists for a shared `Recipe` (affecting all participants).
- Individually adjusting `portion` sizes for each user in a shared meal.
- "Splitting" a shared meal to create a personalized `Recipe` for one user.
- Group-deleting a shared meal for all participants in a single action.
- Calculating and displaying macro-nutrient sums for templates and planned recipes.

### In Scope for UX Rework (incremental additions)

- Drag & drop from the list to planner cells with replace semantics on occupied cells.
- Drag & drop within planner with swap semantics; optional clone (linked/independent) via modifiers.
- Mini-selector modal to bulk fill selected cells (replace semantics).
- Auto-placement to the first free compatible cell within the visible week.
- Default weekly linking: auto re-use of existing `recipe_id` in the same week for the same `RecipeTemplate` when adding; option to force independent copy.
- Optional participants and portions step during add (defaults preserved when skipped).
- Additional template sorts: last eaten, most frequent (backend fields optional, see API).

### Out of Scope for MVP

- Sub-recipes or complex, multi-stage recipe structures.
- Detailed cooking instructions or steps within a recipe.
- Shopping list generation (this module provides the input for that feature, which will be built separately).
- Inventory management or tracking stock levels.
- Timers, notifications, or other real-time cooking assistance features.
- Advanced auto-planning or recipe suggestions.

## 5. User Stories

| ID     | Title                                  | Description                                                                                                                                                                | Acceptance Criteria                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------ | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| US-101 | Create Recipe Template                 | As a user, I want to create a recipe template with a name, notes, and ingredients, so I can reuse it in my meal plan.                                                      | - A unique name (case-insensitive, trimmed) is required. <br>- Users can optionally assign the template to one or more meal slots. <br>- Each ingredient requires a valid product and a gram value > 0. <br>- On save, the template is available in the recipe list.                                                                                                                                                                                  |
| US-102 | Edit Recipe Template                   | As a user, I want to edit an existing recipe template to update its ingredients or other details.                                                                          | - All fields of the template can be modified. <br>- Uniqueness validation on the name still applies. <br>- Saving the template does not affect any existing `Recipe` instances already created from it in the meal plan.                                                                                                                                                                                                                              |
| US-103 | Delete Recipe Template                 | As a user, I want to delete a recipe template that I no longer need.                                                                                                       | - Deletion removes the template from the list. <br>- Deleting the template does not affect any existing `Recipe` instances already created from it.                                                                                                                                                                                                                                                                                                   |
| US-104 | List and Search Recipe Templates       | As a user, I want to view a list of all recipe templates and search for a specific one by name or ingredients.                                                             | - The list loads more templates as I scroll (infinite scroll). <br>- Search by name is case-insensitive and ignores diacritics. <br>- I can filter by providing one or more products, and the results will only show recipes containing all of them.                                                                                                                                                                                                  |
| US-105 | Prevent Deletion of Used Product       | As a user, I should be prevented from deleting a product that is part of a recipe template to maintain data integrity.                                                     | - When I try to delete a product that is an ingredient in at least one `RecipeTemplate`, the action is blocked. <br>- The system displays an error message explaining why the deletion failed.                                                                                                                                                                                                                                                        |
| US-106 | View Weekly Meal Plan                  | As a user, I want to see a weekly calendar view of my meal plan to understand what is scheduled.                                                                           | - The view displays a 7-day calendar. <br>- I can configure the week to start on either Monday or Sunday, and my choice is remembered. <br>- Each day has three slots: Breakfast, Dinner, and Supper.                                                                                                                                                                                                                                                 |
| US-107 | Add a Meal for Multiple Users and Days | As a user planning for my household, I want to add a recipe to the plan for multiple people across multiple days, to reflect cooking a larger batch to be eaten over time. | - When adding a meal, I can select one or more target dates/slots. <br>- I can select one or more users to participate in the meal. <br>- Upon confirmation, an `EatingPlanEntry` is created for each selected user for each selected day/slot. <br>- All created entries point to a single, shared `Recipe` instance in the backend. <br>- In the UI, these related entries are visually grouped or linked to indicate they are from the same batch. |
| US-108 | Adjust Individual Portions             | As a user, I want to adjust the portion size for each person for a shared meal, without affecting others.                                                                  | - I can click on a user's meal entry and change their `portion` value (e.g., from 1.0 to 0.5). <br>- This change only affects the selected user's macro calculations. <br>- The meal remains visually grouped with the others.                                                                                                                                                                                                                        |
| US-109 | Edit a Shared Meal                     | As a user, I want to edit the name, notes, and ingredients of a shared meal, and have the changes apply to everyone eating it.                                             | - When I edit the details (name, notes, ingredients) of a shared `Recipe` instance, the changes are saved. <br>- The updated details are reflected for all users who are part of that shared meal.                                                                                                                                                                                                                                                    |
| US-110 | Split a Meal for a Single User         | As a user, I want to make specific ingredient changes to a meal for just one person without affecting the shared meal for others.                                          | - On a shared meal entry, there is an option like "Edit separately". <br>- Activating this creates a new, independent `Recipe` for that user. <br>- Their meal entry in the UI is no longer visually grouped with the original meal. <br>- I can now edit their meal's ingredients without affecting the others.                                                                                                                                      |
| US-111   | Delete a Meal from a Slot           | As a user, I want to remove a shared meal from the plan for a specific day and slot, without affecting its other occurrences.                                              | - On a shared meal, there is a primary "Delete" option. <br>- Using this option removes the `Recipe` and all associated `EatingPlanEntry` records **for that specific (date, slot) only**. <br>- Occurrences of the same meal on other days remain untouched.                                                                                                                                                                                                                                                                                          |
| US-111b  | Delete All Occurrences of a Recipe  | As a user, I want to remove all occurrences of a shared meal from the entire plan with a single, explicit action.                                                              | - On a shared meal, there is a secondary, more destructive delete option (e.g., "Delete all occurrences"). <br>- Using this option removes the `Recipe` and **all** associated `EatingPlanEntry` records, regardless of date or slot. <br>- This action is protected by a clear confirmation dialog.                                                                                                                                                                                                                                                                                          |
| US-111c  | Remove My Entry from a Meal         | As a user, I want to remove just my entry from a shared meal, without affecting other participants.                                                                        | - On a shared meal, there is an option like "Remove me". <br>- Using this option removes only the current user's `EatingPlanEntry`. <br>- The shared `Recipe` and other users' entries remain unchanged.                                                                                                                                                                                                                                                                                          |
| US-112 | View Macro Calculations                | As a user, I want to see the calculated total macro-nutrients for a recipe, both in the template and scaled by portion in the plan.                                        | - The `RecipeTemplate` view shows macro totals for a single portion. <br>- Each `EatingPlanEntry` in the plan shows macro totals calculated based on the `Recipe`'s ingredients and scaled by the user's specific `portion` value.                                                                                                                                                                                                                    |
| US-113 | Access User List for Planning          | As a user planning a meal, I need to be able to select from a list of all users in the system to assign the meal.                                                          | - When adding a meal, the UI fetches and displays a list of all registered users. <br>- This requires a `GET /api/users` endpoint to be available and functional.                                                                                                                                                                                                                                                                                     |
| US-114 | Secure API Endpoints                   | As a system administrator, I want all endpoints related to recipes and meal planning to be accessible only by authenticated users.                                         | - Any unauthenticated request to the module's endpoints results in a 401 Unauthorized error. <br>- Requests with an invalid or expired token are rejected.                                                                                                                                                                                                                                                                                            |
| US-115 | Split a Multi-Day Meal for One Day     | As a user, when I've planned the same meal for several days, I want to modify it for just one of those days without changing it on the others.                             | - On an entry that is part of a multi-day meal, there is an option like "Edit just for today". <br>- Activating this creates a new, independent `Recipe` for all participants on that specific day. <br>- The meal entry/entries for that day are no longer visually linked to the original multi-day meal. <br>- I can now edit the meal's ingredients for this specific day without affecting the meal on other days.                               |

| US-116 | Plan via Mini-selector                  | As a user, I want to select multiple cells in a 7×3 grid and add a template to all of them at once.                                                                        | - I can multi-select cells in a modal and confirm to add. <br>- Existing cells are replaced. <br>- Defaults: all users, portion 1.0; Shift opens participants and portions step. <br>- Weekly linking rules apply. |
| US-117 | Auto-placement (Wand)                   | As a user, I want the system to place a template into the first free compatible cell in the visible week.                                                                  | - Clicking auto-place inserts into the first free cell respecting `allowed_slot_ids`. <br>- A toast indicates the target cell. <br>- Weekly linking rules apply. |
| US-118 | Swap Meals in Planner                   | As a user, I want to drag a planned group from one cell to another and have them swap positions if the target is occupied.                                                 | - Dragging a group onto an occupied cell swaps both groups (all participants). <br>- No confirmation required. <br>- Planner view updates immediately. |
| US-119 | Replace Cell from List                  | As a user, I want to drag a template from the list onto an occupied cell to replace the existing group there.                                                               | - Dropping from list replaces the cell's group. <br>- Undo is not required; a toast confirms. |
| US-120 | Weekly Auto-linking                     | As a user, when I add the same template again within the current week, I want it to automatically link to the existing shared recipe so edits apply across those days.     | - Adding a template for the same week reuses existing `recipe_id` if present. <br>- I can force an independent copy when desired. |
| US-121 | Clone While Moving                      | As a user, while dragging within the planner, I want to create a linked or independent clone using modifier keys.                                                          | - ALT creates a linked clone (reuses `recipe_id`); CTRL creates an independent clone (new `recipe_id`). <br>- Target cell adopts the clone; source remains unchanged. |
| US-122 | Enhanced Template Sorting               | As a user, I want to sort templates by last eaten or most frequently eaten to speed up planning.                                                                           | - The template list exposes sorts: Last eaten, Most frequent, Recently added, A–Z. <br>- When server fields are available, sorts are accurate; otherwise sorted by available fields. |

## 6. Success Metrics

- Usability:
  - A user can successfully plan a shared meal for 2+ people, including individual portion adjustments, in under 30 seconds during acceptance testing.
  - The "split" meal operation is intuitive and can be completed successfully on the first attempt by new users.

- Data Integrity and Consistency:
  - Modifications to a materialized `Recipe` in the meal plan will never alter the original `RecipeTemplate`.
  - The system correctly blocks the deletion of a `Product` if it is referenced by any `RecipeTemplate`, ensuring no broken data links.
  - Group deletion operations are atomic and consistently remove all related entities (`Recipe` and all `EatingPlanEntry` records).

- Performance:
  - API response times for listing and searching `RecipeTemplate` entities, including filtering by multiple ingredients, must be under 400ms in a standard development environment.
  - CRUD operations for plan entries must feel instantaneous to the user (< 400ms).
