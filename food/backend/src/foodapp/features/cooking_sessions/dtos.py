from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from foodapp.core.base_model import BaseModel
from foodapp.features.cooking_sessions.commands import (
    AbortCookingSessionCommand,
    ConfirmCookingSessionCommand,
    CookingSessionCoords,
    StartCookingSessionCommand,
)
from foodapp.features.cooking_sessions.domain import CookingSessionId
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from pydantic import Field, model_validator


class CookingSessionCoordsRequest(BaseModel):
    cook_date: date
    meal_slot_id: MealSlotId
    recipe_id: RecipeId | None = None

    def to_coords(self) -> CookingSessionCoords:
        return CookingSessionCoords(
            cook_date=self.cook_date,
            meal_slot_id=self.meal_slot_id,
            recipe_id=self.recipe_id,
        )


class StartCookingSessionRequest(BaseModel):
    coords: CookingSessionCoordsRequest
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)
    started_at: datetime | None = None

    def to_command(self, default_started_at: datetime) -> StartCookingSessionCommand:
        return StartCookingSessionCommand(
            coords=self.coords.to_coords(),
            portions=self.portions,
            started_at=self.started_at or default_started_at,
        )


class ConfirmCookingSessionRequest(BaseModel):
    session_id: CookingSessionId | None = None
    coords: CookingSessionCoordsRequest | None = None
    ended_at: datetime | None = None
    duration_override_sec: int | None = None
    portions: Decimal | None = Field(default=None, max_digits=3, decimal_places=1)

    @model_validator(mode="after")
    def validate_target(self) -> ConfirmCookingSessionRequest:
        if self.session_id is None and self.coords is None:
            raise ValueError("Either session_id or coords must be provided")
        return self

    def to_command(self, default_ended_at: datetime) -> ConfirmCookingSessionCommand:
        target = self.session_id if self.session_id is not None else self.coords.to_coords()  # type: ignore[union-attr]
        return ConfirmCookingSessionCommand(
            target=target,
            ended_at=self.ended_at or default_ended_at,
            duration_override_sec=self.duration_override_sec,
            portions=self.portions,
        )


class AbortCookingSessionRequest(BaseModel):
    session_id: CookingSessionId | None = None
    coords: CookingSessionCoordsRequest | None = None

    @model_validator(mode="after")
    def validate_target(self) -> AbortCookingSessionRequest:
        if self.session_id is None and self.coords is None:
            raise ValueError("Either session_id or coords must be provided")
        return self

    def to_command(self) -> AbortCookingSessionCommand:
        target = self.session_id if self.session_id is not None else self.coords.to_coords()  # type: ignore[union-attr]
        return AbortCookingSessionCommand(target=target)


__all__ = [
    "AbortCookingSessionRequest",
    "ConfirmCookingSessionRequest",
    "CookingSessionCoordsRequest",
    "StartCookingSessionRequest",
]
