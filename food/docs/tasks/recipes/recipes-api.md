# API Specification: Recipes & Meal Planning

## 1. Overview

The FastAPI backend exposes cohesive routers for `meal_slots`, `recipe_templates`, `recipes` and `eating_plan`. Every endpoint is wrapped with `get_current_user_context`, so authentication is required. Request/response payloads are typed with Pydantic DTOs that mirror the domain models described in `recipes-domain.md`.

---

## 2. Endpoints

### 2.1. Meal Slots

#### `GET /api/meal-slots`

- **Description**: Returns all available meal slots ordered by `time_of_day`. Invokes `MealSlotsService.get_all()` which also ensures default slots exist.
- **Response**: `list[MealSlot]`

### 2.2. Recipe Templates

#### `POST /api/recipe-templates`

- **Description**: Create a new recipe template. When `allowed_slot_ids` is empty the service fills it with every known slot.
- **Request Body**: `CreateRecipeTemplateRequest`
- **Response**: `RecipeTemplateDetailView`

#### `GET /api/recipe-templates`

- **Description**: Search templates with pagination, unaccented name filtering, AND ingredient filtering and optional slot restriction. Sorting is handled via `SortingQuery(by=TemplateSortingField, order=SortingOrder)`.
- **Query Parameters**: `SearchRecipeTemplatesQuery` fields (sent as query string, not body).
- **Response**: `RecipeTemplateSearchResult`

#### `GET /api/recipe-templates/{template_id}`

- **Description**: Fetch template details (metadata, allowed slots, ordered ingredients). Raises `RecipeTemplateNotFoundError` if missing.
- **Response**: `RecipeTemplateDetailView`

#### `PATCH /api/recipe-templates/{template_id}`

- **Description**: Partially update an existing template. Only explicitly provided fields are changed; omission leaves existing data intact.
- **Request Body**: `UpdateRecipeTemplateRequest`
- **Response**: `RecipeTemplateDetailView`

#### `DELETE /api/recipe-templates/{template_id}`

- **Description**: Delete a template. The repository clears allowed slots and ingredients before removing the row. Independent recipes that reference the template remain untouched.
- **Response**: `204 No Content`

### 2.3. Recipes

#### `GET /api/recipes/{recipe_id}`

- **Description**: Retrieve details for a materialised recipe (used by planner tiles and editor screens).
- **Response**: `RecipeDetailView`

#### `PATCH /api/recipes/{recipe_id}`

- **Description**: Edit a recipe name/notes/ingredients. Changes apply to every eating plan entry pointing to the recipe.
- **Request Body**: `EditRecipeRequest`
- **Response**: `RecipeDetailView`

#### `GET /api/recipes/{recipe_id}/usage`

- **Description**: Return aggregated usage statistics (number of meals, participants, date range) for analytics and template sorting fallbacks.
- **Query Parameters**: `from_date`, `to_date` (inclusive range).
- **Response**: `RecipeUsageView`

### 2.4. Eating Plan

#### `GET /api/eating-plan`

- **Description**: Fetch the denormalised planner grid for a date range.
- **Query Parameters**: `GetEatingPlanViewQuery` (`from_date`, `to_date`).
- **Response**: `EatingPlanView`

#### `POST /api/eating-plan/meals`

- **Description**: Unified entry point for every “add meal” flow: from template, from template with override, ad-hoc recipe, manual placement, multi-cell placement and auto-placement. Handles recipe linking based on `link_info`.
- **Request Body**: `AddMealsRequest`
- **Response**: `list[EatingPlanEntry]`

#### `PATCH /api/eating-plan/entries/{entry_id}/portion`

- **Description**: Adjust the portion multiplier for a single participant.
- **Request Body**: `AdjustPortionRequest`
- **Response**: `EatingPlanEntry`

#### `POST /api/eating-plan/entries/{entry_id}/split`

- **Description**: Split a shared meal for a single user (clone recipe, repoint entry).
- **Response**: `EatingPlanEntry`

#### `POST /api/eating-plan/entries/{entry_id}/split-by-day`

- **Description**: Split a multi-day meal for the selected day (clone recipe, repoint all participants on that day).
- **Response**: `list[EatingPlanEntry]`

#### `DELETE /api/eating-plan/entries/{entry_id}`

- **Description**: Remove one participant from a shared meal. Deletes the recipe if it becomes orphaned globally.
- **Response**: `204 No Content`

