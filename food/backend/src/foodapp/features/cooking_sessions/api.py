from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from foodapp.core.db import get_session
from foodapp.core.query_models import PaginationQuery
from foodapp.features.cooking_sessions.dtos import (
    AbortCookingSessionRequest,
    ConfirmCookingSessionRequest,
    StartCookingSessionRequest,
)
from foodapp.features.cooking_sessions.queries import ListCookingSessionsQuery
from foodapp.features.cooking_sessions.views import CookingSessionView, PaginatedCookingSessions
from foodapp.features.cooking_sessions.wiring import CookingSessionsApi
from foodapp.features.eating_plan.api import get_eating_plan_api
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipes.api import get_recipes_api
from foodapp.features.recipes.wiring import RecipesApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(tags=["cooking_sessions"], dependencies=[Depends(get_current_user_context)])


async def get_cooking_sessions_api(
    session: AsyncSession = Depends(get_session),
    recipes_api: RecipesApi = Depends(get_recipes_api),
    eating_plan_api: EatingPlanApi = Depends(get_eating_plan_api),
) -> CookingSessionsApi:
    return CookingSessionsApi(session=session, recipes_api=recipes_api, eating_plan_api=eating_plan_api)


@router.post("/start", response_model=CookingSessionView, status_code=status.HTTP_201_CREATED)
async def start_cooking_session(
    body: StartCookingSessionRequest,
    api: Annotated[CookingSessionsApi, Depends(get_cooking_sessions_api)],
) -> CookingSessionView:
    now = datetime.now(UTC)
    session = await api.service.start(body.to_command(default_started_at=now))
    return await api.view_repository.get_by_id(session.id)


@router.post("/confirm", response_model=CookingSessionView)
async def confirm_cooking_session(
    body: ConfirmCookingSessionRequest,
    api: Annotated[CookingSessionsApi, Depends(get_cooking_sessions_api)],
) -> CookingSessionView:
    now = datetime.now(UTC)
    session = await api.service.confirm(body.to_command(default_ended_at=now))
    return await api.view_repository.get_by_id(session.id)


@router.post("/abort", status_code=status.HTTP_204_NO_CONTENT)
async def abort_cooking_session(
    body: AbortCookingSessionRequest,
    api: Annotated[CookingSessionsApi, Depends(get_cooking_sessions_api)],
) -> Response:
    await api.service.abort(body.to_command())
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("", response_model=PaginatedCookingSessions)
async def list_cooking_sessions(
    api: Annotated[CookingSessionsApi, Depends(get_cooking_sessions_api)],
    recipe_template_id: RecipeTemplateId | None = Query(default=None),
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    meal_slot_id: MealSlotId | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=1000),
) -> PaginatedCookingSessions:
    query = ListCookingSessionsQuery(
        recipe_template_id=recipe_template_id,
        date_from=date_from,
        date_to=date_to,
        meal_slot_id=meal_slot_id,
        pagination=PaginationQuery(page=page, page_size=page_size),
    )
    return await api.view_repository.list(query)


__all__ = ["router", "get_cooking_sessions_api"]
