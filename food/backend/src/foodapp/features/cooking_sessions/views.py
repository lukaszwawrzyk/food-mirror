from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.core.query_models import Paginated
from foodapp.features.cooking_sessions.domain import CookingSessionId
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.views import RecipeView
from pydantic import Field


class CookingSessionView(BaseModel):
    """Frontend-optimized view for sessions."""

    id: CookingSessionId
    recipe: RecipeView
    cook_date: date
    meal_slot_id: MealSlotId
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_override_sec: int | None = None
    effective_duration_sec: int | None = None  # computed in view layer
    in_progress: bool


class PaginatedCookingSessions(Paginated[CookingSessionView]):
    """Paginated wrapper for sessions list."""


__all__ = ["CookingSessionView", "PaginatedCookingSessions"]
