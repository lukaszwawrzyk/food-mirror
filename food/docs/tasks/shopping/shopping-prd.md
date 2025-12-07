o# Product Requirements Document (PRD) - Food Assistant - Shopping Module

## 1. Product Overview

The Shopping List module is a core feature of the Food Assistant MVP. Its primary purpose is to provide a **dynamic, real-time view** of shopping requirements based on the user's current meal plan. The list automatically reflects all changes made to the plan, ensuring it is always up-to-date.

Instead of being a static, generated document, the shopping list is calculated on-the-fly each time it is viewed. The system's persistence layer is focused on storing only the user's explicit modifications—such as manually adjusted quantities, ad-hoc items, and check-off statuses. This approach ensures a live, collaborative experience where updates from one user are immediately available to others upon refresh.

## 2. User Problem

Manually creating a shopping list from a weekly meal plan is a tedious and error-prone process. In a collaborative household, plans can change frequently, making static lists quickly obsolete. This leads to miscommunication, forgotten items, or purchasing incorrect amounts. Users need a reliable, always-current shopping list that serves as a single source of truth, reflecting the latest meal plan while still allowing for manual adjustments and additions.

## 3. Functional Requirements

### 3.1 List Calculation and Lifecycle

- **Dynamic Calculation**: The shopping list is not "generated" as a static entity. It is calculated in real-time every time a user views it, based on the `EatingPlan` entries for the latest date range with planned meals.
- **Live Updates (On Refresh)**: Changes made to the meal plan by any user are immediately reflected on the shopping list for all other users upon a manual browser refresh.
- **Resetting User Changes**: A "Reset" function is available. This action does not regenerate the list (as it's always live) but instead **discards all user-specific modifications** (overridden quantities, manually added ad-hoc items, removals, check-offs) for the current list, returning it to its pure, calculated state. This is preceded by a clear warning.

### 3.2 Data Model

- The system **does not** store a static `ShoppingList` or `ShoppingListItem` entity.
- A new entity, **`ShoppingListUserChange`**, will persist only the user's modifications ("delta") relative to the calculated list.
- An **ad-hoc item** is defined as any item (either a catalogued product or an uncatalogued text entry) that exists as a user modification but was not part of the original, calculated list derived from the meal plan. Its status is determined dynamically during list presentation, not stored as a persistent flag.
- Fields for `ShoppingListUserChange`:
  - `date_range_key`: A unique identifier for the logical list (e.g., '2025-10-27_2025-11-02').
  - `product_id`: A reference to a product. It is `NULL` for uncatalogued items.
  - `raw_text`: A text field for the name of an uncatalogued item.
  - `overridden_quantity_to_buy`: A nullable decimal field storing the quantity manually set by the user. If `NULL`, the calculated quantity from the plan is used. For uncatalogued items, this field can also be `NULL` to indicate no quantity was specified.
  - `is_bought`: A boolean flag to track the check-off status.
  - `is_removed`: A boolean flag indicating the user has explicitly removed this item from the list, even if it's required by the plan.

### 3.3 Display Logic

- When a user views the list, the application performs a three-step process:
  1.  **Calculate Base List**: Aggregates all required products and quantities from the meal plan in memory for the latest period.
  2.  **Fetch User Changes**: Retrieves all `ShoppingListUserChange` records for that same date range.
  3.  **Apply Delta**: Renders the final list by applying the user changes to the base list (e.g., showing `overridden_quantity_to_buy` if present, hiding items where `is_removed` is true, appending ad-hoc items).

### 3.4 Aggregation and Grouping

- **On-the-Fly Aggregation**: The system sums required grams for each product in real-time upon view.
- **Grouping**: Items are grouped by product category. Products without a category and all uncatalogued items appear in a final "Other" group.

### 3.5 User Interactions

- **Check-off / Edit / Add / Remove**: All user interactions create or update records in the `ShoppingListUserChange` table. For example, removing an item sets its `is_removed` flag to `true` for that `product_id` and `date_range_key`.

### 3.6 Carry-over of Unpurchased Items

- When a user views a shopping list for a new date range, the system can check the most recent prior date range.
- It calculates the final state of that prior list (plan + user changes) to find any items not marked as `is_bought`.
- If such items are found, the user is prompted to carry them over.
- If accepted, new `ShoppingListUserChange` records are created for the **current** date range, effectively adding the unpurchased items or summing their quantities with newly required ones.

## 4. Product Boundaries

- **Real-time Collaboration**: While the list's data is calculated in real-time from the database on every load, the MVP **does not** include live-syncing technologies (e.g., WebSockets). A user must manually refresh their browser to see changes made by others.
- **No UI for Historical Lists**: The system's data structure (combining the `EatingPlan` with `ShoppingListUserChange` records) allows for the perfect reconstruction of any past shopping list. However, the MVP will not include an interface for users to browse or view these historical lists.
- **Pantry/Inventory Management**: The system does not track household stock levels.
- **Units and Conversions**: All quantities are handled exclusively in grams.
- **Stores and Aisles**: The concepts of different stores or sorting by aisle layout are not implemented.

## 5. User Stories

| ID          | Title                                      | Description                                                                                                                       | Acceptance Criteria                                                                                                                                                                                                                                                                                                                                      |
| :---------- | :----------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SUS-001** | View the latest shopping list              | As a user, I want to view my latest shopping list to see what I need to buy for my upcoming planned meals.                        | - The system automatically identifies the most recent date range with planned meals and displays the corresponding shopping list.<br>- The list correctly displays all aggregated ingredients from meals within that range.<br>- Any changes I or others make to the meal plan are immediately reflected on the list the next time I load or refresh it. |
| **SUS-002** | Reset user modifications on a list         | As a user, I want to discard all my manual changes to the current list and see the "pure" version based on the meal plan.         | - A "Reset" button is available.<br>- Clicking it shows a confirmation dialog warning that all edits, ad-hoc items, and check-offs for this period will be lost.<br>- Upon confirmation, all `ShoppingListUserChange` records for the current date range are deleted, and the list reverts to its calculated state.                                      |
| **SUS-003** | Carry over unpurchased items to a new list | As a user viewing a new list, I want to be prompted to add items I didn't buy from my last shopping trip so I don't forget them.  | - When I view the latest list, the system checks the most recent previous list for items not marked as "bought".<br>- If such items exist, I am prompted to move them.<br>- If I accept, the items are added to my current list by creating corresponding `ShoppingListUserChange` records.                                                              |
| **SUS-004** | View detailed source of an ingredient      | As a user, I want to see which meals an ingredient is for so I can make informed decisions about my shopping.                     | - I can expand any generated item on the list.<br>- The expanded view shows a real-time breakdown from the meal plan: Recipe Name, Planned Date, and Quantity for each meal.                                                                                                                                                                             |
| **SUS-005** | Mark an item as purchased                  | As a user in the store, I want to check off items on my list.                                                                     | - Checking an item creates/updates a record in `ShoppingListUserChange`, setting `is_bought: true`.<br>- The UI visually distinguishes purchased items (e.g., strikethrough).                                                                                                                                                                            |
| **SUS-006** | Manually edit the quantity of an item      | As a user, I want to change the quantity of an item on the list if I know I already have some at home.                            | - I can directly edit the quantity to buy.<br>- This creates/updates a record, setting the `overridden_quantity_to_buy` field.<br>- The list displays this new quantity instead of the calculated one.                                                                                                                                                   |
| **SUS-007** | Add an ad-hoc item to the list             | As a user, I want to add items not in my meal plan to my shopping list (e.g., paper towels or an extra product).                                        | - An interface exists to add a new item by providing a text description (for uncatalogued items) or selecting a product with a quantity. For catalogued products, quantity is required. For uncatalogued items, quantity is optional.<br>- Adding an item that was not on the calculated list creates a new `ShoppingListUserChange` record. This item is considered "ad-hoc".                                                                                                                                                            |
| **SUS-008** | Remove an item from the list               | As a user, I want to remove an item from my shopping list if I decide I don't need it, even if the plan requires it.              | - I can delete any item from the list.<br>- This creates/updates a record, setting the `is_removed` flag to `true`.<br>- The item will not be displayed on the list for this date range unless the user modifications are reset.                                                                                                                         |
| **SUS-009** | Restore default quantity of an item        | As a user, I want to undo my manual quantity change for an item from my meal plan and revert to the originally calculated amount. | - An option is available to restore the default quantity for a plan-based item whose quantity has been manually overridden.<br>- This action reverts the `overridden_quantity_to_buy` to `NULL`, causing the list to display the calculated quantity.<br>- The option is not available for uncatalogued items.                                  |
| **SUS-010** | Delete the latest shopping list            | As a user, I want to completely delete my latest shopping list, so that it is no longer tracked.                               | - A "Delete" option is available for the current shopping list.<br>- Clicking it shows a confirmation dialog warning that the list and all its modifications will be permanently removed.<br>- Upon confirmation, the latest shopping list is deleted and will not be considered for future "carry-over" checks.                      |
| **SUS-011** | Correct a typo in an uncatalogued item     | As a user, I want to edit the name of an uncatalogued item I added to my list to correct typos or clarify the description.      | - I can edit the text of any uncatalogued item on the list.<br>- The change is saved and reflected immediately upon refresh.<br>- This option is not available for items generated from the meal plan or for catalogued products.                                                                                                            |

## 6. Success Metrics

### Outcome Metrics

- Users report a high degree of confidence that the shopping list is always accurate and up-to-date with their meal plan.
- The "carry over" feature is utilized and users report fewer forgotten items on subsequent shopping trips (measured via qualitative feedback).
- Users can intuitively perform all core actions (edit, add, remove, check-off), indicating a clear and effective UI.

### Operational Metric

- For a typical 7-day meal plan, the time from requesting the list view to having a fully rendered and usable list (including all calculations and delta application) is under 2 seconds.

### Guardrails

- **Accuracy**: The real-time aggregation logic must be 100% accurate, correctly summing all ingredient quantities from the current state of the meal plan.
- **Data Integrity**: The warning for resetting user changes must always be displayed to prevent accidental loss of user intent.
- **Clarity**: The UI must clearly distinguish between a calculated quantity and a user-overridden quantity.
