from datetime import time

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId


class EnsureDefaultMealSlotsCommand(BaseModel):
    """Command to ensure default meal slots exist."""

    pass


class CreateMealSlotCommand(BaseModel):
    """Create a new meal slot."""

    name: str
    time_of_day: time


class UpdateMealSlotCommand(BaseModel):
    """Update an existing meal slot."""

    id: MealSlotId
    name: str
    time_of_day: time


__all__ = [
    "CreateMealSlotCommand",
    "EnsureDefaultMealSlotsCommand",
    "UpdateMealSlotCommand",
]
