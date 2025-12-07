from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends
from foodapp.features.cooking_plan.views import CookingTaskView
from foodapp.features.cooking_plan.wiring import CookingPlanApi
from foodapp.features.eating_plan.api import get_eating_plan_api
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.recipes.api import get_recipes_api
from foodapp.features.recipes.wiring import RecipesApi
from foodapp.features.users.dependencies import get_current_user_context

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_cooking_plan_api(
    eating_plan_api: EatingPlanApi = Depends(get_eating_plan_api),
    recipes_api: RecipesApi = Depends(get_recipes_api),
) -> CookingPlanApi:
    return CookingPlanApi(eating_plan_api, recipes_api)


@router.get("", response_model=list[CookingTaskView])
async def get_cooking_plan(
    from_date: date,
    to_date: date,
    api: CookingPlanApi = Depends(get_cooking_plan_api),
) -> list[CookingTaskView]:
    return await api.view_service.get_cooking_plan_view(from_date, to_date)


__all__ = ["router"]
