from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipes.domain import RecipeId
from pydantic import Field


class CookingSessionId(TypedUUID):
    """Identifier for CookingSession. VALUE OBJECT."""


class CookingSession(BaseModel):
    """Persisted fact of cooking execution. AGGREGATE ROOT."""

    id: CookingSessionId
    recipe_id: RecipeId
    recipe_template_id: RecipeTemplateId | None = None  # denorm for performance; resolved from recipe
    cook_date: date
    meal_slot_id: MealSlotId
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_override_sec: int | None = None


__all__ = ["CookingSession", "CookingSessionId"]
