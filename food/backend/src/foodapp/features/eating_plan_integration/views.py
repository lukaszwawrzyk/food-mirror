from __future__ import annotations

from datetime import date, time
from decimal import Decimal
from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.query_models import Paginated
from foodapp.features.eating_plan.domain import EatingPlanEntryId
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_template_integration.views import RecipeTemplateListItemView
from foodapp.features.recipes.views import RecipeView
from foodapp.features.users.domain import UserId


class ParticipantView(BaseModel):
    entry_id: EatingPlanEntryId
    user_id: UserId
    portion: Decimal


class GroupedMealView(BaseModel):
    recipe: RecipeView
    participants: list[ParticipantView]
    cookidoo_name: str | None = None


class SlotView(BaseModel):
    slot_id: MealSlotId
    slot_name: str
    time_of_day: time
    meals: list[GroupedMealView]


class DayView(BaseModel):
    date: date
    slots: list[SlotView]


class EatingPlanView(BaseModel):
    days: list[DayView]


class RecipeUsageView(BaseModel):
    meal_count: int
    participant_count: int
    date_range_start: date
    date_range_end: date


class EatingPlanRecipeTemplateView(RecipeTemplateListItemView):
    last_eaten_at: Optional[date] = None


class EatingPlanRecipeTemplateSearchResult(Paginated[EatingPlanRecipeTemplateView]):
    pass


__all__ = [
    "DayView",
    "EatingPlanRecipeTemplateView",
    "EatingPlanRecipeTemplateSearchResult",
    "EatingPlanView",
    "GroupedMealView",
    "ParticipantView",
    "RecipeUsageView",
    "SlotView",
]
