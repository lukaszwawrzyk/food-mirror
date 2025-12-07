# Domain Design: Units System

## 1. Overview

This document outlines the domain design for the new Units System. The implementation is broken down into two distinct features (bounded contexts): `units` and `products`.

1.  **`units`**: A new feature that introduces global, system-wide concepts. It defines the `UnitType` entity (e.g., "gram", "piece") and core, reusable Value Objects like `ProductUnit` and `ProductAmount` that are central to how quantities are represented across the application.
2.  **`products`**: This feature will be significantly modified. The `Product` aggregate will be enhanced to manage its own list of available units (`ProductUnit`) and assign default units for different contexts (e.g., shopping vs. cooking).

This document also outlines the necessary changes to existing features (`products`, `recipes`, and `shopping`) to integrate the new units system.

---

## Feature: `units`

### 2.1. Overview

The `units` feature establishes the foundational, cross-cutting domain models for the entire unit system. It manages the global `UnitType` entities, which are stable categories like "gram" or "piece." It also introduces `ProductUnit` and `ProductAmount`, which are reusable Value Objects designed to consistently represent a quantity of a product throughout the application (e.g., in recipes, shopping lists, pantry items).

### 2.2. Contents for `domain.py`

```python
# foodapp/features/units/domain.py

from decimal import Decimal
from pydantic import BaseModel, Field

from foodapp.core.domain.value_objects import TypedUUID


class UnitTypeId(TypedUUID):
    """Identifier for UnitType. VALUE OBJECT."""


class UnitType(BaseModel):
    """
    A global, stable category of a unit. ENTITY.
    These are pre-seeded and not user-editable in the MVP.
    Examples: "Gram", "Piece", "Can", "Package".
    """
    id: UnitTypeId
    name: str = Field(min_length=1)
    short_name: str = Field(min_length=1)

    # --- Business Rules/Invariants (enforced by Service) ---
    # - Name must be unique.
    # - Short name must be unique.


class ProductUnit(BaseModel):
    """
    Defines a specific, usable unit for a product, including its conversion to grams. VALUE OBJECT.
    It is used both to define available units for a product and to snapshot the unit
    properties in contexts like recipe ingredients, ensuring historical data integrity.
    """
    unit_type_id: UnitTypeId
    grams_per_unit: Decimal = Field(gt=0)

    class Config:
        frozen = True


class ProductAmount(BaseModel):
    """
    Represents a specific quantity of a product in a given unit. VALUE OBJECT.
    This composite VO is used across different contexts (recipes, shopping lists, etc.)
    to consistently represent "how much" of a product is needed.
    """
    quantity: Decimal = Field(ge=0)
    unit: ProductUnit

    class Config:
        frozen = True
```

### 2.5. Services and Repository Stubs (no implementation)

The following stubs define the service/repository surface to support units across features. Methods use direct parameters where simple, per architecture rules.

```python
# foodapp/features/units/repository.py

class UnitTypesRepository:
    async def list_all(self) -> list[UnitType]: ...

    async def get_by_id(self, unit_type_id: UnitTypeId) -> UnitType | None: ...
```

```python
# foodapp/features/units/service.py

class UnitTypesService:
    def __init__(self, repository: UnitTypesRepository) -> None: ...

    async def list_unit_types(self) -> list[UnitType]: ...

    async def get_unit_type(self, unit_type_id: UnitTypeId) -> UnitType | None: ...
```

### 2.3. API Layer (`api.py`)

A new endpoint will be created to allow the frontend to fetch all global `UnitType` definitions.

1.  **`GET /units/types`**:
    - **Response**: `Paginated[UnitType]`
    - **Logic**: Returns a list of all available `UnitType`s. The frontend is expected to call this endpoint on startup and cache the results. No additional view model is required because the domain representation already matches the API contract.

---

## 3. Integration Point Analysis

### 3.1. Feature: `products`

#### 3.1.1. Overview

The `Product` aggregate is the root for all unit configurations. The existing `create_product` and `update_product` endpoints will be modified to manage the product's `units` property. This ensures that any changes to a product's units are atomic and validated with the aggregate.

#### 3.1.2. Domain Layer (`domain.py`)

The `Product` and `ProductUnits` domain models will be implemented as previously designed, with the `ProductUnits` value object attached to the `Product` aggregate.

#### 3.1.3. API Layer (`dtos.py`)

1.  **`CreateProductRequest`**:
    - **Change**: Add a new field: `units: ProductUnits = ProductUnits()`.
    - **Logic**: The `to_command()` method will pass the `units` object to the `CreateProductCommand`, defaulting to an empty aggregate when the client does not provide custom units.

2.  **`UpdateProductRequest`**:
    - **Change**: Keep `units` optional so partial updates can omit it, but disallow `null` values by normalizing to an empty aggregate in the service layer.
    - **Logic**: The `to_command()` method will be updated to include `units` in the fields dictionary if it is present in the request.

