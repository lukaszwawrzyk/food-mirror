from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.api import get_eating_plan_api
from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.products.api import get_products_api
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.shopping.dtos import (
    AddItemRequest,
    ChangeItemAmountRequest,
    ChangeItemBoughtStatusRequest,
    ChangeUncataloguedItemNameRequest,
    CreateShoppingListRequest,
    RemoveItemRequest,
    ResetItemAmountRequest,
    UnpurchasedItemsResponse,
)
from foodapp.features.shopping.views import ShoppingListView
from foodapp.features.shopping.wiring import ShoppingApi
from foodapp.features.shops.api import get_shops_api
from foodapp.features.shops.domain import ShopId
from foodapp.features.shops.wiring import ShopsApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_shopping_api(
    session: AsyncSession = Depends(get_session),
    products_api: ProductsApi = Depends(get_products_api),
    shops_api: ShopsApi = Depends(get_shops_api),
    eating_plan_api: EatingPlanApi = Depends(get_eating_plan_api),
) -> ShoppingApi:
    return ShoppingApi(session, products_api, shops_api, eating_plan_api)


@router.post("", status_code=HttpStatus.NO_CONTENT)
async def create_shopping_list(
    request: CreateShoppingListRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.create_shopping_list(request.to_command())


@router.get("/latest", response_model=Optional[ShoppingListView])
async def get_shopping_list(
    shop_id: Optional[ShopId] = Query(default=None),
    api: ShoppingApi = Depends(get_shopping_api),
) -> Optional[ShoppingListView]:
    return await api.view_repository.get_shopping_list(shop_id=shop_id)


@router.post("/latest/reset", status_code=HttpStatus.NO_CONTENT)
async def reset_shopping_list(
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.reset_shopping_list()


@router.delete("/latest", status_code=HttpStatus.NO_CONTENT)
async def delete_shopping_list(
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.delete_shopping_list()


@router.post("/latest/items", status_code=HttpStatus.NO_CONTENT)
async def add_item(request: AddItemRequest, api: ShoppingApi = Depends(get_shopping_api)) -> None:
    """Add a new item (product or uncatalogued) to the latest shopping list."""
    await api.service.add_item(request.to_command())


@router.post("/latest/items/amount", status_code=HttpStatus.NO_CONTENT)
async def change_item_amount(
    request: ChangeItemAmountRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.change_item_amount(request.to_command())


@router.post("/latest/items/bought", status_code=HttpStatus.NO_CONTENT)
async def change_item_bought_status(
    request: ChangeItemBoughtStatusRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.change_item_bought_status(request.to_command())


@router.post("/latest/items/remove", status_code=HttpStatus.NO_CONTENT)
async def remove_item(
    request: RemoveItemRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.remove_item(request.id)


@router.post("/latest/items/amount/reset", status_code=HttpStatus.NO_CONTENT)
async def reset_item_amount(
    request: ResetItemAmountRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.reset_item_amount(request.id)


@router.patch("/latest/items/uncatalogued-name", status_code=HttpStatus.NO_CONTENT)
async def change_uncatalogued_item_name(
    request: ChangeUncataloguedItemNameRequest,
    api: ShoppingApi = Depends(get_shopping_api),
) -> None:
    await api.service.change_uncatalogued_item_name(request.to_command())


@router.get("/latest/items/unpurchased", response_model=UnpurchasedItemsResponse)
async def get_unpurchased_items(
    api: ShoppingApi = Depends(get_shopping_api),
) -> UnpurchasedItemsResponse:
    unpurchased = await api.service.get_unpurchased_items()
    return UnpurchasedItemsResponse.from_domain(unpurchased)
