"""Domain models for cooking plan."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import Recipe


class CookingTask(BaseModel):
    """Computed cooking task derived from the eating plan. VIEW MODEL (not persisted)."""

    cook_date: date
    slot_id: MealSlotId
    recipe: Recipe
    portions: Decimal


class CookingPlan(BaseModel):
    start_date: date
    end_date: date
    tasks: list[CookingTask]


__all__ = ["CookingPlan", "CookingTask"]
