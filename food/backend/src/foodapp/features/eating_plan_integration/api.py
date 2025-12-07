from __future__ import annotations

from datetime import date
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query, Response
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.core.query_models import PaginationQuery, SortingOrder, SortingQuery
from foodapp.features.cookidoo.api import get_cookidoo_api
from foodapp.features.cookidoo.wiring import CookidooApi
from foodapp.features.eating_plan.api import get_eating_plan_api
from foodapp.features.eating_plan.domain import EatingPlanEntry, EatingPlanEntryId
from foodapp.features.eating_plan.queries import GetEatingPlanViewQuery
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.eating_plan_integration.dtos import (
    AddMealsRequest,
    AdjustPortionRequest,
    CopyTileRequest,
    DeleteMealInCellRequest,
    MoveTileRequest,
    SwapTilesRequest,
)
from foodapp.features.eating_plan_integration.views import (
    EatingPlanRecipeTemplateSearchResult,
    EatingPlanView,
    RecipeUsageView,
)
from foodapp.features.eating_plan_integration.wiring import EatingPlanIntegrationApi
from foodapp.features.meal_slots.api import get_meal_slots_api
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.meal_slots.wiring import MealSlotsApi
from foodapp.features.products.api import get_products_api
from foodapp.features.products.domain import ProductId
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipe_templates.queries import SearchRecipeTemplatesQuery, TemplateSortingField
from foodapp.features.recipes.api import get_recipes_api
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.wiring import RecipesApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_eating_plan_integration_api(
    session: AsyncSession = Depends(get_session),
    eating_plan_api: EatingPlanApi = Depends(get_eating_plan_api),
    recipes_api: RecipesApi = Depends(get_recipes_api),
    meal_slots_api: MealSlotsApi = Depends(get_meal_slots_api),
    cookidoo_api: CookidooApi = Depends(get_cookidoo_api),
    products_api: ProductsApi = Depends(get_products_api),
) -> EatingPlanIntegrationApi:
    return EatingPlanIntegrationApi(
        session,
        eating_plan_api,
        recipes_api,
        meal_slots_api,
        cookidoo_api,
        products_api,
    )


@router.get("", response_model=EatingPlanView)
async def get_eating_plan(
    from_date: date = Query(...),
    to_date: date = Query(...),
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> EatingPlanView:
    query = GetEatingPlanViewQuery(from_date=from_date, to_date=to_date)
    return await api.view_repository.get_planner_view(query)


@router.delete("/entries/{entry_id}", status_code=HttpStatus.NO_CONTENT)
async def remove_entry(
    entry_id: EatingPlanEntryId, api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api)
) -> Response:
    await api.service.remove_entry(entry_id)
    return Response(status_code=HttpStatus.NO_CONTENT)


@router.patch("/entries/{entry_id}/portion", response_model=EatingPlanEntry)
async def adjust_portion(
    entry_id: EatingPlanEntryId,
    request: AdjustPortionRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> EatingPlanEntry:
    return await api.service.adjust_portion(request.to_command(entry_id))


@router.post("/entries/{entry_id}/split", response_model=EatingPlanEntry)
async def split_meal(
    entry_id: EatingPlanEntryId, api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api)
) -> EatingPlanEntry:
    return await api.service.split_meal_for_user(entry_id)


@router.post("/entries/{entry_id}/split-by-day", response_model=list[EatingPlanEntry])
async def split_meal_by_day(
    entry_id: EatingPlanEntryId, api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api)
) -> list[EatingPlanEntry]:
    return await api.service.split_meal_for_day(entry_id)


@router.delete("/meals-in-cell", status_code=HttpStatus.NO_CONTENT)
async def delete_meal_in_cell(
    request: DeleteMealInCellRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> Response:
    await api.service.delete_meal_in_cell(request.to_command())
    return Response(status_code=HttpStatus.NO_CONTENT)


@router.delete("/meals/{recipe_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_all_occurrences(
    recipe_id: RecipeId, api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api)
) -> Response:
    await api.service.delete_all_recipe_occurrences(recipe_id)
    return Response(status_code=HttpStatus.NO_CONTENT)


@router.post("/move", response_model=list[EatingPlanEntry])
async def move_tile(
    request: MoveTileRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> list[EatingPlanEntry]:
    return await api.service.move_tile(request.to_command())


@router.post("/swap", response_model=dict[str, list[EatingPlanEntry]])
async def swap_tiles(
    request: SwapTilesRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> dict[str, list[EatingPlanEntry]]:
    entries_a, entries_b = await api.service.swap_tiles(request.to_command())
    return {"a": entries_a, "b": entries_b}


@router.post("/copy", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED)
async def copy_tile(
    request: CopyTileRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> list[EatingPlanEntry]:
    return await api.service.copy_tile(request.to_command())


@router.post("/meals", response_model=list[EatingPlanEntry], status_code=HttpStatus.CREATED)
async def add_meals(
    request: AddMealsRequest,
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> list[EatingPlanEntry]:
    return await api.service.add_meals(request.to_command())


@router.get("/recipe-templates", response_model=EatingPlanRecipeTemplateSearchResult)
async def search_recipe_templates(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    name: Optional[str] = Query(default=None),
    ingredient_product_ids: Annotated[Optional[list[ProductId]], Query()] = None,
    allowed_slot_id: Optional[MealSlotId] = Query(default=None),
    sort_field: TemplateSortingField = Query(default=TemplateSortingField.LAST_EATEN),
    sort_order: SortingOrder = Query(default=SortingOrder.ASC),
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> EatingPlanRecipeTemplateSearchResult:
    product_ids = ingredient_product_ids or []
    allowed_slot = allowed_slot_id
    query = SearchRecipeTemplatesQuery(
        name=name,
        ingredient_product_ids=product_ids,
        allowed_slot_id=allowed_slot,
        pagination=PaginationQuery(page=page, page_size=page_size),
        sorting=SortingQuery(by=sort_field, order=sort_order),
    )
    return await api.recipe_templates_view_repository.search(query)


@router.get("/recipes/{recipe_id}/usage", response_model=RecipeUsageView)
async def get_recipe_usage(
    recipe_id: RecipeId,
    from_date: date = Query(..., alias="from_date"),
    to_date: date = Query(..., alias="to_date"),
    api: EatingPlanIntegrationApi = Depends(get_eating_plan_integration_api),
) -> RecipeUsageView:
    """Get usage statistics for a recipe within a date range."""
    return await api.recipe_usage_view_repository.get_usage_stats(recipe_id, from_date, to_date)


__all__ = ["router"]
