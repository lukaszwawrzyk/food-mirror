As a senior frontend developer, your task is to create a detailed implementation plan for a new view in a web application. This plan should be comprehensive and clear enough for another frontend developer to implement the view correctly and efficiently.

First, review the following information:

1. Product Requirements Document (PRD):
   <prd>
   @docs/tasks/shopping/shopping-prd.md
   </prd>

2. View Description:
   <view_description>
   - View name: Shopping — Latest List
   - View path: /shopping
   - Main purpose: Present the latest calculated shopping list with user deltas applied; enable quick "bought" toggles and access to create/add/detail flows.
   - Key information to display:
     - Current date range (start/end) of the latest list
     - Categorized items with sticky headers (category name or "Other")
     - For each item: name, quantity (grams), overridden indicator (if applicable), bought status
     - Collapsed "Purchased" section containing items marked as bought
   - Key view components:
     - Header: date range display; contextual actions (Reset List, Delete List) in kebab menu
     - Add Item control: combobox-with-create entry point
     - CategoryGroup list with sticky headers
     - ItemRow with BoughtToggle (checkbox) and "open detail" affordance
     - PurchasedSection (collapsible)
     - Empty/zero-state for "no latest list" with CTA to create
   - UX, accessibility, and security considerations:
     - Toggle bought inline; items sink to PurchasedSection immediately; section collapsed by default
     - Visual "Edited" badge/style on overridden quantities; no reset control inline
     - Keyboard: Up/Down navigation across items; Enter opens detail; Space toggles bought
     - Screen reader: Announce "overridden" and "bought" states
   </view_description>

3. User Stories:
   <user_stories>
   **SUS-001: View the latest shopping list**
   - As a user, I want to view my latest shopping list to see what I need to buy for my upcoming planned meals.
   - Acceptance Criteria:
     - The system automatically identifies the most recent date range with planned meals and displays the corresponding shopping list.
     - The list correctly displays all aggregated ingredients from meals within that range.
     - Any changes I or others make to the meal plan are immediately reflected on the list the next time I load or refresh it.

   **SUS-002: Reset user modifications on a list**
   - As a user, I want to discard all my manual changes to the current list and see the "pure" version based on the meal plan.
   - Acceptance Criteria:
     - A "Reset" button is available.
     - Clicking it shows a confirmation dialog warning that all edits, ad-hoc items, and check-offs for this period will be lost.
     - Upon confirmation, all `ShoppingListUserChange` records for the current date range are deleted, and the list reverts to its calculated state.

   **SUS-005: Mark an item as purchased**
   - As a user in the store, I want to check off items on my list.
   - Acceptance Criteria:
     - Checking an item creates/updates a record in `ShoppingListUserChange`, setting `is_bought: true`.
     - The UI visually distinguishes purchased items (e.g., strikethrough).

   **SUS-010: Delete the latest shopping list**
   - As a user, I want to completely delete my latest shopping list, so that it is no longer tracked.
   - Acceptance Criteria:
     - A "Delete" option is available for the current shopping list.
     - Clicking it shows a confirmation dialog warning that the list and all its modifications will be permanently removed.
     - Upon confirmation, the latest shopping list is deleted and will not be considered for future "carry-over" checks.
   </user_stories>

4. Endpoint Description:
   <endpoint_description>
   **GET /shopping/latest**
   - Description: Retrieves the complete, calculated shopping list for the most recent period with planned meals. This is the primary endpoint for viewing the list.
   - Input: None
   - Output: `ShoppingListView` (returns `null` when no shopping list exists yet)

   **POST /shopping/latest/items/bought**
   - Description: Updates the "bought" status of an existing item on the latest list.
   - Input: `ChangeItemBoughtStatusRequest`
   - Output: `204 No Content`

   **POST /shopping/latest/reset**
   - Description: Deletes all user modifications for the latest shopping list, reverting it to its pure, calculated state based on the meal plan.
   - Input: None
   - Output: `204 No Content`

   **DELETE /shopping/latest**
   - Description: Permanently deletes the latest shopping list and all its modifications.
   - Input: None
   - Output: `204 No Content`
   </endpoint_description>

5. Endpoint Implementation:
   <endpoint_implementation>
   @backend/src/foodapp/features/shopping/api.py
   @backend/src/foodapp/features/shopping/service.py
   @backend/src/foodapp/features/shopping/view_repository.py
   @backend/src/foodapp/features/shopping/views.py
   </endpoint_implementation>

