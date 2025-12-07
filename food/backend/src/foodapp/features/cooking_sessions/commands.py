from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.features.cooking_sessions.domain import CookingSessionId
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from pydantic import Field


class CookingSessionCoords(BaseModel):
    """Coordinates to locate or start a session when id is not provided."""

    cook_date: date
    meal_slot_id: MealSlotId
    recipe_id: RecipeId | None = None  # optional disambiguation; service resolves/fails if ambiguous


class StartCookingSessionCommand(BaseModel):
    """Start cooking for a specific plan slot/template (coords only)."""

    coords: CookingSessionCoords
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime


class ConfirmCookingSessionCommand(BaseModel):
    """Stop and confirm cooking; set end time and optional duration override."""

    target: CookingSessionId | CookingSessionCoords
    ended_at: datetime
    duration_override_sec: int | None = None
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    # Service resolves recipe_template_id internally; commands never take it.


class AbortCookingSessionCommand(BaseModel):
    """Abort an in-progress cooking session (delete it)."""

    target: CookingSessionId | CookingSessionCoords
    # API/Request DTOs may expose separate fields (id or coords) for simplicity;
    # mapping layer composes the union `target` here.


__all__ = [
    "AbortCookingSessionCommand",
    "ConfirmCookingSessionCommand",
    "CookingSessionCoords",
    "StartCookingSessionCommand",
]
