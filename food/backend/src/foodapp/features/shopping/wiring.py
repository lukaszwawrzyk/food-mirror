from __future__ import annotations

from foodapp.features.eating_plan.wiring import EatingPlanApi
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.shopping.repository import ShoppingListModificationsRepository
from foodapp.features.shopping.service import ShoppingListService
from foodapp.features.shopping.service_calculator import ShoppingListCalculator
from foodapp.features.shopping.sources_repository import ShoppingItemSourcesRepository
from foodapp.features.shopping.view_repository import ShoppingListViewRepository
from foodapp.features.shops.wiring import ShopsApi
from sqlalchemy.ext.asyncio import AsyncSession


class ShoppingApi:
    def __init__(
        self,
        session: AsyncSession,
        products_api: ProductsApi,
        shops_api: ShopsApi,
        eating_plan_api: EatingPlanApi,
    ) -> None:
        self._session = session

        modifications_repository = ShoppingListModificationsRepository(session)
        sources_repository = ShoppingItemSourcesRepository(session)

        calculator = ShoppingListCalculator(
            eating_plan_api.ingredients_repository,
            products_api.products_repository,
        )
        view_repository = ShoppingListViewRepository(
            modifications_repository,
            calculator,
            shops_api.shop_repository,
            products_api.products_repository,
            products_api.category_repository,
            sources_repository,
        )
        self.service = ShoppingListService(
            modifications_repository,
            calculator,
            products_api.products_repository,
        )
        self.view_repository = view_repository


__all__ = ["ShoppingApi"]
