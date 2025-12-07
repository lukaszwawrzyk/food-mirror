"""Domain models for units of measurement."""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from pydantic import ConfigDict, Field


class UnitTypeId(TypedUUID):
    """Identifier for UnitType."""


class UnitType(BaseModel):
    """
    Global, stable unit category.

    These are pre-seeded and not user editable in the current MVP.
    """

    id: UnitTypeId
    name: str = Field(min_length=1)
    short_name: str = Field(min_length=1)


class ProductUnit(BaseModel):
    """
    Value object describing a concrete unit for a product.

    `unit_type_id` is optional to support the implicit gram unit where a dedicated
    UnitType row may not exist yet.
    """

    model_config = ConfigDict(frozen=True)

    unit_type_id: UnitTypeId | None = None
    grams_per_unit: Decimal = Field(gt=Decimal("0"))

    @staticmethod
    def gram() -> ProductUnit:
        return ProductUnit(unit_type_id=None, grams_per_unit=Decimal("1"))


class ProductAmount(BaseModel):
    """
    Snapshot of how much of a product is required in a specific unit.
    """

    model_config = ConfigDict(frozen=True)

    quantity: Decimal = Field(ge=Decimal("0"))
    unit: ProductUnit

    def to_grams(self) -> Decimal:
        return (self.quantity * self.unit.grams_per_unit).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    def __add__(self, other: ProductAmount) -> ProductAmount:
        if self.unit == other.unit:
            return ProductAmount(quantity=self.quantity + other.quantity, unit=self.unit)
        total_grams = self.to_grams() + other.to_grams()
        return ProductAmount.of_grams(total_grams)

    @staticmethod
    def of_grams(value: int | Decimal) -> ProductAmount:
        grams = Decimal(value)
        return ProductAmount(quantity=grams, unit=ProductUnit.gram())


__all__ = [
    "ProductAmount",
    "ProductUnit",
    "UnitType",
    "UnitTypeId",
]
