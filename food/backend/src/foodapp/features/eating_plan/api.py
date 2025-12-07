"""EatingPlan API dependency providers."""

from __future__ import annotations

from fastapi import Depends
from foodapp.core.db import get_session
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipe_templates.api import get_recipe_templates_api
from foodapp.features.recipe_templates.wiring import RecipeTemplatesApi
from foodapp.features.recipes.api import get_recipes_api
from foodapp.features.recipes.wiring import RecipesApi
from sqlalchemy.ext.asyncio import AsyncSession


async def get_eating_plan_api(
    session: AsyncSession = Depends(get_session),
    recipes_api: RecipesApi = Depends(get_recipes_api),
    recipe_templates_api: RecipeTemplatesApi = Depends(get_recipe_templates_api),
) -> EatingPlanApi:
    """Dependency provider for EatingPlanApi."""
    return EatingPlanApi(session, recipes_api, recipe_templates_api)


__all__ = ["get_eating_plan_api"]
