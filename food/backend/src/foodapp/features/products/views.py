from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.product_categories.domain import ProductCategory, ProductCategoryId
from foodapp.features.products.domain import Product
from foodapp.features.storage_locations.domain import StorageLocation, StorageLocationId


class ProductCategoryView(BaseModel):
    id: ProductCategoryId
    name: str
    product_count: Optional[int] = None
    default_storage_location_id: Optional[StorageLocationId] = None

    @classmethod
    def from_domain(
        cls,
        category: ProductCategory,
        *,
        product_count: Optional[int] = None,
    ) -> ProductCategoryView:
        return cls(
            id=category.id,
            name=category.name,
            product_count=product_count,
            default_storage_location_id=category.default_storage_location_id,
        )


class ProductView(Product):
    """Product with resolved storage location for read operations.

    The storage_location field contains the resolved location based on:
    1. Product's storage_location_id_override (if set), OR
    2. Category's default_storage_location_id (if product has category with default)

    This is a read-only view; use Product domain model for write operations.
    """

    storage_location: Optional[StorageLocation] = None


__all__ = [
    "ProductCategoryView",
    "ProductView",
]
