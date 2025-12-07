from __future__ import annotations

from decimal import Decimal
from enum import Enum
from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.storage_locations.domain import StorageLocationId
from foodapp.features.units.domain import ProductUnit
from pydantic import ConfigDict, Field, model_validator


class ProductId(TypedUUID):
    pass


class Nutrients(BaseModel):
    kcal: int = Field(ge=0)
    protein: Decimal = Field(ge=0)
    fat: Decimal = Field(ge=0)
    carbs: Decimal = Field(ge=0)


class UnitDefaultScope(str, Enum):
    COOKING = "COOKING"
    SHOPPING = "SHOPPING"


class DefaultUnitAssignment(BaseModel):
    model_config = ConfigDict(frozen=True)

    scope: UnitDefaultScope
    unit: ProductUnit


class ProductUnits(BaseModel):
    """
    Local aggregate for product-specific units.

    Contains available units (`all_units`) and default assignments for contexts.
    """

    all_units: list[ProductUnit] = Field(default_factory=list)
    defaults: list[DefaultUnitAssignment] = Field(default_factory=list)

    @model_validator(mode="after")
    def _validate_units(self) -> ProductUnits:
        seen_units: set[tuple[Optional[str], Decimal]] = set()
        for unit in self.all_units:
            key = (str(unit.unit_type_id) if unit.unit_type_id else None, unit.grams_per_unit)
            if key in seen_units:
                raise ValueError("Product unit duplicates are not allowed")
            seen_units.add(key)

        seen_scopes: set[UnitDefaultScope] = set()
        for assignment in self.defaults:
            if assignment.scope in seen_scopes:
                raise ValueError(f"Default for {assignment.scope} already defined")
            seen_scopes.add(assignment.scope)

            key = (
                str(assignment.unit.unit_type_id) if assignment.unit.unit_type_id else None,
                assignment.unit.grams_per_unit,
            )
            if key not in seen_units:
                raise ValueError("Default unit must reference a unit from all_units")
        return self

    def get_default(self, scope: UnitDefaultScope) -> ProductUnit | None:
        for assignment in self.defaults:
            if assignment.scope == scope:
                return assignment.unit
        return None


class Product(BaseModel):
    id: ProductId
    name: str
    category_id: Optional[ProductCategoryId] = None
    nutrients: Nutrients
    is_archived: bool
    units: ProductUnits = Field(default_factory=ProductUnits)
    storage_location_id_override: Optional[StorageLocationId] = None


__all__ = [
    "DefaultUnitAssignment",
    "Nutrients",
    "Product",
    "ProductId",
    "ProductCategoryId",
    "ProductUnits",
    "UnitDefaultScope",
]