#### 3.1.4. Views Layer (`views.py`)

1.  **`ProductView`**:
    - **Change**: Add a new field: `units: ProductUnits` (domain object exposed as-is).
    - **Logic**: The `from_domain()` method will map `product.units` directly. The frontend will fetch all `UnitType`s via `GET /units/types`, cache them, and use `unit_type_id` from `ProductUnits` entries to assemble display names.

#### 3.1.5. Views Exposure Note

No dedicated view models are required for units. Expose the domain `ProductUnits` in `ProductView`. The client composes display labels using cached `UnitType` data.

#### 3.1.6. Services and Repository Stubs (Products)

Unit configuration remains inside the `Product` aggregate. The frontend edits the whole `Product` (including `units`) and submits via a single update. The service enforces invariants atomically.

```python
# foodapp/features/products/service.py

class ProductsService:
    async def create_product(self, command: CreateProductCommand) -> Product: ...

    async def update_product(self, command: UpdateProductCommand) -> Product: ...

    async def get_product(self, product_id: ProductId) -> Product: ...
```

```python
# foodapp/features/products/repositories/products_repository.py

class ProductsRepository:
    async def create_product(
        self,
        name: str,
        category_id: ProductCategoryId | None,
        nutrients: Nutrients,
        units: ProductUnits | None,
    ) -> Product: ...

    async def update_product(self, product: Product) -> Product | None: ...

    async def get_product(self, product_id: ProductId) -> Product | None: ...
```

### 3.2. Feature: `recipes`

#### 3.2.1. Overview

The `RecipeIngredient` will be updated to use the new `ProductAmount` value object instead of the legacy `Mass` object. This captures the quantity, unit type, and grams-per-unit conversion at the moment the ingredient is added, preserving historical accuracy.

#### 3.2.2. Domain Layer (`domain.py`)

1.  **`RecipeIngredient`**:
    - **Change**: Replace the `mass: Mass` field with `amount: ProductAmount`.
    - **Impact**: This makes the ingredient's unit definition explicit and self-contained.

#### 3.2.3. API Layer (`dtos.py`)

1.  **`EditRecipeRequest`**:
    - The existing `ingredients: list[RecipeIngredient] | None` field will now expect the new `RecipeIngredient` structure (containing `product_id` and `amount: ProductAmount`). The API will implicitly support the new structure.

#### 3.2.4. Services (helper stubs)

While `EditRecipeCommand` remains the primary entry for edits, the following helper methods clarify how the new `ProductAmount` is used when adding/updating ingredients. Implementations should delegate to repository `edit` operations by composing an appropriate command.

```python
# foodapp/features/recipes/service.py

class RecipesService:
    async def add_ingredient(
        self,
        recipe_id: RecipeId,
        product_id: ProductId,
        quantity: Decimal,
        unit_type_id: UnitTypeId | None,
        grams_per_unit: Decimal,
    ) -> Recipe: ...

    async def update_ingredient(
        self,
        recipe_id: RecipeId,
        ingredient_id: RecipeIngredientId,
        quantity: Decimal,
        unit_type_id: UnitTypeId | None,
        grams_per_unit: Decimal,
    ) -> Recipe: ...
```

### 3.3. Feature: `shopping`

#### 3.3.1. Overview

The shopping list generation logic will be enhanced to use the new units system. The primary goal is to aggregate the total required grams for each product and then convert this total into the product's default "shopping" unit, if one is defined.

#### 3.3.2. Domain Layer (`service.py`)

1.  **`ShoppingListService` / `ShoppingList` domain model**:
    - **Current Logic**: The `ShoppingList.create` method aggregates `eating_plan_ingredients` (which are currently based on `Mass`).
    - **New Logic**: The aggregation logic will be updated to handle the new `ProductAmount` on each `RecipeIngredient`.
      1.  For each ingredient, calculate the total grams (`amount.quantity * amount.unit.grams_per_unit`).
      2.  Sum the total grams required for each unique `ProductId`.
      3.  After aggregation, for each product, retrieve its `Product` domain model.
      4.  Check if a default unit for the `SHOPPING` scope is defined in `product.units.defaults`.
      5.  **If a default unit exists**: Divide the total grams by the default unit's `grams_per_unit` to get the final quantity (e.g., `480g / 160g/piece = 3 pieces`). The shopping list item should store this `ProductAmount`.
      6.  **If no default unit exists**: The shopping list item should be represented in grams, using a "Gram" `ProductUnit` (where `grams_per_unit` is 1.0).

#### 3.3.3. Design Decision: Domain Service for Shopping List Generation

The logic for generating the shopping list will be encapsulated in a stateless domain service (e.g., `ShoppingListCalculator`) rather than a `ViewRepository`. This decision is based on the following principles:

- **Complex Business Logic**: Shopping list generation is not a simple data projection. It's a complex business process that involves:
  1.  Aggregating ingredient quantities from an `EatingPlan`.
  2.  Fetching `Product` data to access unit conversion rules.
  3.  Applying specific business logic to convert aggregated grams into the appropriate default shopping unit for each product.
  4.  Handling cases where no default unit is specified.

- **Separation of Concerns**: A `ViewRepository`'s primary role is to assemble data for read-models, often involving simple joins and transformations. A domain service, however, is designed to orchestrate operations and contain business logic that doesn't naturally fit within a single aggregate.

- **The "Calculator" Pattern**: The `ShoppingListCalculator` will follow a "calculator" pattern. It will be a stateless service that receives all necessary data as input (e.g., from the `EatingPlan` and `Product` repositories) and returns a calculated result (the `ShoppingList`) without persisting any state itself. This makes the logic easy to test and reason about in isolation.

##### 3.3.4. Services and Repository Stubs (Shopping)

```python
# foodapp/features/shopping/service_calculator.py

class ShoppingListCalculator:
    def __init__(
        self,
        ingredients_repository: EatingPlanIngredientsRepository,
        products_repository: ProductsRepository,
    ) -> None: ...

    async def calculate(
        self,
        date_range: DateRange,
    ) -> ShoppingList: ...
```

```python
# foodapp/features/shopping/service.py

class ShoppingListService:
    async def create_shopping_list(self, command: CreateShoppingListCommand) -> None: ...

    async def add_item(self, id: ShoppingListItemId, quantity: Decimal) -> None: ...

    async def change_item_amount(self, id: ShoppingListItemId, quantity: Decimal) -> None: ...

    async def reset_item_amount(self, item_id: ShoppingListItemId) -> None: ...

    async def remove_item(self, item_id: ShoppingListItemId) -> None: ...

    async def change_item_bought_status(self, id: ShoppingListItemId, is_bought: bool) -> None: ...

    async def change_uncatalogued_item_name(self, old_name: str, new_name: str) -> None: ...

    async def reset_shopping_list(self) -> None: ...

    async def delete_shopping_list(self) -> None: ...

    async def get_unpurchased_items(self) -> list[ShoppingListItem]: ...
```

The calculator is invoked by `ShoppingListService.create_shopping_list` to compute aggregated amounts using `ProductAmount` and product defaults before persisting modifications.

---

## 4. Use Case Coverage and Service/Repository Mapping

- **US-001: Define Custom Units for a Product**
  - **Services**:
    - `ProductsService.update_product(UpdateProductCommand(..., units=ProductUnits))` to add/remove units and set defaults in one atomic operation
  - **Repositories**:
    - `ProductsRepository.update_product(product)` after service validates invariants
  - **Supporting**:
    - `UnitTypesService.get_unit_type(unit_type_id)` for validation (if needed)

- **US-002: Use Custom Units in Recipes**
  - **Services**:
    - `RecipesService.add_ingredient(recipe_id, product_id, quantity, unit_type_id | None, grams_per_unit)`
    - `RecipesService.update_ingredient(recipe_id, ingredient_id, quantity, unit_type_id | None, grams_per_unit)`
  - **Repositories**:
    - `RecipesRepository.edit(cmd)` (command composes new `RecipeIngredient` with `ProductAmount`)
  - **Supporting**:
    - `ProductView.units` exposes `ProductUnits` for UI selection; `UnitTypesService.list_unit_types()` for labels

- **US-003: Shopping List Shows Default Shopping Units**
  - **Services**:
    - `ShoppingListCalculator.calculate(date_range)` to aggregate grams and convert to default shopping units
    - `ShoppingListService.create_shopping_list(command)` delegates to calculator and persists modifications
  - **Repositories**:
    - `EatingPlanIngredientsRepository.calculate_ingredients(date_range)`
    - `ProductsRepository.get_product(product_id)` for defaults and unit conversions
    - `ShoppingListModificationsRepository.save(modifications)`

- **US-004: Handle Missing Default Shopping Unit**
  - **Services**:
    - `ShoppingListCalculator.calculate(date_range)` falls back to grams with a synthetic `ProductUnit(grams_per_unit=1)` when `SHOPPING` default is absent
  - **Repositories**:
    - Same as US-003

- **US-005: Migrate Existing Data to New System**
  - **Services**:
    - `RecipesService.update_ingredient(...)` used by migration script to rewrite legacy ingredients into `ProductAmount` with `unit_type_id=None`, `grams_per_unit=1`
  - **Repositories**:
    - `RecipesRepository.edit(cmd)` for batch updates

All use cases are covered by the service methods above. Repositories remain aggregate-focused; complex operations are orchestrated in services. Single-argument commands/queries are avoided in new methods by accepting explicit parameters.