#### `DELETE /api/eating-plan/meals-in-cell`

- **Description**: Delete an entire meal group from a specific date/slot (default tile delete action). Also performs orphan cleanup.
- **Request Body**: `DeleteMealInCellRequest`
- **Response**: `204 No Content`

#### `DELETE /api/eating-plan/meals/{recipe_id}`

- **Description**: Remove every occurrence of the recipe across the plan (destructive global delete).
- **Response**: `204 No Content`

#### `POST /api/eating-plan/move`

- **Description**: Move a tile to an empty target cell. Fails when the target already contains any of the same users.
- **Request Body**: `MoveTileRequest`
- **Response**: `list[EatingPlanEntry]` (updated entries now living in the target cell)

#### `POST /api/eating-plan/swap`

- **Description**: Swap two cells. If swapping all entries would create duplicate users, the service swaps only matching participants.
- **Request Body**: `SwapTilesRequest`
- **Response**: `{ "a": list[EatingPlanEntry], "b": list[EatingPlanEntry] }`

#### `POST /api/eating-plan/copy`

- **Description**: Copy a tile into another cell with replace semantics. `link_info.mode` controls whether the recipe is reused, cloned or resolved through auto-linking.
- **Request Body**: `CopyTileRequest`
- **Response**: `list[EatingPlanEntry]` (newly created entries in the target cell)

### 2.5. Users (dependency)

#### `GET /api/users`

- **Description**: Provide the list of users for participant pickers in the planner.
- **Response**: `list[UserView]`

---

## 3. Pydantic Types

### 3.1. Shared Value Objects

Defined in feature `domain.py` modules – referenced here for completeness.

```python
class MealSlotId(TypedUUID): ...
class RecipeTemplateId(TypedUUID): ...
class RecipeId(TypedUUID): ...
class EatingPlanEntryId(TypedUUID): ...
class UserId(TypedUUID): ...
class ProductId(TypedUUID): ...

class Mass(BaseModel):
    grams: Decimal = Field(..., gt=Decimal("0"))

class Nutrients(BaseModel):
    protein: Decimal
    fat: Decimal
    carbs: Decimal
    kcal: Decimal

class RecipeTemplateIngredient(BaseModel):
    product_id: ProductId
    mass: Mass

class RecipeIngredient(BaseModel):
    product_id: ProductId
    mass: Mass

class Portion(BaseModel):
    value: Decimal = Field(..., gt=Decimal("0"))
```

### 3.2. Request DTOs (`dtos.py` per feature)

```python
class CreateRecipeTemplateRequest(BaseModel):
    name: str = Field(min_length=1)
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)

class UpdateRecipeTemplateRequest(BaseModel):
    name: str | None = None
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] | None = None
    ingredients: list[RecipeTemplateIngredient] | None = None

class EditRecipeRequest(BaseModel):
    name: str | None = None
    notes: str | None = None
    ingredients: list[RecipeIngredient] | None = None

class AdjustPortionRequest(BaseModel):
    new_portion: Decimal

class MoveTileRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

class SwapTilesRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

class CopyTileRequest(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord
    link_info: LinkInfo

class DeleteMealInCellRequest(BaseModel):
    recipe_id: RecipeId
    date: date
    slot_id: MealSlotId

class AddMealsRequest(BaseModel):
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo
```

`RecipeSourceFromTemplate`, `RecipeSourceAdHoc`, `ParticipantPortion`, `Placement`, `TileIdentifier` are imported straight from the `eating_plan.domain` module and keep the same shape.

### 3.3. Query Objects

```python
class PaginationQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)

class SortingOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"

class SortingQuery[T](BaseModel):
    by: T
    order: SortingOrder = SortingOrder.ASC

class TemplateSortingField(str, Enum):
    NAME = "name"

class SearchRecipeTemplatesQuery(BaseModel):
    name: str | None = None
    ingredient_product_ids: list[ProductId] = Field(default_factory=list)
    allowed_slot_id: MealSlotId | None = None
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: SortingQuery[TemplateSortingField] | None = None

class GetEatingPlanViewQuery(BaseModel):
    from_date: date
    to_date: date

class MealSlot(BaseModel):
    id: MealSlotId
    name: str
    time_of_day: time

class EatingPlanEntry(BaseModel):
    id: EatingPlanEntryId
    date: date
    slot_id: MealSlotId
    user_id: UserId
    recipe_id: RecipeId
    portion: Portion
```

