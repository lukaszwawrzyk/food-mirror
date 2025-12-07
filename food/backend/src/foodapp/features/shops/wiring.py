from __future__ import annotations

from foodapp.features.product_categories.wiring import ProductCategoriesApi
from foodapp.features.shops.repository import ShopRepository
from foodapp.features.shops.service import ShopService
from foodapp.features.shops.view_service import ShopViewService
from sqlalchemy.ext.asyncio import AsyncSession


class ShopsApi:
    def __init__(self, session: AsyncSession, product_categories_api: ProductCategoriesApi) -> None:
        self._session = session

        shop_repository = ShopRepository(session)
        self.service = ShopService(shop_repository, product_categories_api.repository)
        self.shop_repository = shop_repository
        self.view_service = ShopViewService(product_categories_api)


__all__ = ["ShopsApi"]
