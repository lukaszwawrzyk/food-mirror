from __future__ import annotations

from foodapp.features.units.repository import UnitTypesRepository
from foodapp.features.units.service import UnitTypesService
from sqlalchemy.ext.asyncio import AsyncSession


class UnitsApi:
    def __init__(self, session: AsyncSession) -> None:
        repository = UnitTypesRepository(session)
        self.unit_types_service = UnitTypesService(repository)


__all__ = ["UnitsApi"]
