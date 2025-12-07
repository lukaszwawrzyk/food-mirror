from __future__ import annotations

from foodapp.features.meal_slots.wiring import MealSlotsApi
from foodapp.features.recipe_templates.repository import RecipeTemplateRepository
from foodapp.features.recipe_templates.service import RecipeTemplatesService
from sqlalchemy.ext.asyncio import AsyncSession


class RecipeTemplatesApi:
    def __init__(self, session: AsyncSession, meal_slots_api: MealSlotsApi) -> None:
        self.repository = RecipeTemplateRepository(session)
        self.service = RecipeTemplatesService(self.repository, meal_slots_api.service)


__all__ = ["RecipeTemplatesApi"]
