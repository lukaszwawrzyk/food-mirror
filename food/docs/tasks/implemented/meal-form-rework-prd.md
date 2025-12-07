# PRD: Unified Meal Creator Wizard

## 1. Overview & Goal

### 1.1. The Problem

Currently, the meal planning UI offers multiple, disjointed workflows for adding meals:

- Drag & Drop from the recipe library for quick placement.
- A `MiniSelectorDialog` for multi-cell placement.
- An "auto-placement" (wand) feature.
- Special modifiers (`Shift`, `Ctrl`, `Alt`) to alter behavior.

While powerful, this approach leads to an inconsistent user experience, scattered business logic, and increased maintenance complexity. Key actions like customizing portions or editing a template "on the fly" are handled differently depending on the entry point.

### 1.2. The Solution

This document proposes the creation of a **Unified Meal Creator Wizard**. This modal-based, multi-step interface will become the central point for all complex meal addition and editing scenarios, providing a consistent, flexible, and intuitive workflow. Simple, "quick-add" actions (like basic Drag & Drop) will remain unchanged to preserve speed for power users.

**Core Goal:** To refactor the meal creation process into a single, context-aware component that intelligently adapts to the user's intent, whether they are creating an ad-hoc meal, customizing a template for multiple days, or adjusting portions for participants.

---

## 2. Scope and Requirements

### 2.1. The Meal Creator Wizard: A Three-Step Workflow

The wizard is a modal dialog organized into three distinct, yet interconnected steps. Users can navigate freely between them using top-level tabs, or follow a guided path with "Next"/"Back" buttons.

#### **Step 1: The Recipe** (`(What are we eating?)`)

- **Context: Ad-Hoc Meal Creation:** The user is presented with a form to define a new recipe from scratch.
  - **Fields:** Recipe Name (required), Notes, Ingredients list.
  - **Validation:** `name` is mandatory. Ingredients, if added, must be complete (product + mass). A recipe can be saved with zero ingredients.
- **Context: From Recipe Template:** The user sees the details of the selected template. All fields are editable.
  - Any modifications made here create a new, independent `Recipe` instance in the plan; the source `RecipeTemplate` is never altered.

#### **Step 2: Participants & Portions** (`(Who is eating?)`)

- This step allows for fine-tuning portion sizes for each meal participant.
- It is always **optional**.
- **Defaults:** All active users are selected with a default portion of `1.0`.

#### **Step 3: Placement** (`(Where does it go?)`)

- This step reuses and integrates the existing `MiniSelectorDialog` UI (a 7x3 grid representing the week).
- **Functionality:**
  - Users can multi-select one or more cells in the planner grid.
  - A new checkbox, **"Place automatically"**, is introduced.
    - When checked, the grid becomes disabled, and the backend will determine the placement based on `allowed_slot_ids` and availability.
    - When unchecked, the user must select at least one cell for the form to be valid.

### 2.2. Context-Aware Behavior & Entry Points

The wizard's initial state, required steps, and default values are determined by how it is invoked.

| Entry Point                                    | Initial Step | Step 1 (Recipe) Status | Step 2 (Portions) Status | Step 3 (Placement) Status                       |
| ---------------------------------------------- | ------------ | ---------------------- | ------------------------ | ----------------------------------------------- |
| **Click "Calendar" icon** (Ad-Hoc Dragger)     | Step 1       | **Required**           | Optional                 | **Required** (grid empty, auto-place unchecked) |
| **Drag & Drop** (Ad-Hoc Dragger)               | Step 1       | **Required**           | Optional                 | Optional (target cell pre-selected)             |
| **Shift + D&D** (Recipe Template)              | Step 2       | Optional (can go back) | Optional                 | Optional (target cell pre-selected)             |
| **Shift + Click "Calendar"** (Recipe Template) | Step 2       | Optional (can go back) | Optional                 | **Required** (grid empty, auto-place unchecked) |
| **Shift + Click "Wand"** (Recipe Template)     | Step 2       | Optional (can go back) | Optional                 | Optional (auto-place pre-checked)               |

**Out of Scope:**

- **Simple Drag & Drop of a `RecipeTemplate` (without `Shift`) remains unchanged.** It performs an immediate, direct action without opening the wizard.

### 2.3. Navigation and Actions

The wizard provides a robust set of controls to guide the user.

