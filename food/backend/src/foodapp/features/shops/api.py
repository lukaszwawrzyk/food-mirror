from fastapi import APIRouter, Depends, Response
from foodapp.core.db import get_session
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.product_categories.api import get_product_categories_api
from foodapp.features.product_categories.wiring import ProductCategoriesApi
from foodapp.features.shops.domain import ShopId
from foodapp.features.shops.dtos import CreateShopRequest, UpdateShopRequest
from foodapp.features.shops.views import ShopListItemView, ShopView
from foodapp.features.shops.wiring import ShopsApi
from foodapp.features.users.dependencies import get_current_user_context
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(dependencies=[Depends(get_current_user_context)])


async def get_shops_api(
    session: AsyncSession = Depends(get_session),
    product_categories_api: ProductCategoriesApi = Depends(get_product_categories_api),
) -> ShopsApi:
    return ShopsApi(session, product_categories_api)


@router.get("", response_model=list[ShopListItemView])
async def list_shops(
    api: ShopsApi = Depends(get_shops_api),
) -> list[ShopListItemView]:
    """List all shops."""
    shops = await api.service.get_all()
    return [ShopListItemView.from_domain(shop) for shop in shops]


@router.post("", response_model=ShopView, status_code=HttpStatus.CREATED)
async def create_shop(
    request: CreateShopRequest,
    api: ShopsApi = Depends(get_shops_api),
) -> ShopView:
    """Create a new shop."""
    shop = await api.service.create(request.to_command())
    return await api.view_service.build_shop_view(shop)


@router.get("/{shop_id}", response_model=ShopView)
async def get_shop(
    shop_id: ShopId,
    api: ShopsApi = Depends(get_shops_api),
) -> ShopView:
    """Get shop by ID."""
    shop = await api.service.get_by_id(shop_id)
    return await api.view_service.build_shop_view(shop)


@router.put("/{shop_id}", response_model=ShopView)
async def update_shop(
    shop_id: ShopId,
    request: UpdateShopRequest,
    api: ShopsApi = Depends(get_shops_api),
) -> ShopView:
    """Update a shop (full replace)."""
    shop = await api.service.update(request.to_command(shop_id))
    return await api.view_service.build_shop_view(shop)


@router.delete("/{shop_id}", status_code=HttpStatus.NO_CONTENT)
async def delete_shop(
    shop_id: ShopId,
    api: ShopsApi = Depends(get_shops_api),
) -> Response:
    """Delete a shop."""
    await api.service.delete(shop_id)
    return Response(status_code=HttpStatus.NO_CONTENT)
