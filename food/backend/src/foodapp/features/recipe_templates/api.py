"""RecipeTemplates API dependency providers."""

from __future__ import annotations

from fastapi import Depends
from foodapp.core.db import get_session
from foodapp.features.meal_slots.api import get_meal_slots_api
from foodapp.features.meal_slots.wiring import MealSlotsApi
from foodapp.features.recipe_templates.wiring import RecipeTemplatesApi
from sqlalchemy.ext.asyncio import AsyncSession


async def get_recipe_templates_api(
    session: AsyncSession = Depends(get_session),
    meal_slots_api: MealSlotsApi = Depends(get_meal_slots_api),
) -> RecipeTemplatesApi:
    """Dependency provider for RecipeTemplatesApi."""
    return RecipeTemplatesApi(session, meal_slots_api)


__all__ = ["get_recipe_templates_api"]
