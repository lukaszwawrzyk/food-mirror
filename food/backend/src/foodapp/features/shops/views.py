from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.product_categories.domain import ProductCategory
from foodapp.features.shops.domain import Shop, ShopId
from pydantic import Field


class ShopCategoryOrderItemView(BaseModel):
    """A category in shop's ordering with full details."""

    category: ProductCategory
    position: int


class ShopView(BaseModel):
    """Detailed view of a shop with resolved category names."""

    id: ShopId
    name: str
    is_default: bool
    category_ordering: list[ShopCategoryOrderItemView] = Field(default_factory=list)

    @staticmethod
    def from_domain(shop: Shop, categories: dict[str, ProductCategory]) -> ShopView:
        """Create view from domain with resolved categories."""
        ordering = []
        for idx, cat_id in enumerate(shop.category_ordering):
            cat = categories.get(str(cat_id.uuid))
            if cat:
                ordering.append(ShopCategoryOrderItemView(category=cat, position=idx))
        return ShopView(
            id=shop.id,
            name=shop.name,
            is_default=shop.is_default,
            category_ordering=ordering,
        )


class ShopListItemView(BaseModel):
    """Compact view for shop list."""

    id: ShopId
    name: str
    is_default: bool
    category_count: int

    @staticmethod
    def from_domain(shop: Shop) -> ShopListItemView:
        return ShopListItemView(
            id=shop.id,
            name=shop.name,
            is_default=shop.is_default,
            category_count=len(shop.category_ordering),
        )


__all__ = [
    "ShopCategoryOrderItemView",
    "ShopListItemView",
    "ShopView",
]
