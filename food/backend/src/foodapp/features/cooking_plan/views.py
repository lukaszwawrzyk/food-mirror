from __future__ import annotations

from datetime import date
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.views import RecipeView


class CookingTaskView(BaseModel):
    cook_date: date
    slot_id: MealSlotId
    portions: Decimal
    recipe: RecipeView


__all__ = ["CookingTaskView"]
