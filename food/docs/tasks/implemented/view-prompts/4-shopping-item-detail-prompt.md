As a senior frontend developer, your task is to create a detailed implementation plan for a new view in a web application. This plan should be comprehensive and clear enough for another frontend developer to implement the view correctly and efficiently.

First, review the following information:

1. Product Requirements Document (PRD):
   <prd>
   @docs/tasks/shopping/shopping-prd.md
   </prd>

2. View Description:
   <view_description>
   - View name: Item Detail (Overlay)
   - View path: /shopping?item=<opaque-id>
   - Main purpose: Provide a focused space to edit an item's amount, rename uncatalogued items, reset to calculated amount, or remove item; also show sources.
   - Key information to display:
     - Item identity (name; read-only for catalogued, editable for uncatalogued)
     - Current quantity and whether it's overridden
     - Bought status (mirrors list toggle)
     - Sources (Recipe Name, Planned Date, Quantity) in a secondary tab/accordion
   - Key view components:
     - Overlay container (Drawer/Dialog)
     - ItemHeader with contextual type (catalogued/uncatalogued)
     - AmountEditor (numeric input with +/-)
     - BoughtToggle (same underlying model as list)
     - ResetToCalculated button (visible only when overridden and item is plan-based)
     - RenameUncatalogued input (only for uncatalogued)
     - RemoveItem action (destructive; confirmation)
     - Tab/Accordion: Details | Sources
     - Save and Cancel buttons (Enter commits Save; Esc cancels)
   - UX, accessibility, and security considerations:
     - Disable/omit Reset for uncatalogued items
     - Confirm remove with explicit destructive dialog; no undo
     - Keyboard and screen reader labels reflect state changes
       </view_description>

3. User Stories:
   <user_stories>
   **SUS-004: View detailed source of an ingredient**
   - As a user, I want to see which meals an ingredient is for so I can make informed decisions about my shopping.
   - Acceptance Criteria:
     - I can expand any generated item on the list.
     - The expanded view shows a real-time breakdown from the meal plan: Recipe Name, Planned Date, and Quantity for each meal.

   **SUS-005: Mark an item as purchased**
   - As a user in the store, I want to check off items on my list.
   - Acceptance Criteria:
     - Checking an item creates/updates a record in `ShoppingListUserChange`, setting `is_bought: true`.
     - The UI visually distinguishes purchased items (e.g., strikethrough).

   **SUS-006: Manually edit the quantity of an item**
   - As a user, I want to change the quantity of an item on the list if I know I already have some at home.
   - Acceptance Criteria:
     - I can directly edit the quantity to buy.
     - This creates/updates a record, setting the `overridden_quantity_to_buy` field.
     - The list displays this new quantity instead of the calculated one.

   **SUS-008: Remove an item from the list**
   - As a user, I want to remove an item from my shopping list if I decide I don't need it, even if the plan requires it.
   - Acceptance Criteria:
     - I can delete any item from the list.
     - This creates/updates a record, setting the `is_removed` flag to `true`.
     - The item will not be displayed on the list for this date range unless the user modifications are reset.

   **SUS-009: Restore default quantity of an item**
   - As a user, I want to undo my manual quantity change for an item from my meal plan and revert to the originally calculated amount.
   - Acceptance Criteria:
     - An option is available to restore the default quantity for a plan-based item whose quantity has been manually overridden.
     - This action reverts the `overridden_quantity_to_buy` to `NULL`, causing the list to display the calculated quantity.
     - The option is not available for uncatalogued items.

   **SUS-011: Correct a typo in an uncatalogued item**
   - As a user, I want to edit the name of an uncatalogued item I added to my list to correct typos or clarify the description.
   - Acceptance Criteria:
     - I can edit the text of any uncatalogued item on the list.
     - The change is saved and reflected immediately upon refresh.
     - This option is not available for items generated from the meal plan or for catalogued products.
       </user_stories>

