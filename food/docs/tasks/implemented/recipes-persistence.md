# Persistence Layer: Recipes, Meal Slots & Eating Plan

## 1. Overview

The persistence layer covers four separate bounded contexts: `meal_slots`, `recipe_templates`, `recipes`, and `eating_plan`. We assume a **global data scope without RLS**, strong foreign keys to `products(id)` and `users(id)`, **TypedUUID in the domain**, and raw `uuid` in the database. Repositories are responsible for mapping TypedUUID⟷UUID, name normalization (`normalized_name`), and the complete handling of writing entire aggregates (combining operations on parent records and ingredient lines in a single ACID-transactional pass). View repositories assemble data for the UI, including fuzzy search (`pg_trgm` + `unaccent`) and the weekly plan.

PostgreSQL extensions required by migrations:

- `CREATE EXTENSION IF NOT EXISTS unaccent;`
- `CREATE EXTENSION IF NOT EXISTS pg_trgm;`

---

## Feature: `meal_slots`

### 2.1. Overview

A catalog of meal slots. It is editable but usually populated with three items (Breakfast, Dinner, Supper). Unique fields: `name` and `time_of_day`. References from `eating_plan_entries` and the M:N table `recipe_template_allowed_slots` have **ON DELETE RESTRICT**.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/meal_slots/rows.py


