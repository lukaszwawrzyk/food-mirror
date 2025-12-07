from __future__ import annotations

from foodapp.features.product_categories.wiring import ProductCategoriesApi
from foodapp.features.products.repositories.product_category_list_repository import ProductCategoryListRepository
from foodapp.features.products.repositories.product_list_repository import ProductListRepository
from foodapp.features.products.repositories.product_view_repository import ProductViewRepository
from foodapp.features.products.repositories.products_repository import ProductsRepository
from foodapp.features.products.service import ProductsService
from foodapp.features.storage_locations.wiring import StorageLocationsApi
from sqlalchemy.ext.asyncio import AsyncSession


def clean_name(value: str) -> str:
    parts = value.strip().split()
    return " ".join(parts)


class ProductsApi:
    def __init__(
        self,
        session: AsyncSession,
        product_categories_api: ProductCategoriesApi,
        storage_locations_api: StorageLocationsApi,
    ) -> None:
        self._session = session

        self.category_repository = product_categories_api.repository
        self.category_service = product_categories_api.service

        products_repository = ProductsRepository(session)
        self.products_repository = products_repository
        self.product_service = ProductsService(products_repository, self.category_service)

        self.category_list_repo = ProductCategoryListRepository(session)
        self.product_list_repo = ProductListRepository(session)

        self.product_view_repository = ProductViewRepository(
            product_repo=products_repository,
            category_repo=self.category_repository,
            storage_location_repo=storage_locations_api.repository,
        )


__all__ = ["ProductsApi", "clean_name"]
