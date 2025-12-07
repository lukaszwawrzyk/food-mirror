from __future__ import annotations

from foodapp.features.eating_plan.ingredients_repository import EatingPlanIngredientsRepository
from foodapp.features.eating_plan.repository import EatingPlanRepository
from foodapp.features.eating_plan.service import EatingPlanService
from foodapp.features.recipe_templates.wiring import RecipeTemplatesApi
from foodapp.features.recipes.wiring import RecipesApi
from sqlalchemy.ext.asyncio import AsyncSession


class EatingPlanApi:
    def __init__(
        self,
        session: AsyncSession,
        recipes_api: RecipesApi,
        recipe_templates_api: RecipeTemplatesApi,
    ) -> None:
        eating_plan_repository = EatingPlanRepository(session, recipes_api.repository)
        self.repository = eating_plan_repository
        self.ingredients_repository = EatingPlanIngredientsRepository(session)
        self.service = EatingPlanService(
            eating_plan_repository,
            recipes_api.service,
            recipe_templates_api.repository,
        )


__all__ = ["EatingPlanApi"]
