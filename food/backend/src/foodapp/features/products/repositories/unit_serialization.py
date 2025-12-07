from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID

from foodapp.features.products.domain import (
    DefaultUnitAssignment,
    ProductUnits,
    UnitDefaultScope,
)
from foodapp.features.units.domain import ProductUnit, UnitTypeId


def _to_unit_type_id(raw_value: UUID | str | None) -> UnitTypeId | None:
    if raw_value is None:
        return None
    if isinstance(raw_value, UUID):
        return UnitTypeId(raw_value)
    return UnitTypeId(UUID(raw_value))


def units_domain_to_json(units: ProductUnits) -> Optional[dict]:
    if not units.all_units and not units.defaults:
        return None
    return {
        "all_units": [
            {
                "unit_type_id": str(unit.unit_type_id.uuid) if unit.unit_type_id else None,
                "grams_per_unit": str(unit.grams_per_unit),
            }
            for unit in units.all_units
        ],
        "defaults": [
            {
                "scope": assignment.scope.value,
                "unit": {
                    "unit_type_id": str(assignment.unit.unit_type_id.uuid) if assignment.unit.unit_type_id else None,
                    "grams_per_unit": str(assignment.unit.grams_per_unit),
                },
            }
            for assignment in units.defaults
        ],
    }


def units_json_to_domain(data: Optional[dict]) -> ProductUnits:
    if data is None:
        return ProductUnits()

    all_units: list[ProductUnit] = []
    for item in data.get("all_units", []):
        all_units.append(
            ProductUnit(
                unit_type_id=_to_unit_type_id(item.get("unit_type_id")),
                grams_per_unit=Decimal(str(item.get("grams_per_unit", "0"))),
            )
        )

    defaults: list[DefaultUnitAssignment] = []
    for item in data.get("defaults", []):
        unit_data = item.get("unit", {})
        defaults.append(
            DefaultUnitAssignment(
                scope=UnitDefaultScope(item["scope"]),
                unit=ProductUnit(
                    unit_type_id=_to_unit_type_id(unit_data.get("unit_type_id")),
                    grams_per_unit=Decimal(str(unit_data.get("grams_per_unit", "0"))),
                ),
            )
        )

    return ProductUnits(all_units=all_units, defaults=defaults)


__all__ = ["units_domain_to_json", "units_json_to_domain"]
