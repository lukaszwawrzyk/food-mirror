from __future__ import annotations

from typing import Optional

from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.product_categories.service import ProductCategoriesService
from foodapp.features.products.commands import (
    CreateProductCommand,
    UpdateProductCommand,
)
from foodapp.features.products.domain import (
    Product,
    ProductId,
)
from foodapp.features.products.exceptions import (
    DuplicateProductNameError,
    InvalidProductCategoryReferenceError,
    ProductNotFoundError,
)
from foodapp.features.products.repositories.products_repository import ProductsRepository


class ProductsService:
    def __init__(
        self,
        repository: ProductsRepository,
        category_service: ProductCategoriesService,
    ) -> None:
        self._repository = repository
        self._category_service = category_service

    async def create_product(self, command: CreateProductCommand) -> Product:
        category_id = await self._validate_category(command.category_id)

        # Check for duplicate before creating
        await self._check_duplicate_name(command.name)

        product = await self._repository.create_product(
            name=command.name,
            category_id=category_id,
            nutrients=command.nutrients,
            units=command.units,
            storage_location_id_override=command.storage_location_id_override,
        )
        return product

    async def get_product(self, product_id: ProductId) -> Product:
        product = await self._repository.get_product(product_id)
        if product is None:
            raise ProductNotFoundError()
        return product

    async def update_product(self, command: UpdateProductCommand) -> Product:
        current_product = await self.get_product(command.id)

        updated_fields: dict[str, object] = {}

        # Check which fields were actually set in the command
        fields_set = command.model_fields_set

        if "name" in fields_set and command.name is not None:
            # Check for duplicate if name is being changed
            if command.name != current_product.name:
                await self._check_duplicate_name(command.name, exclude_product_id=command.id)
            updated_fields["name"] = command.name

        if "category_id" in fields_set:
            updated_fields["category_id"] = await self._validate_category(command.category_id)

        if "nutrients" in fields_set and command.nutrients is not None:
            updated_fields["nutrients"] = command.nutrients

        if "units" in fields_set and command.units is not None:
            updated_fields["units"] = command.units

        if "storage_location_id_override" in fields_set:
            updated_fields["storage_location_id_override"] = command.storage_location_id_override

        if not updated_fields:
            return current_product

        target_product = current_product.model_copy(update=updated_fields)
        product = await self._repository.update_product(target_product)
        if product is None:
            raise ProductNotFoundError()
        return product

    async def delete_product(self, product_id: ProductId) -> None:
        deleted = await self._repository.delete_product(product_id)
        if not deleted:
            raise ProductNotFoundError()

    async def archive_product(self, product_id: ProductId) -> Product:
        product = await self._repository.archive_product(product_id)
        if product is None:
            raise ProductNotFoundError()
        return product

    async def unarchive_product(self, product_id: ProductId) -> Product:
        product = await self._repository.unarchive_product(product_id)
        if product is None:
            raise ProductNotFoundError()
        return product

    async def category_product_count(self, category_id: ProductCategoryId) -> int:
        return await self._repository.category_product_count(category_id)

    async def _validate_category(self, category_id: Optional[ProductCategoryId]) -> Optional[ProductCategoryId]:
        if category_id is None:
            return None
        try:
            await self._category_service.get_category(category_id)
        except Exception as e:
            raise InvalidProductCategoryReferenceError() from e
        return category_id

    async def _check_duplicate_name(
        self,
        normalized_name: str,
        exclude_product_id: Optional[ProductId] = None,
    ) -> None:
        """Check if a product with the same normalized name exists."""
        existing = await self._repository.get_product_by_normalized_name(normalized_name)
        if existing and (exclude_product_id is None or existing.id != exclude_product_id):
            raise DuplicateProductNameError(product_id=str(existing.id))
