from __future__ import annotations

from foodapp.features.cookidoo.repository import CookidooMappingRepository
from foodapp.features.cookidoo.service import CookidooService
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipes.wiring import RecipesApi
from sqlalchemy.ext.asyncio import AsyncSession


class CookidooApi:
    def __init__(
        self,
        session: AsyncSession,
        recipes_api: RecipesApi,
        eating_plan_api: EatingPlanApi,
    ) -> None:
        self.mapping_repository = CookidooMappingRepository(session)

        self.service = CookidooService(
            mapping_repository=self.mapping_repository,
            eating_plan_repository=eating_plan_api.repository,
            recipes_repository=recipes_api.repository,
        )


__all__ = ["CookidooApi"]
