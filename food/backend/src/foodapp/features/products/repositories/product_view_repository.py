"""Repository for assembling ProductViews with resolved storage locations."""

from __future__ import annotations

from typing import Optional

from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.product_categories.repository import ProductCategoryRepository
from foodapp.features.products.domain import Product, ProductId
from foodapp.features.products.repositories.products_repository import ProductsRepository
from foodapp.features.products.views import ProductView
from foodapp.features.storage_locations.domain import StorageLocationId
from foodapp.features.storage_locations.repository import StorageLocationRepository


class ProductViewRepository:
    """Repository for fetching ProductViews with resolved storage locations.

    Resolves storage_location based on:
    1. Product's storage_location_id_override (highest priority)
    2. Category's default_storage_location_id (fallback)
    """

    def __init__(
        self,
        product_repo: ProductsRepository,
        category_repo: ProductCategoryRepository,
        storage_location_repo: StorageLocationRepository,
    ) -> None:
        self._product_repo = product_repo
        self._category_repo = category_repo
        self._storage_location_repo = storage_location_repo

    async def get_by_id(self, product_id: ProductId) -> Optional[ProductView]:
        """Fetch a single ProductView by ID."""
        result = await self.get_by_ids([product_id])
        return result.get(product_id)

    async def get_by_ids(self, product_ids: list[ProductId]) -> dict[ProductId, ProductView]:
        """Fetch multiple ProductViews by IDs with batch-optimized queries."""
        if not product_ids:
            return {}

        # Batch fetch products
        products = await self._product_repo.get_products(product_ids)
        if not products:
            return {}

        # Resolve storage locations for all products
        resolved_locations = await self._resolve_storage_locations(products)

        # Build ProductViews by spreading Product fields and adding storage_location
        return {
            product.id: ProductView(
                **product.model_dump(),
                storage_location=resolved_locations.get(product.id),
            )
            for product in products
        }

    async def _resolve_storage_locations(
        self,
        products: list[Product],
    ) -> dict[ProductId, any]:
        """Resolve storage locations for products using override or category default."""
        # Extract unique category IDs from products that have categories
        category_ids: set[ProductCategoryId] = {
            product.category_id for product in products if product.category_id is not None
        }

        # Batch-fetch all categories
        categories_map = {}
        if category_ids:
            categories = await self._category_repo.get_by_ids(list(category_ids))
            categories_map = {category.id: category for category in categories}

        # Build resolution map: product_id -> storage_location_id
        # Priority: product override > category default > None
        storage_location_resolution: dict[ProductId, StorageLocationId] = {}

        for product in products:
            resolved_location_id: Optional[StorageLocationId] = None

            # 1. Check if product has an override (highest priority)
            if product.storage_location_id_override is not None:
                resolved_location_id = product.storage_location_id_override
            # 2. Otherwise, check if product's category has a default
            elif product.category_id is not None:
                category = categories_map.get(product.category_id)
                if category and category.default_storage_location_id is not None:
                    resolved_location_id = category.default_storage_location_id

            if resolved_location_id is not None:
                storage_location_resolution[product.id] = resolved_location_id

        # Batch-fetch all required storage locations
        if not storage_location_resolution:
            return {}

        unique_location_ids = list(set(storage_location_resolution.values()))
        storage_locations = await self._storage_location_repo.get_by_ids(unique_location_ids)
        storage_locations_map = {location.id: location for location in storage_locations}

        # Map product_id -> resolved StorageLocation
        return {
            product_id: storage_locations_map.get(location_id)
            for product_id, location_id in storage_location_resolution.items()
        }


__all__ = ["ProductViewRepository"]
