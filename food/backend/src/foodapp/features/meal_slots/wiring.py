from __future__ import annotations

from foodapp.features.meal_slots.repository import MealSlotRepository
from foodapp.features.meal_slots.service import MealSlotsService
from sqlalchemy.ext.asyncio import AsyncSession


class MealSlotsApi:
    def __init__(self, session: AsyncSession) -> None:
        repository = MealSlotRepository(session)
        self.repository = repository
        self.service = MealSlotsService(repository)


__all__ = ["MealSlotsApi"]
