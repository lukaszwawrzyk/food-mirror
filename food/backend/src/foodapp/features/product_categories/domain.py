from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.storage_locations.domain import StorageLocationId


class ProductCategoryId(TypedUUID):
    pass


class ProductCategory(BaseModel):
    id: ProductCategoryId
    name: str
    default_storage_location_id: Optional[StorageLocationId] = None


__all__ = [
    "ProductCategory",
    "ProductCategoryId",
]
