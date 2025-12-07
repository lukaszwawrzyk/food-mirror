As a senior frontend developer, your task is to create a detailed implementation plan for a new component in a web application. This plan should be comprehensive and clear enough for another frontend developer to implement the component correctly and efficiently.

First, review the following information:

1. Product Requirements Document (PRD):
   <prd>
   @docs/tasks/shopping/shopping-prd.md
   </prd>

2. View Description:
   <view_description>
   - View name: Add Item (Inline Control / Overlay on desktop)
   - View path: /shopping (no dedicated route; optional query like add=1 if needed)
   - Main purpose: Add either a catalogued product or an uncatalogued text item with quantity.
   - Key information to display:
     - Search field with product results and an explicit "Add as uncatalogued" option
     - Quantity input (grams)
   - Key view components:
     - ComboboxWithCreate (ARIA combobox)
     - QuantityInput (grams)
     - On desktop, opens focused modal; on mobile, remains inline in header/footer
   - UX, accessibility, and security considerations:
     - Keyboard: Enter selects highlighted; Enter with no highlight creates uncatalogued; Shift+Enter forces uncatalogued
     - Screen reader: Announce result count and creation option
       </view_description>

3. User Stories:
   <user_stories>
   **SUS-007: Add an ad-hoc item to the list**
   - As a user, I want to add items not in my meal plan to my shopping list (e.g., paper towels or an extra product).
   - Acceptance Criteria:
     - An interface exists to add a new item by providing a text description (for uncatalogued items) or selecting a product, and specifying a quantity.
     - Adding an item that was not on the calculated list creates a new `ShoppingListUserChange` record. This item is considered "ad-hoc".
       </user_stories>

4. Endpoint Description:
   <endpoint_description>
   **POST /shopping/latest/items**
   - Description: Adds a new item to the latest shopping list. This can be an uncatalogued item (e.g., "Paper towels") or an existing product from the catalog.
   - Input: `AddItemRequest`
   - Output: `204 No Content`

   **GET /api/products**
   - Description: Search for products in the catalog (used for product search in combobox)
   - Query Parameters:
     - `query`: Search term
     - `page_size`: Number of results (default: 10)
   - Output: Paginated list of `ProductView`
     </endpoint_description>

5. Endpoint Implementation:
   <endpoint_implementation>
   @backend/src/foodapp/features/shopping/api.py
   @backend/src/foodapp/features/shopping/service.py
   @backend/src/foodapp/features/products/api.py
   @backend/src/foodapp/features/products/view_repository.py
   </endpoint_implementation>

6. Type Definitions:
   <type_definitions>
   Relevant types from @frontend/src/api/gen/types.gen.ts:

   ```typescript
   export type AddItemRequest = {
     id:
       | ({
           type: "product";
         } & ProductShoppingListItem)
       | ({
           type: "uncatalogued";
         } & UncataloguedShoppingListItem);
     quantity: MassInput;
   };

   export type ProductShoppingListItem = {
     type?: "product";
     productId: string;
   };

   export type UncataloguedShoppingListItem = {
     type?: "uncatalogued";
     rawText: string;
   };

   export type MassInput = {
     grams: number | string;
   };

   export type ProductView = {
     id: string;
     name: string;
     categoryId?: string | null;
     nutrients: NutrientsOutput;
     isArchived: boolean;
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

1. Overview: Brief summary of the component and its purpose.
2. Component Location: Where the component should be placed in the codebase and how it integrates with the Shopping view.
3. Component Structure: Outline of main components and their hierarchy.
4. Component Details: For each component, describe:

- Component description, its purpose and what it consists of
- Main HTML elements and child components that build the component
- Handled events
- Validation conditions (detailed conditions, according to API)
- Types (DTO and ViewModel) required by the component
- Props that the component accepts from parent (component interface)

5. Types: Detailed description of types required for component implementation, including exact breakdown of any new types or view models by fields and types.
6. State Management: Detailed description of how state is managed in the component, specifying whether a custom hook is required.
7. API Integration: Explanation of how to integrate with the provided endpoints. Precisely indicate request and response types.
8. User Interactions: Detailed description of user interactions and how to handle them.
9. Conditions and Validation: Describe what conditions are verified by the interface, which components they concern, and how they affect the interface state
10. Error Handling: Description of how to handle potential errors or edge cases.
11. Implementation Steps: Step-by-step guide for implementing the component.

Ensure your plan is consistent with the PRD, user stories, and includes the provided tech stack.

The final output should be in English and saved in a file named docs/tasks/shopping/views/2-shopping-add-item-implementation-plan.md. Do not include any analysis and planning in the final output.

Here's an example of what the output file should look like (content is to be replaced):

```markdown
# Component Implementation Plan [Component Name]

## 1. Overview

[Brief description of the component and its purpose]

## 2. Component Location

[Where the component should be placed and how it integrates]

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

[Description of state management in the component]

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

Begin analysis and planning now. Your final output should consist solely of the implementation plan in English in markdown format, which you will save in the docs/tasks/shopping/views/2-shopping-add-item-implementation-plan.md file and should not duplicate or repeat any work done in the implementation breakdown.