4. Endpoint Description:
   <endpoint_description>
   **POST /shopping/latest/items/amount**
   - Description: Updates the quantity of an existing item on the latest list.
   - Input: `ChangeItemAmountRequest`
   - Output: `204 No Content`

   **POST /shopping/latest/items/amount/reset**
   - Description: Reverts a manually overridden quantity for a plan-based item back to its original, calculated amount.
   - Input: `ResetItemAmountRequest`
   - Output: `204 No Content`

   **POST /shopping/latest/items/bought**
   - Description: Updates the "bought" status of an existing item on the latest list.
   - Input: `ChangeItemBoughtStatusRequest`
   - Output: `204 No Content`

   **POST /shopping/latest/items/remove**
   - Description: Marks an item as "removed" from the latest shopping list. The item will be hidden from view unless the list is reset.
   - Input: `RemoveItemRequest`
   - Output: `204 No Content`

   **PATCH /shopping/latest/items/uncatalogued-name**
   - Description: Updates the name (raw text) of an uncatalogued item on the latest shopping list. This is primarily used for correcting typos.
   - Input: `ChangeUncataloguedItemNameRequest`
   - Output: `204 No Content`
     </endpoint_description>

5. Endpoint Implementation:
   <endpoint_implementation>
   @backend/src/foodapp/features/shopping/api.py
   @backend/src/foodapp/features/shopping/service.py
   </endpoint_implementation>

6. Type Definitions:
   <type_definitions>
   Relevant types from @frontend/src/api/gen/types.gen.ts:

   ```typescript
   export type ShoppingListItemViewOutput = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
     name: string;
     quantity: MassOutput;
     isBought: boolean;
     isOverridden: boolean;
     sources: Array<ShoppingItemSourceViewOutput>;
   };

   export type ProductShoppingListItem = {
     type?: "product";
     productId: string;
   };

   export type UncataloguedShoppingListItem = {
     type?: "uncatalogued";
     rawText: string;
   };

   export type MassOutput = {
     grams: string;
   };

   export type MassInput = {
     grams: number | string;
   };

   export type ShoppingItemSourceViewOutput = {
     recipeName: string;
     plannedDate: string;
     quantity: MassOutput;
   };

   export type ChangeItemAmountRequest = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
     quantity: MassInput;
   };

   export type ResetItemAmountRequest = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
   };

   export type ChangeItemBoughtStatusRequest = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
     is_bought: boolean;
   };

   export type RemoveItemRequest = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
   };

   export type ChangeUncataloguedItemNameRequest = {
     oldName: string;
     newName: string;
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
2. View Routing: Specify the path where the view should be accessible and route parameters.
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
7. API Integration: Explanation of how to integrate with the provided endpoints. Precisely indicate request and response types.
8. User Interactions: Detailed description of user interactions and how to handle them.
9. Conditions and Validation: Describe what conditions are verified by the interface, which components they concern, and how they affect the interface state
10. Error Handling: Description of how to handle potential errors or edge cases.
11. Implementation Steps: Step-by-step guide for implementing the view.

Ensure your plan is consistent with the PRD, user stories, and includes the provided tech stack.

The final output should be in English and saved in a file named docs/tasks/shopping/views/4-shopping-item-detail-implementation-plan.md. Do not include any analysis and planning in the final output.

Here's an example of what the output file should look like (content is to be replaced):

```markdown
# View Implementation Plan [View Name]

## 1. Overview

[Brief description of the view and its purpose]

## 2. View Routing

[Path where the view should be accessible and route parameters]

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

[Explanation of integration with provided endpoints, indication of request and response types]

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

Begin analysis and planning now. Your final output should consist solely of the implementation plan in English in markdown format, which you will save in the docs/tasks/shopping/views/4-shopping-item-detail-implementation-plan.md file and should not duplicate or repeat any work done in the implementation breakdown.
