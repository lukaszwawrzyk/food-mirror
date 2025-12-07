from __future__ import annotations

from foodapp.features.units.domain import UnitType, UnitTypeId
from foodapp.features.units.repository import UnitTypesRepository


class UnitTypesService:
    def __init__(self, repository: UnitTypesRepository) -> None:
        self._repository = repository

    async def list_unit_types(self) -> list[UnitType]:
        return await self._repository.list_all()

    async def get_unit_type(self, unit_type_id: UnitTypeId) -> UnitType | None:
        return await self._repository.get_by_id(unit_type_id)


__all__ = ["UnitTypesService"]
