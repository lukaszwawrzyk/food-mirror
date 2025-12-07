# Persistence Layer: Units System Integration

## 1. Overview

This document specifies the persistence strategy for introducing a flexible units system across the `units`, `products`, `recipes`, and `shopping` features. It defines database schemas, repository interfaces, and view repositories following Clean Architecture and DDD rules:

- Domain speaks TypedUUID and value objects.
- Persistence uses raw UUID and JSONB where appropriate.
- Repositories map domain ⇄ rows and enforce transaction boundaries per aggregate operation.
- View repositories provide frontend-optimized models; complex business logic (e.g., shopping list calculation) resides in domain services.

---

## Feature: `units`

### 2.1. Overview

Global `UnitType` entities are stored in a dedicated table and seeded in code with deterministic UUIDs. They are read-only in MVP. The API returns the domain `UnitType` objects directly in a paginated list for the frontend.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/units/rows.py
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import Column, String, UniqueConstraint, Index
from sqlmodel import SQLModel, Field


class UnitTypeRow(SQLModel, table=True):
    """
    Global unit type entity (read-only in MVP).
    Maps to domain UnitType (TypedUUID mapping handled in repository).
    """
    __tablename__ = "unit_types"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(128), nullable=False))
    short_name: str = Field(sa_column=Column(String(32), nullable=False))

    __table_args__ = (
        # Optional uniqueness for MVP – enforced in service; can be activated post-MVP
        # UniqueConstraint("name", name="uq_unit_types_name"),
        # UniqueConstraint("short_name", name="uq_unit_types_short_name"),
        Index("ix_unit_types_name", "name"),
        Index("ix_unit_types_short_name", "short_name"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/units/repository.py
from __future__ import annotations

from typing import Optional

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlalchemy import select

from foodapp.features.units.domain import UnitType, UnitTypeId
from foodapp.features.units.rows import UnitTypeRow


class UnitTypesRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_all(self) -> list[UnitType]:
        result = await self._session.execute(select(UnitTypeRow))
        rows = list(result.scalars().all())
        return [
            UnitType(id=UnitTypeId(row.id), name=row.name, short_name=row.short_name)
            for row in rows
        ]

```

---

## Feature: `products`

### 2.1. Overview

`Product` persists unit configuration as JSONB on the `products` table. Updates replace the entire `units` document atomically after domain validation. No JSONB indexing in MVP. JSON schema - or actually - schema that matches whatever is in Domain - don't additionally map it, it is just json.

```json
{
  "all_units": [{ "unit_type_id": "UUID", "grams_per_unit": "NUMERIC(14,2)" }],
  "defaults": [
    {
      "scope": "COOKING|SHOPPING",
      "unit": { "unit_type_id": "UUID", "grams_per_unit": "NUMERIC(14,2)" }
    }
  ]
}
```

Repository delta:

- Add a batch fetch method to support shopping calculation efficiently:
  - get_products(product_ids: list[ProductId]) → list[Product]
  - No other repository methods change as part of this refactor.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/products/rows.py
from __future__ import annotations

import uuid
from typing import Optional

from sqlalchemy import Column, ForeignKey, Index, CheckConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import SQLModel, Field


class ProductRow(SQLModel, table=True):
    """
    Product aggregate row.
    Only relevant fields for units system are shown; other columns omitted.
    """
    __tablename__ = "products"

    id: uuid.UUID = Field(primary_key=True)
    # ... other existing product columns ...

    # Full units configuration as JSONB; validated in domain/service but mapped to domain in repository
    units: Optional[dict] = Field(
        default=None,
        sa_column=Column(JSONB, nullable=True)  # PostgreSQL JSONB
    )

    __table_args__ = (
        Index("ix_products_id", "id"),
        # No constraints on JSON content in MVP (validated in service)
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/products/repository.py
from __future__ import annotations

import uuid
from typing import Optional

from sqlmodel.ext.asyncio.session import AsyncSession
from sqlalchemy import select

from foodapp.features.products.domain import Product, ProductId, ProductUnits
from foodapp.features.products.repositories.products_repository import (
    ProductsRepository as ProductsRepositoryInterface,  # interface location per project rules
)
from foodapp.features.products.rows import ProductRow

# Try to use pydantic for serialization to json instead of compelx logic
def _units_domain_to_json(units: Optional[ProductUnits]) -> Optional[dict]:
    if units is None:
        return None
    return {
        "all_units": [
            {
                "unit_type_id": u.unit_type_id.uuid,
                "grams_per_unit": str(u.grams_per_unit),
            }
            for u in units.all_units
        ],
        "defaults": [
            {
                "scope": d.scope.value,  # "COOKING" | "SHOPPING"
                "unit": {
                    "unit_type_id": d.unit.unit_type_id.uuid,
                    "grams_per_unit": str(d.unit.grams_per_unit),
                },
            }
            for d in units.defaults
        ],
    }

# Use might need tome extra mapping if pydantic can't handle UUID to TypedUUIDs conversions
def _units_json_to_domain(data: Optional[dict]) -> Optional[ProductUnits]:
    if data is None:
        return None
    # Construct ProductUnits from JSON (ensuring Decimal quantization in service/repo)
    from decimal import Decimal
    from foodapp.features.units.domain import UnitTypeId, ProductUnit
    from foodapp.features.products.domain import DefaultUnitAssignment, UnitDefaultScope, ProductUnits as PU

    all_units = [
        ProductUnit(
            unit_type_id=UnitTypeId(uuid.UUID(x["unit_type_id"]))
            if not isinstance(x["unit_type_id"], uuid.UUID)
            else UnitTypeId(x["unit_type_id"]),
            grams_per_unit=Decimal(str(x["grams_per_unit"])),
        )
        for x in data.get("all_units", [])
    ]
    defaults = []
    for item in data.get("defaults", []):
        scope = UnitDefaultScope(item["scope"])
        unit_data = item["unit"]
        unit = ProductUnit(
            unit_type_id=UnitTypeId(uuid.UUID(unit_data["unit_type_id"]))
            if not isinstance(unit_data["unit_type_id"], uuid.UUID)
            else UnitTypeId(unit_data["unit_type_id"]),
            grams_per_unit=Decimal(str(unit_data["grams_per_unit"])),
        )
        defaults.append(DefaultUnitAssignment(scope=scope, unit=unit))
    return PU(all_units=all_units, defaults=defaults)


class ProductsRepository(ProductsRepositoryInterface):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_product(self, product_id: ProductId) -> Optional[Product]:
        row = await self._session.get(ProductRow, product_id.uuid)
        if row is None:
            return None

        units = _units_json_to_domain(row.units)

        # Map all product fields (omitted here) and include units
        return Product(
            id=product_id,
            # ... other fields ...
            units=units,
        )

    async def create_product(
        self,
        name: str,
        category_id,
        nutrients,
        units: Optional[ProductUnits],
    ) -> Product:
        # Domain validations are performed in service prior to persistence
        row = ProductRow(
            id=uuid.uuid4(),
            # ... other fields ...
            units=_units_domain_to_json(units),
        )
        self._session.add(row)
        await self._session.commit()
        await self._session.refresh(row)
        return await self.get_product(ProductId(row.id))

    async def update_product(self, product: Product) -> Optional[Product]:
        # Single-transaction replace-all for units JSON
        row = await self._session.get(ProductRow, product.id.uuid)
        if row is None:
            return None

        row.units = _units_domain_to_json(product.units)
        # ... update other fields from domain ...

        await self._session.commit()
        return await self.get_product(product.id)
```

--

## Feature: `recipes`

### 2.1. Overview

`RecipeIngredient` snapshots the chosen unit by value using three columns:

- `quantity` NUMERIC(14,2) NOT NULL, >= 0
- `unit_type_id` UUID NULL (FK → `unit_types.id`), NULL indicates grams
- `grams_per_unit` NUMERIC(14,2) NOT NULL, > 0

No denormalized `total_grams`; compute as `quantity * grams_per_unit` in queries or service.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/recipes/rows.py
from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Optional

from sqlalchemy import Column, ForeignKey, Index, CheckConstraint, Numeric
from sqlmodel import SQLModel, Field


class RecipeRow(SQLModel, table=True):
    """
    Recipe aggregate root (minimal fields shown).
    """
    __tablename__ = "recipes"

    id: uuid.UUID = Field(primary_key=True)
    # ... other columns ...

    __table_args__ = (Index("ix_recipes_id", "id"),)


class RecipeIngredientRow(SQLModel, table=True):
    """
    Ingredient snapshot with ProductAmount by-value fields.
    """
    __tablename__ = "recipe_ingredients"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)

    recipe_id: uuid.UUID = Field(
        sa_column=Column(ForeignKey("recipes.id", ondelete="CASCADE"), nullable=False)
    )
    product_id: uuid.UUID = Field(nullable=False)  # FK to products.id if available in schema

    # Snapshot of ProductAmount
    quantity: Decimal = Field(
        sa_column=Column(Numeric(14, 2), nullable=False)
    )
    unit_type_id: Optional[uuid.UUID] = Field(
        default=None,
        sa_column=Column(ForeignKey("unit_types.id", ondelete="RESTRICT"), nullable=True),
    )
    grams_per_unit: Decimal = Field(
        sa_column=Column(Numeric(14, 2), nullable=False)
    )

    __table_args__ = (
        CheckConstraint("quantity >= 0", name="ck_recipe_ingredients_quantity_nonnegative"),
        CheckConstraint("grams_per_unit > 0", name="ck_recipe_ingredients_gpu_positive"),
        Index("ix_recipe_ingredients_recipe_id", "recipe_id"),
        Index("ix_recipe_ingredients_product_id", "product_id"),
    )
```

### 2.3. Contents for `repository.py`

```python
# foodapp/features/recipes/repository.py
from __future__ import annotations

from decimal import Decimal
from typing import Optional, Iterable

from sqlalchemy import select, delete
from sqlmodel.ext.asyncio.session import AsyncSession

from foodapp.features.recipes.domain import (
    Recipe,
    RecipeId,
    RecipeIngredient,
    RecipeIngredientId,
)
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from foodapp.features.recipes.rows import RecipeRow, RecipeIngredientRow
from foodapp.features.products.domain import ProductId


class RecipesRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_recipe(self, recipe_id: RecipeId) -> Optional[Recipe]:
        recipe_row = await self._session.get(RecipeRow, recipe_id.uuid)
        if recipe_row is None:
            return None

        ing_rows = list(
            (await self._session.execute(
                select(RecipeIngredientRow).where(RecipeIngredientRow.recipe_id == recipe_id.uuid)
            )).scalars().all()
        )
        ingredients: list[RecipeIngredient] = []
        for r in ing_rows:
            unit = ProductUnit(
                unit_type_id=UnitTypeId(r.unit_type_id) if r.unit_type_id else None,  # type: ignore[arg-type]
                grams_per_unit=Decimal(str(r.grams_per_unit)),
            )
            amount = ProductAmount(quantity=Decimal(str(r.quantity)), unit=unit)
            ingredients.append(
                RecipeIngredient(
                    id=RecipeIngredientId(r.id),
                    product_id=ProductId(r.product_id),
                    amount=amount,
                )
            )

        return Recipe(
            id=recipe_id,
            # ... other fields ...
            ingredients=ingredients,
        )

    async def replace_ingredients(
        self,
        recipe_id: RecipeId,
        ingredients: list[RecipeIngredient],
    ) -> None:
        # Replace-all in a single transaction
        await self._session.execute(
            delete(RecipeIngredientRow).where(RecipeIngredientRow.recipe_id == recipe_id.uuid)
        )
        for ing in ingredients:
            row = RecipeIngredientRow(
                recipe_id=recipe_id.uuid,
                product_id=ing.product_id.uuid,
                quantity=ing.amount.quantity.quantize(Decimal("0.01")),
                unit_type_id=(ing.amount.unit.unit_type_id.uuid if ing.amount.unit.unit_type_id else None),
                grams_per_unit=ing.amount.unit.grams_per_unit.quantize(Decimal("0.01")),
            )
            self._session.add(row)
        await self._session.commit()
```

## Feature: `shopping`

### 2.1. Overview

Shopping list items are computed on the fly from the eating plan and product defaults. Only user modifications are persisted (CQRS-like). We will extend persisted modifications to capture ProductAmount fields (quantity, unit_type_id, grams_per_unit) for overrides and ad‑hoc items; no snapshot table of final items is introduced.

### 2.2. Contents for `rows.py`

```python
# foodapp/features/shopping/rows.py
from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import (
    DECIMAL,
    TEXT,
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    Index,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel


class ShoppingListRow(SQLModel, table=True):
    """
    Parent row anchoring a shopping list for a date range.
    Items are computed dynamically; only modifications are stored.
    """
    __tablename__ = "shopping_lists"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    start_date: date = Field(sa_column=Column(Date, nullable=False))
    end_date: date = Field(sa_column=Column(Date, nullable=False))

    __table_args__ = (
        UniqueConstraint("start_date", "end_date", name="uq_shopping_list_date_range"),
        Index("ix_shopping_lists_end_date", "end_date"),
    )


class ShoppingListItemChangeRow(SQLModel, table=True):
    """
    Stores only user modifications (delta) relative to calculated list.
    Extended to capture ProductAmount fields for overrides/ad‑hoc items.
    """
    __tablename__ = "shopping_list_item_changes"

    id: UUID = Field(default_factory=uuid4, primary_key=True)

    shopping_list_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True), ForeignKey("shopping_lists.id", ondelete="RESTRICT"), nullable=False, index=True
        )
    )

    # Exactly one of the two identifiers is set
    product_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("products.id", ondelete="SET NULL"), nullable=True),
    )
    raw_text: Optional[str] = Field(sa_column=Column(TEXT, nullable=True))

    # User override amount (quantity in chosen unit)
    user_quantity: Optional[Decimal] = Field(default=None, sa_column=Column(DECIMAL(14, 2), nullable=True))

    # ProductAmount snapshot fields saved only for the modification
    unit_type_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("unit_types.id", ondelete="RESTRICT"), nullable=True),
    )
    grams_per_unit: Optional[Decimal] = Field(default=None, sa_column=Column(DECIMAL(14, 2), nullable=True))

    is_bought: bool = Field(default=False, nullable=False)
    is_removed: bool = Field(default=False, nullable=False)

    __table_args__ = (
        UniqueConstraint("shopping_list_id", "product_id", name="uq_shopping_list_item_product"),
        UniqueConstraint("shopping_list_id", "raw_text", name="uq_shopping_list_item_raw_text"),
        CheckConstraint(
            "(product_id IS NULL) != (raw_text IS NULL)",
            name="ck_shopping_list_item_changes_identifier_type",
        ),
    )
