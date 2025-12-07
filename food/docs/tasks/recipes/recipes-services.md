# Service Layer: Recipes, Meal Slots & Eating Plan

Services wrap domain objects and repositories to implement the behaviours required by the PRD. They are fully async, accept command/query objects and raise feature-specific exceptions.

---

## Feature: `meal_slots`

### Service responsibilities (`service.py`)

```python
class MealSlotsService:
    def __init__(self, repository: MealSlotRepository) -> None: ...

    async def get_all(self) -> list[MealSlot]: ...
```

- `get_all()` calls the private `_ensure_default_slots` helper which inserts the default `(Breakfast, Dinner, Supper)` rows when missing, then returns `repository.list_all_ordered()`.
- The service is ready for future write operations (e.g. admin CRUD) without leaking persistence details to API handlers.

---

## Feature: `recipe_templates`

### Service responsibilities (`service.py`)

```python
class RecipeTemplatesService:
    def __init__(self, repository: RecipeTemplateRepository, meal_slots_service: MealSlotsService) -> None: ...

    async def get_by_id(self, template_id: RecipeTemplateId) -> RecipeTemplate | None: ...
    async def create(self, cmd: CreateRecipeTemplateCommand) -> RecipeTemplate: ...
    async def update(self, cmd: UpdateRecipeTemplateCommand) -> RecipeTemplate: ...
    async def delete(self, template_id: RecipeTemplateId) -> None: ...
```

Key behaviours:

- `create()` checks uniqueness (`_ensure_unique_name`) and defaults `allowed_slot_ids` to all available slots when the command omits them. The repository persists the template, allowed slot links and ordered ingredients.
- `update()` fetches the current aggregate, applies partial updates based on `model_fields_set` (only touched fields change) and re-validates name uniqueness when necessary.
- `delete()` ensures the template exists before delegating to the repository.
- `_ensure_unique_name()` relies on repository lookups against the normalised name to produce `DuplicateRecipeTemplateNameError` when needed.

---

## Feature: `recipes`

### Service responsibilities (`service.py`)

```python
class RecipesService:
    def __init__(self, repository: RecipesRepository) -> None: ...

    async def create_recipe(self, recipe: Recipe) -> Recipe: ...
    async def get_by_id(self, recipe_id: RecipeId) -> Recipe | None: ...
    async def edit(self, cmd: EditRecipeCommand) -> Recipe: ...
    async def clone(self, recipe_id: RecipeId) -> Recipe: ...
    async def delete(self, recipe_id: RecipeId) -> None: ...
```

Responsibilities:

- `create_recipe()` is used internally (mostly by `EatingPlanService`) to materialise recipes from templates, overrides or ad-hoc content.
- `edit()` persists partial updates via the repository and raises `RecipeNotFoundError` if the aggregate is missing.
- `clone()` deep-copies a recipe, preserving `source_template_id` and ingredient list, and reuses `create_recipe()` to persist the clone.
- `delete()` removes the recipe, typically after eating plan cleanup.

---

## Feature: `eating_plan`

### Service responsibilities (`service.py`)

```python
class EatingPlanService:
    def __init__(
        self,
        eating_plan_repo: EatingPlanRepository,
        recipes_service: RecipesService,
        recipe_templates_repo: RecipeTemplateRepository,
    ) -> None: ...

    async def add_meals(self, cmd: AddMealsCommand) -> list[EatingPlanEntry]: ...
    async def adjust_portion(self, cmd: AdjustPortionCommand) -> EatingPlanEntry: ...
    async def split_meal_for_user(self, entry_id: EatingPlanEntryId) -> EatingPlanEntry: ...
    async def split_meal_for_day(self, entry_id: EatingPlanEntryId) -> list[EatingPlanEntry]: ...
    async def remove_entry(self, entry_id: EatingPlanEntryId) -> None: ...
    async def delete_meal_in_cell(self, cmd: DeleteMealInCellCommand) -> None: ...
    async def delete_all_recipe_occurrences(self, recipe_id: RecipeId) -> None: ...
    async def move_tile(self, cmd: MoveTileCommand) -> list[EatingPlanEntry]: ...
    async def swap_tiles(self, cmd: SwapTilesCommand) -> tuple[list[EatingPlanEntry], list[EatingPlanEntry]]: ...
    async def copy_tile(self, cmd: CopyTileCommand) -> list[EatingPlanEntry]: ...
```

Behaviour highlights:

- `add_meals()` is the unified orchestration path. It validates participants, resolves a recipe from `RecipeSourceFromTemplate` or `RecipeSourceAdHoc`, handles placement (`CellPlacement` list or `AutoPlacement`) and honours linking rules via `LinkInfo` (reuse, clone, auto-link within date range). Auto placement scans cells in the link range and raises `NoFreeSlotError` when nothing fits.
- Template overrides (`recipe_content_override`) and ad-hoc recipes are converted to real recipes through helper methods (`_create_recipe_from_content_override`, `_create_recipe_from_ad_hoc`).
- `adjust_portion()` replaces the entry’s `Portion` value and returns the updated aggregate.
- `split_meal_for_user()` and `split_meal_for_day()` enforce that the tile has multiple participants, clone the recipe and repoint the relevant entries.
- `remove_entry()` deletes a single participant entry and prunes the underlying recipe if it becomes orphaned.
- `delete_meal_in_cell()` removes all entries for a recipe in a specific `(date, slot)` pair and performs orphan cleanup. `delete_all_recipe_occurrences()` applies the same logic globally.
- Movement helpers (`move_tile`, `swap_tiles`, `copy_tile`) resolve tile membership (raising `TileNotFoundError`/`TileAmbiguousError` when needed), enforce collision rules (`CellOccupiedError`) and update entries accordingly. `copy_tile()` respects `link_info.mode` to decide whether to reuse an existing linked recipe, clone it or create a new one from the template.

Private helpers handle reusable logic such as `_find_or_create_recipe_for_template` (link scope search), `_is_cell_occupied_by_users`, `_get_allowed_slot_ids_from_source`, `_create_entries_for_participants` and `_find_free_cells_for_auto_placement`.

---

## Use Case Coverage

The service layer methods above map directly to the API endpoints and PRD requirements:

- Template CRUD → `RecipeTemplatesService` methods.
- Recipe editing/cloning/usage support → `RecipesService` and view repositories.
- Meal planning flows (add, drag & drop, swap, copy, delete, split, portion adjustments) → `EatingPlanService`.
- Slot catalogue bootstrap → `MealSlotsService`.

Together they implement collaborative planning with shared recipes, personalised portions, auto-linking, auto-placement and comprehensive deletion semantics as required by the UX rework.
