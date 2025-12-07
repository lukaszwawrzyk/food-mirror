from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.shops.domain import ShopId
from pydantic import Field


class CreateShopCommand(BaseModel):
    """Command to create a new shop."""

    name: str = Field(min_length=1, max_length=100)
    is_default: bool = False
    category_ordering: list[ProductCategoryId] = Field(default_factory=list)


class UpdateShopCommand(BaseModel):
    """Command to update shop - full replace of all properties."""

    shop_id: ShopId
    name: str = Field(min_length=1, max_length=100)
    is_default: bool
    category_ordering: list[ProductCategoryId]


__all__ = [
    "CreateShopCommand",
    "UpdateShopCommand",
]
