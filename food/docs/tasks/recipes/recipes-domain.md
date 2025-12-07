# Domain Design: Recipes, Meal Slots & Eating Plan

## 1. Overview

The Recipes & Meal Planning scope spans four cooperating features that map directly to the backend bounded contexts:

- **`meal_slots`** – reference catalogue of planner slots (Breakfast, Dinner, Supper, …).
- **`recipe_templates`** – reusable blueprints with metadata, allowed slot assignments and ordered ingredient lines.
- **`recipes`** – materialised meals that can be planned, edited and cloned independently from templates.
- **`eating_plan`** – orchestration layer that links recipes with people, days and slots, supports auto/ manual placement and manages meal linking semantics.

Each feature follows the common platform rules: domain models are pure Pydantic `BaseModel`s, repositories own persistence concerns (including ordering/normalisation) and services orchestrate invariants. Core helpers such as `TypedUUID`, `PaginationQuery`, `SortingQuery` and `Paginated` are reused across the modules.

---

## Feature: `meal_slots`

### Domain (`domain.py`)

```python
class MealSlotId(TypedUUID):
    """Typed ID for meal slots."""

class MealSlot(BaseModel):
    """Reference meal slot entity."""

    id: MealSlotId
    name: str
    time_of_day: time
```

Slots are simple value objects persisted in the catalogue. The UI orders them by `time_of_day`.

### Commands (`commands.py`)

```python
class EnsureDefaultMealSlotsCommand(BaseModel):
    """Idempotently ensures default slots exist."""
    pass
```

### Service (`service.py`)

`MealSlotsService.get_all()` lazily seeds the defaults (`Breakfast`, `Dinner`, `Supper`) via `_ensure_default_slots` and then returns the ordered list. Any future CRUD behaviour can build on top of the repository abstraction.

---

## Feature: `recipe_templates`

### Domain (`domain.py`)

```python
class RecipeTemplateId(TypedUUID):
    """Typed ID for templates."""

class Mass(BaseModel):
    grams: Decimal = Field(..., gt=Decimal("0"))

class RecipeTemplateIngredient(BaseModel):
    product_id: ProductId
    mass: Mass

class RecipeTemplate(BaseModel):
    id: RecipeTemplateId
    name: str = Field(min_length=1)
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)
```

Invariants handled in service/repository:

- Name must be unique after repository normalisation (trim, collapse whitespace, lowercase).
- Ingredient order is preserved by the repository (`position` column); duplicates are allowed.
- `allowed_slot_ids` defaults to “all slots” when omitted during creation.

### Commands (`commands.py`)

```python
class CreateRecipeTemplateCommand(BaseModel):
    name: str
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)

class UpdateRecipeTemplateCommand(BaseModel):
    template_id: RecipeTemplateId
    name: str | None = None
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] | None = None
    ingredients: list[RecipeTemplateIngredient] | None = None

class DeleteRecipeTemplateCommand(BaseModel):
    template_id: RecipeTemplateId
```

Updates apply partial semantics – only explicitly provided fields (`model_fields_set`) are replaced.

### Queries (`queries.py`)

```python
class TemplateSortingField(str, Enum):
    NAME = "name"

class SearchRecipeTemplatesQuery(BaseModel):
    name: str | None = None
    ingredient_product_ids: list[ProductId] = Field(default_factory=list)
    allowed_slot_id: MealSlotId | None = None
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: SortingQuery[TemplateSortingField] | None = None
```

### Views (`views.py`)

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
```

The list view exposes macro totals and allowed slots; historical usage metrics are handled separately in the recipes module.

---

## Feature: `recipes`

### Domain (`domain.py`)

```python
class RecipeId(TypedUUID):
    """Typed ID for materialised recipes."""

class RecipeIngredient(BaseModel):
    product_id: ProductId
    mass: Mass

class Recipe(BaseModel):
    id: RecipeId
    source_template_id: RecipeTemplateId | None
    name: str = Field(min_length=1)
    notes: str | None = None
    ingredients: list[RecipeIngredient] = Field(default_factory=list)
```

### Commands (`commands.py`)

```python
class EditRecipeCommand(BaseModel):
    recipe_id: RecipeId
    name: str | None = None
    notes: str | None = None
    ingredients: list[RecipeIngredient] | None = None
```

### Views (`views.py`)

```python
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
```

`RecipeUsageView` powers analytics endpoints (`GET /recipes/{id}/usage`) and is populated by the eating plan read model.

---

## Feature: `eating_plan`

### Domain (`domain.py`)

```python
class EatingPlanEntryId(TypedUUID):
    """Typed ID for per-user plan entries."""

class Portion(BaseModel):
    value: Decimal = Field(..., gt=Decimal("0"))

class ParticipantPortion(BaseModel):
    user_id: UserId
    portion: Decimal | None = Field(None, gt=Decimal("0"))

class EatingPlanEntry(BaseModel):
    id: EatingPlanEntryId
    date: date
    slot_id: MealSlotId
    user_id: UserId
    recipe_id: RecipeId
    portion: Portion

class LinkMode(str, Enum):
    AUTO = "auto"
    LINKED = "linked"
    INDEPENDENT = "independent"

class LinkInfo(BaseModel):
    mode: LinkMode = LinkMode.AUTO
    start: date
    end: date

class CellCoord(BaseModel):
    date: date
    slot_id: MealSlotId

class CellPlacement(BaseModel):
    type: Literal["cells"] = Field(default="cells")
    cells: list[CellCoord]

class AutoPlacement(BaseModel):
    type: Literal["auto"] = Field(default="auto")

Placement = Annotated[Union[CellPlacement, AutoPlacement], Field(discriminator="type")]

class TileIdentifier(BaseModel):
    cell: CellCoord
    recipe_id: RecipeId | None = None

class RecipeContent(BaseModel):
    name: str = Field(min_length=1)
    notes: str | None = None
    ingredients: list[RecipeIngredient]
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)

class RecipeSourceFromTemplate(BaseModel):
    template_id: RecipeTemplateId
    recipe_content_override: RecipeContent | None = None

class RecipeSourceAdHoc(BaseModel):
    recipe_content: RecipeContent
```

### Commands (`commands.py`)

```python
class AdjustPortionCommand(BaseModel):
    entry_id: EatingPlanEntryId
    new_portion: Decimal

class MoveTileCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

class SwapTilesCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord

class CopyTileCommand(BaseModel):
    source_tile: TileIdentifier
    target_cell: CellCoord
    link_info: LinkInfo

class DeleteMealInCellCommand(BaseModel):
    recipe_id: RecipeId
    date: date
    slot_id: MealSlotId

class AddMealsCommand(BaseModel):
    source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    participants: list[ParticipantPortion]
    placement: Placement
    default_portion: Decimal = Field(default=Decimal("1.00"))
    link_info: LinkInfo
```

`AddMealsCommand` unifies every planner add flow (template, ad-hoc, bulk placement, auto-placement) while supporting participant-specific overrides and link scopes.

### Queries (`queries.py`)

```python
class GetEatingPlanViewQuery(BaseModel):
    from_date: date
    to_date: date
```

### Views (`views.py`)

```python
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
```

The view repository assembles a denormalised grid for the planner UI, including per-entry and per-group macro summaries.
