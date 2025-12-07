As a senior frontend developer, your task is to create a detailed implementation plan for a new view in a web application. This plan should be comprehensive and clear enough for another frontend developer to implement the view correctly and efficiently.

First, review the following information:

1. Product Requirements Document (PRD):
   <prd>
   @docs/tasks/shopping/shopping-prd.md
   </prd>

2. View Description:
   <view_description>
   - View name: Create Shopping List (Overlay)
   - View path: /shopping/new?from=<YYYY-MM-DD>&to=<YYYY-MM-DD>
   - Main purpose: Create a new shopping list for a chosen date range and decide up front whether to carry over unpurchased items.
   - Key information to display:
     - Prefilled date range (when launched from Planner); editable via date pickers
     - Carry-over switch with a preview of unpurchased items from the latest list
     - Validation/confirmation summary
   - Key view components:
     - Overlay container (Drawer/Dialog) with title and close/back
     - DateRangePicker
     - UnpurchasedPreview list (pageless, small)
     - CarryOverSwitch (single source of truth for inclusion)
     - Submit and Cancel buttons
   - UX, accessibility, and security considerations:
     - Preload unpurchased preview on overlay open; single submission path
     - Keyboard: Enter submits; Esc closes
     - Focus management: focus first actionable input on open; return focus to opener on close
       </view_description>

3. User Stories:
   <user_stories>
   **SUS-003: Carry over unpurchased items to a new list**
   - As a user viewing a new list, I want to be prompted to add items I didn't buy from my last shopping trip so I don't forget them.
   - Acceptance Criteria:
     - When I view the latest list, the system checks the most recent previous list for items not marked as "bought".
     - If such items exist, I am prompted to move them.
     - If I accept, the items are added to my current list by creating corresponding `ShoppingListUserChange` records.
       </user_stories>

4. Endpoint Description:
   <endpoint_description>
   **POST /shopping**
   - Description: Initializes a shopping list for a new date range, with an option to carry over unpurchased items from the previous list.
   - Input: `CreateShoppingListRequest`
   - Output: `204 No Content`

   **GET /shopping/latest/items/unpurchased**
   - Description: Retrieves all items from the latest shopping list that are not marked as bought. Used by the frontend to prompt the user to carry over unpurchased items to a new list.
   - Input: None
   - Output: `UnpurchasedItemsResponse`
     </endpoint_description>

5. Endpoint Implementation:
   <endpoint_implementation>
   @backend/src/foodapp/features/shopping/api.py
   @backend/src/foodapp/features/shopping/service.py
   @backend/src/foodapp/features/shopping/view_repository.py
   </endpoint_implementation>

6. Type Definitions:
   <type_definitions>
   Relevant types from @frontend/src/api/gen/types.gen.ts:

   ```typescript
   export type CreateShoppingListRequest = {
     dateRange: DateRange;
     carryOverUnpurchased?: boolean;
   };

   export type DateRange = {
     startDate: string;
     endDate: string;
   };

   export type UnpurchasedItemsResponse = {
     items: Array<ShoppingListItemOutput>;
   };

   export type ShoppingListItemOutput = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
     quantity: MassOutput;
     isBought?: boolean;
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

The final output should be in English and saved in a file named docs/tasks/shopping/views/3-shopping-create-list-implementation-plan.md. Do not include any analysis and planning in the final output.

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

Begin analysis and planning now. Your final output should consist solely of the implementation plan in English in markdown format, which you will save in the docs/tasks/shopping/views/3-shopping-create-list-implementation-plan.md file and should not duplicate or repeat any work done in the implementation breakdown.