```

### 2.3. Repository

No interface changes. Existing `ShoppingListModificationsRepository` remains; units work only extends persisted row fields (see `rows.py` above).

### 2.4. Contents for `view_repository.py`

Intentionally omitted here. The feature already has a view repository assembling the final shopping list by merging calculated items with persisted modifications; no additional view repositories are introduced by the units work.

---

## Cross-Feature: Inputs for `ShoppingListCalculator`

### 2.1. Overview

The calculator aggregates ingredient amounts from an eating plan and converts per-product totals to default shopping units. It requires:

- `EatingPlanIngredientsRepository.calculate_ingredients(date_range)` → list of (product_id, ProductAmount) per recipe occurrence.
- `ProductsRepository.get_products(product_ids)` → to access the `ProductUnits.defaults`.
- `ShoppingListModificationsRepository.save(...)` → to persist user modifications (no item snapshots).

### 2.2. Contents for `repository.py` (supporting inputs)

```python
# foodapp/features/planning/repository_eating_plan.py
from __future__ import annotations

from typing import Iterable
from sqlmodel.ext.asyncio.session import AsyncSession

from foodapp.core.date_range import DateRange
from foodapp.features.units.domain import ProductAmount
from foodapp.features.products.domain import ProductId


class EatingPlanIngredientsRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def calculate_ingredients(self, date_range: DateRange) -> list[tuple[ProductId, ProductAmount]]:
        """
        Returns flattened per-occurrence ingredient amounts for the date range.
        Implementation joins plan → recipes → recipe_ingredients and maps snapshot fields.
        """
        # Implementation detail left to feature; schema dependent.
        ...
```

---

## Database and Mapping Notes

- TypedUUID is stored as native `uuid` in all tables; mapping to/from domain TypedUUID occurs in repositories.
- `quantity` and `grams_per_unit` are `NUMERIC(14,2)`; repositories quantize to 2 decimals consistently.
- Foreign keys:
  - `recipe_ingredients.unit_type_id` → `unit_types.id` (RESTRICT)
  - `shopping_list_item_changes.unit_type_id` → `unit_types.id` (RESTRICT)
  - `recipe_ingredients.recipe_id` → `recipes.id` (CASCADE)
  - `shopping_list_item_changes.shopping_list_id` → `shopping_lists.id` (RESTRICT)
- Indexes:
  - `recipe_ingredients(recipe_id)`, `recipe_ingredients(product_id)`
  - `shopping_list_item_changes(shopping_list_id)`
  - Lightweight indexes on `unit_types.name`, `unit_types.short_name`
- No JSONB indexes on `products.units` in MVP.
- No DB-enforced uniqueness for product units JSON; invariants enforced in domain/service.
- Seeding `unit_types` with deterministic UUIDs occurs in code during app startup (idempotent).