class MealSlotRow(SQLModel, table=True):
    """
    DB row for MealSlot ENTITY.
    Domain mapping: MealSlot(id: MealSlotId, name: str, time_of_day: time)
    """
    __tablename__ = "meal_slots"

    id: UUID = Field(primary_key=True)
    name: str = Field(sa_column=Column(Text, nullable=False, unique=True))
    time_of_day: time = Field(sa_column=Column(Time, nullable=False, unique=True))

    __table_args__ = (
        Index("ix_meal_slots_time_of_day", "time_of_day"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/meal_slots/repository.py

from typing import Optional


class MealSlotRepository:
    """
    Repository speaks domain (MealSlot, MealSlotId), hides SQLModel rows & UUIDs.
    """

    def __init__(self, session):  # AsyncSession/Session injected from core
        self._session = session

    async def get_by_id(self, slot_id: MealSlotId) -> Optional[MealSlot]: ...
    async def find_by_name(self, name: str) -> Optional[MealSlot]: ...
    async def list_all_ordered(self) -> list[MealSlot]:
        """
        Returns all slots sorted by time_of_day (stable for planner columns).
        """
        ...

    async def create(self, slot: MealSlot) -> None: ...
    async def update(self, slot: MealSlot) -> None: ...
    async def delete(self, slot_id: MealSlotId) -> None:
        """
        RESTRICT semantics: raises domain error if referenced.
        """
        ...

```

---

## Feature: `recipe_templates`

### 2.1. Overview

Recipe templates (unique by `normalized_name`) with an **ordered** list of ingredient lines (duplicates are allowed) and a set of allowed slots (M:N). Searching is done via: unaccent + trigram + AND-by-ingredients. Indexes support deterministic sorting (`normalized_name, id`) and fast filtering by ingredients.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/recipe_templates/rows.py


NUMERIC_MASS = Numeric(12, 3)  # grams


class RecipeTemplateRow(SQLModel, table=True):
    """
    DB row for RecipeTemplate AGGREGATE ROOT.
    Domain mapping: RecipeTemplate(id, name, notes, allowed_slot_ids, ingredients)
    """
    __tablename__ = "recipe_templates"

    id: UUID = Field(primary_key=True)
    name: str = Field(sa_column=Column(Text, nullable=False))
    normalized_name: str = Field(sa_column=Column(Text, nullable=False, unique=True))
    notes: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))

    __table_args__ = (
        # Deterministic ordering helper for stable pagination
        Index("ix_recipe_templates_norm_name_id", "normalized_name", "id"),
        # Functional GIN index for fuzzy search (created here or via migration):
        # Index(
        #   "ix_recipe_templates_name_trgm",
        #   text("LOWER(unaccent(name))"),
        #   postgresql_using="gin"
        # )
        # For full control over gin_trgm_ops, prefer Alembic migration with:
        # CREATE INDEX ... USING GIN (LOWER(unaccent(name)) gin_trgm_ops);
    )


class RecipeTemplateAllowedSlotRow(SQLModel, table=True):
    """
    M:N between recipe_templates and meal_slots.
    """
    __tablename__ = "recipe_template_allowed_slots"

    recipe_template_id: UUID = Field(
        primary_key=True,
        sa_column=Column(
            UUIDType,
            ForeignKey("recipe_templates.id", ondelete="RESTRICT"),
            nullable=False,
        ),
    )
    slot_id: UUID = Field(
        primary_key=True,
        sa_column=Column(
            UUIDType,
            ForeignKey("meal_slots.id", ondelete="RESTRICT"),
            nullable=False,
        ),
    )


class RecipeTemplateIngredientRow(SQLModel, table=True):
    """
    Ordered ingredient lines for template.
    Identity = (recipe_template_id, position). Duplicates by product allowed.
    """
    __tablename__ = "recipe_template_ingredients"

    recipe_template_id: UUID = Field(
        primary_key=True,
        sa_column=Column(
            UUIDType,
            ForeignKey("recipe_templates.id", ondelete="RESTRICT"),
            nullable=False,
        ),
    )
    position: int = Field(primary_key=True, ge=1)
    product_id: UUID = Field(
        sa_column=Column(
            UUIDType,
            ForeignKey("products.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    mass: Decimal = Field(sa_column=Column(NUMERIC_MASS, nullable=False))

    __table_args__ = (
        Index("ix_rti_recipe_template_position", "recipe_template_id", "position"),
        Index("ix_rti_product_recipe_template", "product_id", "recipe_template_id"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/recipe_templates/repository.py

from typing import Optional


class RecipeTemplateRepository:
    """
    - Computes normalized_name before writes (lower/trim/collapse spaces).
    - Full-replace semantics for ingredients: delete-by-parent, insert 1..N.
    - Allowed slots replaced atomically.
    - Duplicate-precheck in service; DB UNIQUE is guardrail (maps to internal error if hit).
    """

    def __init__(self, session):
        self._session = session

    # ---- Reads ----
    async def get_by_id(self, template_id: RecipeTemplateId) -> Optional[RecipeTemplate]: ...
    async def get_by_name(self, name: str) -> Optional[RecipeTemplate]: ...

    # ---- Writes ----
    async def create(self, template: RecipeTemplate) -> None: ...
    async def update(self, template: RecipeTemplate) -> None:
        """
        Replaces: name/notes, allowed_slot_ids, ingredients (positions normalized to 1..N).
        """
        ...

    async def delete(self, template_id: RecipeTemplateId) -> None:
        """
        Explicit order:
          1) delete allowed-slots rows
          2) delete ingredients
          3) delete template
        """
        ...

    # ---- Helpers (internal mapping/normalization) ----
    def _normalize_name(self, name: str) -> str: ...
    def _wrap_row(self, row: RecipeTemplateRow) -> RecipeTemplate: ...
    def _to_row(self, template: RecipeTemplate) -> RecipeTemplateRow: ...
```

### 2.4. Contents for `view_repository.py`

```python
# foodapp/features/recipe_templates/view_repository.py

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class TemplateSortingField(str, Enum):
    NAME = "name"  # normalized_name used internally


class SearchRecipeTemplatesQuery(BaseModel):
    name: Optional[str] = None
    ingredient_product_ids: list[ProductId] = Field(default_factory=list)
    allowed_slot_id: Optional[MealSlotId] = None
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: Optional[SortingQuery[TemplateSortingField]] = None


class RecipeTemplateViewRepository:
    """
    Implements fuzzy search + ranking + deterministic tie-breakers:

    Ranking strategy:
      1) direct substring (ILIKE) matches first
      2) then trigram similarity
      3) then ORDER BY normalized_name, id for stability

    AND-by-ingredients implemented with GROUP BY + HAVING COUNT(DISTINCT product_id)=N
    using index (product_id, template_id).
    """

    def __init__(self, session, products_repo):
        self._session = session
        self._products = products_repo  # for nutrient fetch (Python-side sum)

    async def search(self, query: SearchRecipeTemplatesQuery) -> Paginated[RecipeTemplateListItemView]:
        """
        Returns paginated list (core.Paginated) of RecipeTemplateListItemView.
        Nutrients computed in Python from bulk-fetched products.
        """
        ...

    async def get_detail(self, template_id: RecipeTemplateId) -> Optional[RecipeTemplateDetailView]:
        """
        Returns full detail with ordered ingredients and allowed_slot_ids.
        """
        ...
```

---

## Feature: `recipes`

### 2.1. Overview

Materialized recipes used in the eating plan. They have their own **ordered** list of ingredients (duplicates are allowed). The `source_recipe_template_id` (nullable) has an **ON DELETE SET NULL** constraint. Editing a recipe affects all plan entries that point to that `recipe_id` (until a "split" occurs).

### 2.2. Contents for `rows.py`

```python
# foodapp/features/recipes/rows.py


NUMERIC_MASS = Numeric(12, 3)


class RecipeRow(SQLModel, table=True):
    """
    DB row for Recipe AGGREGATE ROOT.
    Domain mapping: Recipe(id, source_recipe_template_id?, name, notes, ingredients)
    """
    __tablename__ = "recipes"

    id: UUID = Field(primary_key=True)
    source_recipe_template_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            UUIDType,
            ForeignKey("recipe_templates.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    name: str = Field(sa_column=Column(Text, nullable=False))
    notes: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))

    __table_args__ = (
        Index("ix_recipes_source_recipe_template_id", "source_recipe_template_id"),
    )


class RecipeIngredientRow(SQLModel, table=True):
    """
    Ordered ingredient lines for recipe.
    Identity = (recipe_id, position). Duplicates by product allowed.
    """
    __tablename__ = "recipe_ingredients"

    recipe_id: UUID = Field(
        primary_key=True,
        sa_column=Column(
            UUIDType,
            ForeignKey("recipes.id", ondelete="RESTRICT"),
            nullable=False,
        ),
    )
    position: int = Field(primary_key=True, ge=1)
    product_id: UUID = Field(
        sa_column=Column(
            UUIDType,
            ForeignKey("products.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    mass: Decimal = Field(sa_column=Column(NUMERIC_MASS, nullable=False))

    __table_args__ = (
        Index("ix_ri_recipe_position", "recipe_id", "position"),
        Index("ix_ri_product_recipe", "product_id", "recipe_id"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/recipes/repository.py


class RecipesRepository:
    """
    - Full-replace semantics for ingredients (normalize positions to 1..N).
    - Deep-copy helpers used by 'split' flow.
    """

    def __init__(self, session):
        self._session = session

    # ---- Reads ----
    async def get_by_id(self, recipe_id: RecipeId) -> Optional[Recipe]: ...

    # ---- Writes ----
    async def create(
        self,
        recipe_id: RecipeId,
        name: str,
        notes: Optional[str],
        ingredients: list[RecipeIngredient],
        source_recipe_template_id: Optional[RecipeTemplateId],
    ) -> Recipe:
        """
        Inserts recipe row + ordered ingredients within current transaction.
        Returns created domain Recipe.
        """
        ...

    async def edit(self, cmd: EditRecipeCommand) -> Recipe:
        """
        Updates fields and replaces ingredient lines when provided.
        """
        ...

    async def delete(self, recipe_id: RecipeId) -> None: ...

    # ---- Deep copy for 'split' ----
    async def clone(self, original_recipe_id: RecipeId) -> Recipe:
        """
        Reads original recipe (name, notes, ingredients), inserts new recipe+lines.
        """
        ...

    # ---- Mapping helpers ----
    def _wrap(self, row: RecipeRow, lines: list[RecipeIngredientRow]) -> Recipe: ...
```

### 2.4. Contents for `view_repository.py`

```python
# foodapp/features/recipes/view_repository.py

from typing import Optional


class RecipesViewRepository:
    def __init__(self, session, products_repo):
        self._session = session
        self._products = products_repo

    async def get_detail(self, recipe_id: RecipeId) -> Optional[RecipeDetailView]:
        """
        Loads recipe + lines, computes nutrients per-portion in Python.
        """
        ...
```

---

## Feature: `eating_plan`

### 2.1. Overview

Meal planning is done through per-user entries: `(date, slot_id, user_id) → (recipe_id, portion)`. A constraint is set: **UNIQUE(user_id, date, slot_id)**. Special operations include: `split` (a deep-copy of the recipe + repointing a single entry), `group delete` (first delete all entries, then the recipe), and orphan cleanup (after deleting an entry, if the recipe has no other references, the recipe is deleted).

### 2.2. Contents for `rows.py`

```python
# foodapp/features/eating_plan/rows.py


NUMERIC_PORTION = Numeric(5, 2)


class EatingPlanEntryRow(SQLModel, table=True):
    """
    DB row for EatingPlanEntry AGGREGATE ROOT.
    Domain mapping: EatingPlanEntry(id, date, slot_id, user_id, recipe_id, portion)
    """
    __tablename__ = "eating_plan_entries"

    id: UUID = Field(primary_key=True)
    date: date = Field(sa_column=Column(Date, nullable=False))
    slot_id: UUID = Field(
        sa_column=Column(
            UUIDType,
            ForeignKey("meal_slots.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    user_id: UUID = Field(
        sa_column=Column(
            UUIDType,
            ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    recipe_id: UUID = Field(
        sa_column=Column(
            UUIDType,
            ForeignKey("recipes.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    portion: Decimal = Field(sa_column=Column(NUMERIC_PORTION, nullable=False))

    __table_args__ = (
        UniqueConstraint("user_id", "date", "slot_id", name="uq_epe_user_date_slot"),
        Index("ix_epe_date_slot", "date", "slot_id"),
        Index("ix_epe_recipe", "recipe_id"),
        Index("ix_epe_user_date", "user_id", "date"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/eating_plan/repository.py

from typing import Optional


class EatingPlanRepository:
    """
    - Conflict on (user_id, date, slot_id) -> domain error (no overwrite).
    """

    def __init__(self, session, recipes_repo: RecipesRepository):
        self._session = session
        self._recipes = recipes_repo

    # ---- Basic CRUD ----
    async def get_by_id(self, entry_id: EatingPlanEntryId) -> Optional[EatingPlanEntry]: ...
    async def create(self, entry: EatingPlanEntry) -> None: ...
    async def update(self, entry: EatingPlanEntry) -> None: ...
    async def delete(self, entry_id: EatingPlanEntryId) -> None: ...

    # ---- Queries for planner ----
    async def list_entries_in_range(self, from_date: date, to_date: date) -> list[EatingPlanEntry]: ...
    async def list_entries_for_recipe(self, recipe_id: RecipeId) -> list[EatingPlanEntry]: ...
    async def list_entries_for_recipe_on_date_slot(self, recipe_id: RecipeId, target_date: date, slot_id: MealSlotId) -> list[EatingPlanEntry]: ...
```

### 2.4. Contents for `view_repository.py`

```python
# foodapp/features/eating_plan/view_repository.py

from typing import Optional


class EatingPlanViewRepository:
    """
    Assembles the planner view:
      - days from [from_date..to_date]
      - slots ordered by time_of_day
      - grouped meals per (date, slot_id, recipe_id)
      - participants per grouped meal (user_id, portion)
      - nutrients computed in Python from products (bulk fetch by recipe ingredients)
    """

    def __init__(self, session, products_repo, meal_slots_repo: MealSlotRepository):
        self._session = session
        self._products = products_repo
        self._slots = meal_slots_repo

    async def get_planner_view(self, q: GetEatingPlanViewQuery) -> EatingPlanView:
        """
        Steps:
          1) fetch all MealSlots (ordered by time_of_day)
          2) fetch entries in [from_date, to_date] with JOIN recipes (name)
          3) group by day/slot/recipe; build ParticipantView for each entry
          4) collect all product_ids for involved recipes -> bulk fetch products
          5) compute nutrients per group and/or per participant as needed
          6) ensure empty days/slots are present in result
        """
        ...
```

---

## Migrations & Indexing Notes (per feature)

> These sections are reflected in `__table_args__`, but especially for functional GIN indexes on `LOWER(unaccent(name))`, we recommend using Alembic migrations for full control over operators.

- **recipe_templates**:
  - `CREATE UNIQUE INDEX uq_recipe_templates_normalized_name ON recipe_templates(normalized_name);` (already handled by `unique=True`).
  - `CREATE INDEX ix_recipe_templates_norm_name_id ON recipe_templates(normalized_name, id);`
  - `CREATE INDEX ix_recipe_templates_name_trgm ON recipe_templates USING GIN (LOWER(unaccent(name)) gin_trgm_ops);`
  - `CREATE INDEX ix_rti_recipe_template_position ON recipe_template_ingredients(recipe_template_id, position);`
  - `CREATE INDEX ix_rti_product_recipe_template ON recipe_template_ingredients(product_id, recipe_template_id);`

- **recipes**:
  - `CREATE INDEX ix_recipes_source_recipe_template_id ON recipes(source_recipe_template_id);`
  - `CREATE INDEX ix_ri_recipe_position ON recipe_ingredients(recipe_id, position);`
  - `CREATE INDEX ix_ri_product_recipe ON recipe_ingredients(product_id, recipe_id);`

- **eating_plan_entries**:
  - `ALTER TABLE eating_plan_entries ADD CONSTRAINT uq_epe_user_date_slot UNIQUE (user_id, date, slot_id);`
  - `CREATE INDEX ix_epe_date_slot ON eating_plan_entries(date, slot_id);`
  - `CREATE INDEX ix_epe_recipe ON eating_plan_entries(recipe_id);`
  - `CREATE INDEX ix_epe_user_date ON eating_plan_entries(user_id, date);`

---

## Transaction Boundaries & UoW

- Each endpoint operates within a **single transaction** (UoW). Repositories do not open their own transactions but use the injected session.
- Multi-step operations (such as AddMeal\*, Split, GroupDelete, Orphan cleanup) execute all steps within a single UoW pass:
  - **AddMealFromTemplate / AddAdHocMeal**: create `Recipe` + insert N `EatingPlanEntry`.
  - **Split**: `recipes.deep_copy()` → update one `EatingPlanEntry`.
  - **GroupDelete**: delete entries by `recipe_id` → delete recipe.
  - **RemoveEntry**: delete entry → `list_entries_for_recipe()` → if empty → delete recipe.

---

## TypedUUID Mapping Guidelines

- **In the DB**: always `uuid.UUID`.
- **In the domain/DTO/services/repo-interfaces**: TypedUUID (`RecipeId`, `RecipeTemplateId`, `MealSlotId`, `EatingPlanEntryId`, `ProductId`, `UserId`).
- **Repositories**:
  - On write: `typed_id.uuid`.
  - On read: `TypedUUID(row.id)`.
  - The `normalized_name` field is calculated _exclusively_ in the repository (mirroring the logic in Products).

---

## Performance & Query Patterns

- Fuzzy search: `pg_trgm` + `unaccent`; scoring the match (substring/ILIKE first) + similarity.
- Deterministic ordering: `ORDER BY normalized_name, id` for stable pagination.
- Ingredient filter (AND): `GROUP BY template_id HAVING COUNT(DISTINCT product_id) = N`, supported by an index on `(product_id, template_id)`.
- Plan view: indexes on `date, slot_id` and `user_id, date` speed up ranges and UI scrolling; `recipe_id` is used for group deletion/summaries.

---

## Test Hints (structure)

- **Unit**: TypedUUID↔UUID mapping, name normalization, full replacement of lines with positions 1..N, uniqueness of `(user_id, date, slot_id)`, RESTRICT/SET NULL semantics.
- **API**: stable pagination (deterministic sort), fuzzy ranking, atomicity of Split/GroupDelete.
- **Property-based**: ingredient order generator, product duplicates, random date ranges.

---

> This document provides a complete implementation skeleton for the persistence layer. Developers should fill in the method bodies (`...`) according to the transactional rules, domain mapping, and the specified indexes and constraints.
