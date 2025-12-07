from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.shops.commands import CreateShopCommand, UpdateShopCommand
from foodapp.features.shops.domain import ShopId
from pydantic import Field, field_validator


def _strip_and_collapse(value: str) -> str:
    return " ".join(value.strip().split())


class CreateShopRequest(BaseModel):
    """Request to create a new shop."""

    name: str = Field(min_length=1, max_length=100)
    is_default: bool = False
    category_ordering: list[ProductCategoryId] = Field(default_factory=list)

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_and_collapse(value)

    def to_command(self) -> CreateShopCommand:
        return CreateShopCommand(
            name=self.name,
            is_default=self.is_default,
            category_ordering=self.category_ordering,
        )


class UpdateShopRequest(BaseModel):
    """Request to update a shop - full replace."""

    name: str = Field(min_length=1, max_length=100)
    is_default: bool
    category_ordering: list[ProductCategoryId]

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_and_collapse(value)

    def to_command(self, shop_id: ShopId) -> UpdateShopCommand:
        return UpdateShopCommand(
            shop_id=shop_id,
            name=self.name,
            is_default=self.is_default,
            category_ordering=self.category_ordering,
        )


__all__ = [
    "CreateShopRequest",
    "UpdateShopRequest",
]
