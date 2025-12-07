from __future__ import annotations

from datetime import time

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.commands import CreateMealSlotCommand, UpdateMealSlotCommand
from foodapp.features.meal_slots.domain import MealSlotId


class CreateMealSlotRequest(BaseModel):
    name: str
    time_of_day: time

    def to_command(self) -> CreateMealSlotCommand:
        return CreateMealSlotCommand(name=self.name, time_of_day=self.time_of_day)


class UpdateMealSlotRequest(BaseModel):
    name: str
    time_of_day: time

    def to_command(self, slot_id: MealSlotId) -> UpdateMealSlotCommand:
        return UpdateMealSlotCommand(id=slot_id, name=self.name, time_of_day=self.time_of_day)


__all__ = [
    "CreateMealSlotRequest",
    "UpdateMealSlotRequest",
]
