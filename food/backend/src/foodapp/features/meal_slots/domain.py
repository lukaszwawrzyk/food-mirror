from __future__ import annotations

from datetime import time

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID


class MealSlotId(TypedUUID):
    """Typed ID for meal slots."""


class MealSlot(BaseModel):
    """Reference meal slot entity."""

    id: MealSlotId
    name: str
    time_of_day: time


__all__ = ["MealSlot", "MealSlotId"]