### 3.4. Response Views

```python
class RecipeTemplateListItemView(BaseModel):
    template_id: RecipeTemplateId
    name: str
    notes: str | None = None
    nutrients_per_portion: Nutrients
    allowed_slot_ids: list[MealSlotId]

class RecipeTemplateDetailView(BaseModel):
    template_id: RecipeTemplateId
    name: str
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId]
    ingredients: list[RecipeTemplateIngredient]

class RecipeTemplateSearchResult(Paginated[RecipeTemplateListItemView]):
    pass

class RecipeDetailView(BaseModel):
    recipe_id: RecipeId
    name: str
    notes: str | None = None
    ingredients: list[RecipeIngredient]
    nutrients_per_portion: Nutrients

class RecipeUsageView(BaseModel):
    meal_count: int
    participant_count: int
    date_range_start: date
    date_range_end: date

class ParticipantView(BaseModel):
    entry_id: EatingPlanEntryId
    user_id: UserId
    portion: Decimal
    nutrients_for_entry: Nutrients | None = None

class GroupedMealView(BaseModel):
    recipe_id: RecipeId
    recipe_name: str
    participants: list[ParticipantView]
    nutrients_for_group: Nutrients | None = None

class SlotView(BaseModel):
    slot_id: MealSlotId
    slot_name: str
    time_of_day: time
    meals: list[GroupedMealView]

class DayView(BaseModel):
    date: date
    slots: list[SlotView]

class EatingPlanView(BaseModel):
    days: list[DayView]

class UserView(BaseModel):
    id: UserId
    name: str
    avatar: Avatar | None = None
```

`Avatar` is part of the users feature and contains base64-encoded avatar data with dimensions and MIME metadata.

---

## 4. User Stories Coverage

| User Story ID | Key Requirement                             | Endpoints / DTOs |
| :------------ | :------------------------------------------ | :--------------- |
| **US-101**    | Create recipe template                      | `POST /api/recipe-templates` |
| **US-102**    | Edit recipe template                        | `PATCH /api/recipe-templates/{id}` |
| **US-103**    | Delete recipe template                      | `DELETE /api/recipe-templates/{id}` |
| **US-104**    | Search templates                            | `GET /api/recipe-templates` |
| **US-105**    | Prevent deleting products in use            | Enforced by DB FK (`ON DELETE RESTRICT`) |
| **US-106**    | View weekly plan                            | `GET /api/eating-plan` |
| **US-107**    | Add meal for multiple users/days            | `POST /api/eating-plan/meals` |
| **US-108**    | Adjust individual portions                  | `PATCH /api/eating-plan/entries/{entry_id}/portion` |
| **US-109**    | Edit a shared meal                          | `PATCH /api/recipes/{recipe_id}` |
| **US-110**    | Split a meal for one user                   | `POST /api/eating-plan/entries/{entry_id}/split` |
| **US-110b**   | Split a meal for a single day               | `POST /api/eating-plan/entries/{entry_id}/split-by-day` |
| **US-111**    | Delete meal from one cell                   | `DELETE /api/eating-plan/meals-in-cell` |
| **US-111b**   | Delete all occurrences of a recipe          | `DELETE /api/eating-plan/meals/{recipe_id}` |
| **US-111c**   | Remove my entry                             | `DELETE /api/eating-plan/entries/{entry_id}` |
| **US-112**    | Macro totals in UI                          | Nutrient fields in views across responses |
| **US-113**    | Fetch planner participants                  | `GET /api/users` |
| **US-114**    | Authenticated access                        | Global dependency `get_current_user_context` |
| **US-115**    | Planner DnD / movement                      | `POST /api/eating-plan/move`, `/swap`, `/copy` |
| **US-116**    | Bulk slot filling                           | `POST /api/eating-plan/meals` with `Placement(type="cells")` |
| **US-117**    | Auto placement (“wand”)                     | `POST /api/eating-plan/meals` with `Placement(type="auto")` |
| **US-118**    | Weekly auto-linking                         | `AddMealsRequest.link_info` controls linking |
| **US-119**    | Template overrides when adding              | `RecipeSourceFromTemplate.recipe_content_override` |
| **US-120**    | Usage analytics for sorting                 | `GET /api/recipes/{recipe_id}/usage` |

The unified request/command structure keeps the API surface minimal while covering every interaction described in the PRD and UX rework additions.
