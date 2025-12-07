from __future__ import annotations

from datetime import time
from typing import Optional

from foodapp.features.meal_slots.commands import (
    CreateMealSlotCommand,
    EnsureDefaultMealSlotsCommand,
    UpdateMealSlotCommand,
)
from foodapp.features.meal_slots.domain import MealSlot, MealSlotId
from foodapp.features.meal_slots.exceptions import MealSlotDuplicateValueError, MealSlotNotFoundError
from foodapp.features.meal_slots.repository import MealSlotRepository

DEFAULT_MEAL_SLOTS: tuple[tuple[str, time], ...] = (
    ("Breakfast", time(8, 0)),
    ("Dinner", time(13, 0)),
    ("Supper", time(19, 0)),
)


class MealSlotsService:
    def __init__(self, repository: MealSlotRepository) -> None:
        self._repository = repository

    async def _ensure_default_slots(self, cmd: EnsureDefaultMealSlotsCommand) -> None:  # noqa: ARG002
        existing = {slot.name: slot for slot in await self._repository.list_all_ordered()}
        if existing:
            return

        for name, slot_time in DEFAULT_MEAL_SLOTS:
            await self._repository.create(MealSlot(id=MealSlotId(), name=name, time_of_day=slot_time))

    async def get_all(self) -> list[MealSlot]:
        await self._ensure_default_slots(EnsureDefaultMealSlotsCommand())
        return await self._repository.list_all_ordered()

    async def create(self, command: CreateMealSlotCommand) -> MealSlot:
        await self._ensure_unique_constraints(name=command.name, time_of_day=command.time_of_day)
        slot = MealSlot(id=MealSlotId(), name=command.name, time_of_day=command.time_of_day)
        return await self._repository.create(slot)

    async def update(self, command: UpdateMealSlotCommand) -> MealSlot:
        existing = await self._repository.get_by_id(command.id)
        if existing is None:
            raise MealSlotNotFoundError()

        await self._ensure_unique_constraints(
            name=command.name,
            time_of_day=command.time_of_day,
            current_id=command.id,
        )

        return await self._repository.update(
            MealSlot(id=command.id, name=command.name, time_of_day=command.time_of_day)
        )

    async def delete(self, slot_id: MealSlotId) -> None:
        deleted = await self._repository.delete(slot_id)
        if not deleted:
            raise MealSlotNotFoundError()

    async def _ensure_unique_constraints(
        self,
        *,
        name: str,
        time_of_day: time,
        current_id: Optional[MealSlotId] = None,
    ) -> None:
        conflicting_name = await self._repository.find_by_name(name)
        if conflicting_name and conflicting_name.id != current_id:
            raise MealSlotDuplicateValueError()

        conflicting_time = await self._repository.find_by_time_of_day(time_of_day)
        if conflicting_time and conflicting_time.id != current_id:
            raise MealSlotDuplicateValueError()


__all__ = ["MealSlotsService", "DEFAULT_MEAL_SLOTS"]
