from __future__ import annotations

from foodapp.features.cookidoo.wiring import CookidooApi
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.eating_plan_integration.recipe_templates_view_repository import (
    EatingPlanRecipesViewRepository,
)
from foodapp.features.eating_plan_integration.recipe_usage_view_repository import (
    RecipeUsageViewRepository,
)
from foodapp.features.eating_plan_integration.view_repository import EatingPlanViewRepository
from foodapp.features.meal_slots.wiring import MealSlotsApi
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipes.wiring import RecipesApi
from sqlalchemy.ext.asyncio import AsyncSession


class EatingPlanIntegrationApi:
    def __init__(
        self,
        session: AsyncSession,
        eating_plan_api: EatingPlanApi,
        recipes_api: RecipesApi,
        meal_slots_api: MealSlotsApi,
        cookidoo_api: CookidooApi,
        products_api: ProductsApi,
    ) -> None:
        self.service = eating_plan_api.service
        self.repository = eating_plan_api.repository
        self.view_repository = EatingPlanViewRepository(session, meal_slots_api.repository, recipes_api.view_repository)
        self.recipe_usage_view_repository = RecipeUsageViewRepository(session)
        self.recipe_templates_view_repository = EatingPlanRecipesViewRepository(
            session,
            cookidoo_api.mapping_repository,
            products_api.product_view_repository,
        )


__all__ = ["EatingPlanIntegrationApi"]
