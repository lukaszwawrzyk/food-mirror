from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.storage_locations.domain import StorageLocationId


class CreateCategoryCommand(BaseModel):
    name: str
    default_storage_location_id: Optional[StorageLocationId] = None


class UpdateCategoryCommand(BaseModel):
    id: ProductCategoryId
    name: str
    default_storage_location_id: Optional[StorageLocationId] = None


__all__ = [
    "CreateCategoryCommand",
    "UpdateCategoryCommand",
]
