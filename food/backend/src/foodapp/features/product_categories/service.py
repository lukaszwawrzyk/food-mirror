from __future__ import annotations

from foodapp.features.product_categories.commands import CreateCategoryCommand, UpdateCategoryCommand
from foodapp.features.product_categories.domain import ProductCategory, ProductCategoryId
from foodapp.features.product_categories.exceptions import ProductCategoryNotFoundError
from foodapp.features.product_categories.repository import ProductCategoryRepository


class ProductCategoriesService:
    def __init__(self, repository: ProductCategoryRepository) -> None:
        self._repository = repository

    async def get_category(self, category_id: ProductCategoryId) -> ProductCategory:
        category = await self._repository.get_category(category_id)
        if category is None:
            raise ProductCategoryNotFoundError()
        return category

    async def create_category(self, command: CreateCategoryCommand) -> ProductCategory:
        return await self._repository.create_category(
            name=command.name,
            default_storage_location_id=command.default_storage_location_id,
        )

    async def update_category(self, command: UpdateCategoryCommand) -> ProductCategory:
        category = await self._repository.update_category(
            category_id=command.id,
            name=command.name,
            default_storage_location_id=command.default_storage_location_id,
        )
        if category is None:
            raise ProductCategoryNotFoundError()
        return category

    async def delete_category(self, category_id: ProductCategoryId) -> None:
        deleted = await self._repository.delete_category(category_id)
        if not deleted:
            raise ProductCategoryNotFoundError()


__all__ = ["ProductCategoriesService"]
