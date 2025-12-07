from __future__ import annotations

from fastapi import APIRouter, Depends
from foodapp.core.db import get_session
from foodapp.features.products.api import get_products_api
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.dtos import EditRecipeRequest
from foodapp.features.recipes.exceptions import RecipeNotFoundError
from foodapp.features.recipes.views import RecipeView
from foodapp.features.recipes.wiring import RecipesApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_recipes_api(
    session: AsyncSession = Depends(get_session),
    products_api: ProductsApi = Depends(get_products_api),
) -> RecipesApi:
    return RecipesApi(session, products_api)


@router.get("/{recipe_id}", response_model=RecipeView)
async def get_recipe_detail(recipe_id: RecipeId, api: RecipesApi = Depends(get_recipes_api)) -> RecipeView:
    detail = await api.view_repository.get_by_id(recipe_id)
    if detail is None:
        raise RecipeNotFoundError()
    return detail


@router.patch("/{recipe_id}", response_model=RecipeView)
async def edit_recipe(
    recipe_id: RecipeId,
    request: EditRecipeRequest,
    api: RecipesApi = Depends(get_recipes_api),
) -> RecipeView:
    await api.service.edit(request.to_command(recipe_id))
    detail = await api.view_repository.get_by_id(recipe_id)
    if detail is None:
        raise RecipeNotFoundError()
    return detail


__all__ = ["router"]
