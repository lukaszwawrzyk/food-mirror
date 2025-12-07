from __future__ import annotations

from datetime import date

from foodapp.core.base_model import BaseModel
from foodapp.core.query_models import PaginationQuery
from foodapp.features.cooking_sessions.commands import CookingSessionCoords
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import RecipeTemplateId


class GetCookingSessionByCoordsQuery(BaseModel):
    coords: CookingSessionCoords


class ListCookingSessionsQuery(BaseModel):
    recipe_template_id: RecipeTemplateId | None = None
    date_from: date | None = None
    date_to: date | None = None
    meal_slot_id: MealSlotId | None = None
    pagination: PaginationQuery | None = None


__all__ = ["GetCookingSessionByCoordsQuery", "ListCookingSessionsQuery"]
