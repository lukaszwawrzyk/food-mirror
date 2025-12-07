from __future__ import annotations

from foodapp.features.units.domain import UnitType, UnitTypeId
from foodapp.features.units.rows import UnitTypeRow
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class UnitTypesRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_all(self) -> list[UnitType]:
        stmt = select(UnitTypeRow).order_by(UnitTypeRow.name.asc())
        rows = (await self._session.execute(stmt)).scalars().all()
        return [
            UnitType(
                id=UnitTypeId(row.id),
                name=row.name,
                short_name=row.short_name,
            )
            for row in rows
        ]

    async def get_by_id(self, unit_type_id: UnitTypeId) -> UnitType | None:
        row = await self._session.get(UnitTypeRow, unit_type_id.uuid)
        if row is None:
            return None
        return UnitType(
            id=UnitTypeId(row.id),
            name=row.name,
            short_name=row.short_name,
        )


__all__ = ["UnitTypesRepository"]
