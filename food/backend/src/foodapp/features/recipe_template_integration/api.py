from __future__ import annotations

from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query, Response
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.core.query_models import PaginationQuery, SortingOrder, SortingQuery
from foodapp.features.cookidoo.api import get_cookidoo_api
from foodapp.features.cookidoo.wiring import CookidooApi
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.api import get_products_api
from foodapp.features.products.domain import ProductId
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipe_template_integration.dtos import (
    CreateRecipeTemplateRequest,
    UpdateRecipeTemplateRequest,
)
from foodapp.features.recipe_template_integration.views import (
    RecipeTemplateDetailView,
    RecipeTemplateSearchResult,
)
from foodapp.features.recipe_template_integration.wiring import RecipeTemplateIntegrationApi
from foodapp.features.recipe_templates.api import get_recipe_templates_api
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipe_templates.exceptions import RecipeTemplateNotFoundError
from foodapp.features.recipe_templates.queries import (
    SearchRecipeTemplatesQuery,
    TemplateSortingField,
)
from foodapp.features.recipe_templates.wiring import RecipeTemplatesApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_recipe_template_integration_api(
    session: AsyncSession = Depends(get_session),
    recipe_templates_api: RecipeTemplatesApi = Depends(get_recipe_templates_api),
    cookidoo_api: CookidooApi = Depends(get_cookidoo_api),
    products_api: ProductsApi = Depends(get_products_api),
) -> RecipeTemplateIntegrationApi:
    return RecipeTemplateIntegrationApi(session, recipe_templates_api, cookidoo_api, products_api)


@router.post("", response_model=RecipeTemplateDetailView, status_code=HttpStatus.CREATED)
async def create_recipe_template(
    request: CreateRecipeTemplateRequest,
    api: RecipeTemplateIntegrationApi = Depends(get_recipe_template_integration_api),
) -> RecipeTemplateDetailView:
    template = await api.service.create(request.to_command())
    detail = await api.view_repository.get_detail(template.id)
    if detail is None:
        raise RecipeTemplateNotFoundError()
    return detail


@router.get("", response_model=RecipeTemplateSearchResult)
async def search_recipe_templates(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    name: Optional[str] = Query(default=None),
    ingredient_product_ids: Annotated[Optional[list[ProductId]], Query()] = None,
    allowed_slot_id: Optional[MealSlotId] = Query(default=None),
    sort_field: TemplateSortingField = Query(default=TemplateSortingField.NAME),
    sort_order: SortingOrder = Query(default=SortingOrder.ASC),
    api: RecipeTemplateIntegrationApi = Depends(get_recipe_template_integration_api),
) -> RecipeTemplateSearchResult:
    product_ids = ingredient_product_ids or []
    query = SearchRecipeTemplatesQuery(
        name=name,
        ingredient_product_ids=product_ids,
        allowed_slot_id=allowed_slot_id,
        pagination=PaginationQuery(page=page, page_size=page_size),
        sorting=SortingQuery(by=sort_field, order=sort_order),
    )
    return await api.view_repository.search(query)


@router.get("/{template_id}", response_model=RecipeTemplateDetailView)
async def get_recipe_template(
    template_id: RecipeTemplateId,
    api: RecipeTemplateIntegrationApi = Depends(get_recipe_template_integration_api),
) -> RecipeTemplateDetailView:
    detail = await api.view_repository.get_detail(template_id)
    if detail is None:
        raise RecipeTemplateNotFoundError()
    return detail


@router.patch("/{template_id}", response_model=RecipeTemplateDetailView)
async def update_recipe_template(
    template_id: RecipeTemplateId,
    request: UpdateRecipeTemplateRequest,
    api: RecipeTemplateIntegrationApi = Depends(get_recipe_template_integration_api),
) -> RecipeTemplateDetailView:
    await api.service.update(request.to_command(template_id))
    detail = await api.view_repository.get_detail(template_id)
    if detail is None:
        raise RecipeTemplateNotFoundError()
    return detail


@router.delete("/{template_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_recipe_template(
    template_id: RecipeTemplateId,
    api: RecipeTemplateIntegrationApi = Depends(get_recipe_template_integration_api),
) -> Response:
    await api.service.delete(template_id)
    return Response(status_code=HttpStatus.NO_CONTENT)


__all__ = ["router"]
