from __future__ import annotations

from datetime import time
from typing import Optional

from foodapp.features.meal_slots.domain import MealSlot, MealSlotId
from foodapp.features.meal_slots.exceptions import MealSlotDeleteConflictError
from foodapp.features.meal_slots.rows import MealSlotRow
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class MealSlotRepository:
    """Repository managing meal slot persistence."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, slot_id: MealSlotId) -> Optional[MealSlot]:
        stmt = select(MealSlotRow).where(MealSlotRow.id == slot_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def find_by_name(self, name: str) -> Optional[MealSlot]:
        stmt = select(MealSlotRow).where(MealSlotRow.name == name)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def find_by_time_of_day(self, time_of_day: time) -> Optional[MealSlot]:
        stmt = select(MealSlotRow).where(MealSlotRow.time_of_day == time_of_day)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def list_all_ordered(self) -> list[MealSlot]:
        stmt = select(MealSlotRow).order_by(MealSlotRow.time_of_day.asc())
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def create(self, slot: MealSlot) -> MealSlot:
        row = self._to_row(slot)
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return self._to_domain(row)

    async def update(self, slot: MealSlot) -> MealSlot:
        merged_row = await self._session.merge(self._to_row(slot))
        await self._session.flush()
        await self._session.refresh(merged_row)
        return self._to_domain(merged_row)

    async def delete(self, slot_id: MealSlotId) -> bool:
        stmt = select(MealSlotRow).where(MealSlotRow.id == slot_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return False
        try:
            await self._session.delete(row)
            await self._session.flush()
        except IntegrityError as exc:
            raise MealSlotDeleteConflictError() from exc
        return True

    @staticmethod
    def _to_row(slot: MealSlot) -> MealSlotRow:
        return MealSlotRow(id=slot.id.uuid, name=slot.name, time_of_day=slot.time_of_day)

    @staticmethod
    def _to_domain(row: MealSlotRow) -> MealSlot:
        return MealSlot(id=MealSlotId(row.id), name=row.name, time_of_day=row.time_of_day)


__all__ = ["MealSlotRepository"]
