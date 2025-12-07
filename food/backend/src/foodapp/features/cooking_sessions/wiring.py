from __future__ import annotations

from foodapp.features.cooking_sessions.repository import CookingSessionsRepository
from foodapp.features.cooking_sessions.service import CookingSessionsService
from foodapp.features.cooking_sessions.view_repository import CookingSessionsViewRepository
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipes.wiring import RecipesApi
from sqlalchemy.ext.asyncio import AsyncSession


class CookingSessionsApi:
    def __init__(self, session: AsyncSession, recipes_api: RecipesApi, eating_plan_api: EatingPlanApi) -> None:
        repository = CookingSessionsRepository(session)
        self.repository = repository
        self.service = CookingSessionsService(
            repository=repository,
            recipes_repo=recipes_api.repository,
            eating_plan_repo=eating_plan_api.repository,
        )
        self.view_repository = CookingSessionsViewRepository(
            session=session,
            recipe_view_repo=recipes_api.view_repository,
        )


__all__ = ["CookingSessionsApi"]