6. Type Definitions:
   <type_definitions>
   Relevant types from @frontend/src/api/gen/types.gen.ts:

   ```typescript
   export type ShoppingListViewOutput = {
     dateRange: DateRange;
     categories?: Array<ShoppingListCategoryViewOutput>;
   };

   export type DateRange = {
     startDate: string;
     endDate: string;
   };

   export type ShoppingListCategoryViewOutput = {
     category?: ProductCategory | null;
     items?: Array<ShoppingListItemViewOutput>;
   };

   export type ProductCategory = {
     id: string;
     name: string;
   };

   export type ShoppingListItemViewOutput = {
     id: ({
       type: 'product';
     } & ProductShoppingListItem) | ({
       type: 'uncatalogued';
     } & UncataloguedShoppingListItem);
     name: string;
     quantity: MassOutput;
     isBought: boolean;
     isOverridden: boolean;
     sources: Array<ShoppingItemSourceViewOutput>;
   };

   export type ProductShoppingListItem = {
     type?: 'product';
     productId: string;
   };

   export type UncataloguedShoppingListItem = {
     type?: 'uncatalogued';
     rawText: string;
   };

   export type MassOutput = {
     grams: string;
   };

   export type ShoppingItemSourceViewOutput = {
     recipeName: string;
     plannedDate: string;
     quantity: MassOutput;
   };

   export type ChangeItemBoughtStatusRequest = {
     id: ShoppingListItemId;
     is_bought: boolean;
   };
   ```
   </type_definitions>

7. Tech Stack:
   <tech_stack>
   @docs/tech-stack.md

   Key technologies:
   - React 19
   - TypeScript 5
   - TanStack Router 1
   - TanStack Query 5
   - Tailwind CSS 4
   - shadcn/ui components
   - Vite 7 & Bazel
   </tech_stack>

8. Existing coding standards
<coding_standards>
@docs/rules/main.md
@docs/rules/architecture-frontend.md
@docs/rules/frontend.md
@docs/rules/frontend-components.md
@docs/rules/tailwind.md
@frontend/src/ - review how components are used and reused and what are common conventions
</coding_standards>


Before creating the final implementation plan, conduct analysis and planning inside <implementation_breakdown> tags in your thinking block. This section can be quite long, as it's important to be thorough.

In your implementation breakdown, execute the following steps:

1. For each input section (PRD, User Stories, Endpoint Description, Endpoint Implementation, Type Definitions, Tech Stack):

- Summarize key points
- List any requirements or constraints
- Note any potential challenges or important issues

2. Extract and list key requirements from the PRD
3. List all needed main components, along with a brief description of their purpose, needed types, handled events, and validation conditions
4. Create a high-level component tree diagram
5. Identify required DTOs and custom ViewModel types for each view component. Explain these new types in detail, breaking down their fields and associated types.
6. Identify potential state variables and custom hooks, explaining their purpose and how they'll be used
7. List required API calls and corresponding frontend actions
8. Map each user story to specific implementation details, components, or functions
9. List user interactions and their expected outcomes
10. List conditions required by the API and how to verify them at the component level
11. Identify potential error scenarios and suggest how to handle them
12. List potential challenges related to implementing this view and suggest possible solutions

After conducting the analysis, provide an implementation plan in Markdown format with the following sections:

1. Overview: Brief summary of the view and its purpose.
2. View Routing: Specify the path where the view should be accessible.
3. Component Structure: Outline of main components and their hierarchy.
4. Component Details: For each component, describe:

- Component description, its purpose and what it consists of
- Main HTML elements and child components that build the component
- Handled events
- Validation conditions (detailed conditions, according to API)
- Types (DTO and ViewModel) required by the component
- Props that the component accepts from parent (component interface)

5. Types: Detailed description of types required for view implementation, including exact breakdown of any new types or view models by fields and types.
6. State Management: Detailed description of how state is managed in the view, specifying whether a custom hook is required.
7. API Integration: Explanation of how to integrate with the provided endpoint. Precisely indicate request and response types.
8. User Interactions: Detailed description of user interactions and how to handle them.
9. Conditions and Validation: Describe what conditions are verified by the interface, which components they concern, and how they affect the interface state
10. Error Handling: Description of how to handle potential errors or edge cases.
11. Implementation Steps: Step-by-step guide for implementing the view.

Ensure your plan is consistent with the PRD, user stories, and includes the provided tech stack.

The final output should be in English and saved in a file named docs/tasks/shopping/views/1-shopping-latest-list-implementation-plan.md. Do not include any analysis and planning in the final output.

Here's an example of what the output file should look like (content is to be replaced):

```markdown
# View Implementation Plan [View Name]

## 1. Overview

[Brief description of the view and its purpose]

## 2. View Routing

[Path where the view should be accessible]

## 3. Component Structure

[Outline of main components and their hierarchy]

## 4. Component Details

### [Component Name 1]

- Component description [description]
- Main elements: [description]
- Handled interactions: [list]
- Handled validation: [list, detailed]
- Types: [list]
- Props: [list]

### [Component Name 2]

[...]

## 5. Types

[Detailed description of required types]

## 6. State Management

[Description of state management in the view]

## 7. API Integration

[Explanation of integration with provided endpoint, indication of request and response types]

## 8. User Interactions

[Detailed description of user interactions]

## 9. Conditions and Validation

[Detailed description of conditions and their validation]

## 10. Error Handling

[Description of handling potential errors]

## 11. Implementation Steps

1. [Step 1]
2. [Step 2]
3. [...]
```

Begin analysis and planning now. Your final output should consist solely of the implementation plan in English in markdown format, which you will save in the docs/tasks/shopping/views/1-shopping-latest-list-implementation-plan.md file and should not duplicate or repeat any work done in the implementation breakdown.