- **Top Navigation:** Clickable tabs (e.g., "Recipe", "Portions", "Placement") allow for non-linear navigation.
- **Bottom Action Bar:**
  - **Dynamic Primary Button:** This is the main action button.
    - If all required steps are valid: It reads **"Add Meal"** / **"Save"** and executes the final action.
    - If a required step is invalid: It becomes a navigational aid, e.g., **"Specify Recipe"** or **"Select Placement"**, and takes the user to the first invalid step.
  - **Secondary Buttons:**
    - `Next` / `Back` buttons for linear, step-by-step progression.
    - `Cancel` button to discard changes and close the wizard. State is lost on cancellation.

### 2.4. API Unification

To support the unified wizard, the backend API will be consolidated. The existing `AddMealsRequest` and `AutoPlaceRequest` DTOs will be merged into a single, more flexible structure.

The `placement` field will be introduced to distinguish between manual and automatic placement.

```python
# Unified DTO in backend/src/foodapp/features/eating_plan/dtos.py

class CellPlacement(BaseModel):
    """Specifies manual placement in a list of cells."""
    type: Literal["cells"] = "cells"
    cells: list[CellCoord]

class AutoPlacement(BaseModel):
    """Specifies automatic placement."""
    type: Literal["auto"] = "auto"

Placement = Annotated[
    Union[CellPlacement, AutoPlacement],
    Field(discriminator="type"),
]

class AddMealRequest(BaseModel):
    """
    Fully unified request for adding a meal to the eating plan.
    Handles ad-hoc, from-template, manual, and auto-placement scenarios.
    """
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement # Replaces 'cells' and the need for a separate AutoPlaceRequest
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo

    def to_command(self) -> AddMealCommand:
        # This will need a new, unified command object
        return AddMealCommand(**self.model_dump())
```

This change simplifies the frontend logic, as only one mutation needs to be managed for all meal addition scenarios handled by the wizard.

---

## 3. User Experience & Design

- **Mobile:** The full-screen, step-by-step nature of the wizard is inherently mobile-friendly, providing a clearer experience than multiple, smaller, interacting modals.
- **State Management:** The wizard's state is ephemeral. Closing it discards any work in progress (e.g., an ad-hoc recipe being built). No drafts are saved.
- **Clarity:** The dynamic primary button provides clear guidance on what the user needs to do next to complete the process, reducing ambiguity.

---

## 4. Rationale & Benefits

- **Consistency:** Provides a single, predictable interface for all non-trivial "add meal" operations.
- **Flexibility:** Caters to multiple user intents within one workflow, from quick portion adjustments to full ad-hoc recipe creation.
- **Reduced Complexity:** Consolidates multiple components (`UnifiedMealEditor`, `MiniSelectorDialog`) and API endpoints, simplifying the frontend architecture and reducing code duplication.
- **Improved Discoverability:** Features like portion customization become more accessible as they are a standard part of a common workflow.

---

## 5. Handling Edits for Existing Meals

To maintain UI consistency, the individual views developed for the wizard's steps will be reused for editing existing meals from the planner. However, to avoid complexity and user confusion, these actions will **not** open the full three-step wizard. Instead, they will open single-purpose modals dedicated to a specific action.

This approach ensures that the user's intent is clearly handled without the ambiguity of a multi-purpose "Save" button.

### 5.1. Reusing Wizard Views in Single-Purpose Modals

The overflow menu on a planned meal card will offer the following actions, each launching a focused modal:

- **"Edit Ingredients"**:
  - **UI**: Opens a modal containing only the `RecipeEditorView` component (from Step 1).
  - **Flexibility**: The view must be able to conditionally display additional information. When editing an existing `Recipe`, it will show a banner with usage statistics (e.g., "This recipe is used in 3 meals this week"). This information will not be present when creating a new ad-hoc meal or editing a template within the wizard.
  - **Action**: The modal's "Save" button will trigger a dedicated mutation to update the `Recipe`'s details.

- **"Adjust Portions"**:
  - **UI**: Opens a modal containing only the `PortionsEditorView` component (from Step 2).
  - **Action**: The "Save" button will trigger a mutation to update the `portions` for the relevant `EatingPlanEntry` records.

- **"Move"**:
  - **UI**: Opens a modal containing only the `PlacementSelectorView` component (from Step 3). The current placement of the meal will be pre-selected.
  - **Action**: The "Save" button will trigger a mutation to move the meal group to the new cell(s).

This strategy provides maximum code reuse for the UI components while keeping the user workflows for creating and editing distinct, simple, and predictable.
