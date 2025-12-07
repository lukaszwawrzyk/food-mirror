"""Cookidoo API endpoints and dependency providers."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.cookidoo.domain import CookidooSyncResult
from foodapp.features.cookidoo.dtos import SyncCookidooRequest
from foodapp.features.cookidoo.wiring import CookidooApi
from foodapp.features.eating_plan.api import get_eating_plan_api
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipes.api import get_recipes_api
from foodapp.features.recipes.wiring import RecipesApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_cookidoo_api(
    session: AsyncSession = Depends(get_session),
    recipes_api: RecipesApi = Depends(get_recipes_api),
    eating_plan_api: EatingPlanApi = Depends(get_eating_plan_api),
) -> CookidooApi:
    """Dependency provider for CookidooApi."""
    return CookidooApi(session, recipes_api, eating_plan_api)


@router.post("/sync", response_model=CookidooSyncResult, status_code=HttpStatus.OK)
async def sync_cookidoo(
    request: SyncCookidooRequest,
    api: CookidooApi = Depends(get_cookidoo_api),
) -> CookidooSyncResult:
    return await api.service.sync(request.to_command())


__all__ = ["router", "get_cookidoo_api"]
