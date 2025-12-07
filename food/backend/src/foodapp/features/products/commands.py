from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.products.domain import (
    Nutrients,
    ProductCategoryId,
    ProductId,
    ProductUnits,
)
from foodapp.features.storage_locations.domain import StorageLocationId
from pydantic import Field


class CreateProductCommand(BaseModel):
    name: str
    category_id: Optional[ProductCategoryId] = None
    nutrients: Nutrients
    units: ProductUnits = Field(default_factory=ProductUnits)
    storage_location_id_override: Optional[StorageLocationId] = None


class UpdateProductCommand(BaseModel):
    id: ProductId
    name: Optional[str] = None
    category_id: Optional[ProductCategoryId] = None
    nutrients: Optional[Nutrients] = None
    units: Optional[ProductUnits] = None
    storage_location_id_override: Optional[StorageLocationId] = None


__all__ = [
    "CreateProductCommand",
    "UpdateProductCommand",
]
