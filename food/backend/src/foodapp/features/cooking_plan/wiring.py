from __future__ import annotations

from foodapp.features.cooking_plan.domain_service import CookingPlanDomainService
from foodapp.features.cooking_plan.service import CookingPlanService
from foodapp.features.cooking_plan.view_service import CookingPlanViewService
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipes.wiring import RecipesApi


class CookingPlanApi:
    def __init__(
        self,
        eating_plan_api: EatingPlanApi,
        recipes_api: RecipesApi,
    ) -> None:
        # Domain service (cooking_plan specific)
        domain_service = CookingPlanDomainService()

        # Application service (cooking_plan specific)
        cooking_plan_service = CookingPlanService(
            eating_plan_repo=eating_plan_api.repository,
            recipe_repo=recipes_api.repository,
            domain_service=domain_service,
        )

        # View service (cooking_plan specific)
        self.view_service = CookingPlanViewService(
            service=cooking_plan_service,
            recipe_view_repo=recipes_api.view_repository,
        )


__all__ = ["CookingPlanApi"]
