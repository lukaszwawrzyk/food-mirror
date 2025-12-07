from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.product_categories.domain import ProductCategoryId
from pydantic import Field


class ShopId(TypedUUID):
    """Unique identifier for a Shop. VALUE OBJECT."""

    pass


class Shop(BaseModel):  # AGGREGATE ROOT
    """
    A shop with category ordering configuration.

    Business Rules:
    - Name must be unique across all shops
    - Name cannot be empty
    - category_ordering contains ProductCategoryIds in display order
    - Categories not in ordering appear after ordered ones (alphabetically)
    - Only one shop can be marked as default at a time
    """

    id: ShopId
    name: str = Field(min_length=1, max_length=100)
    is_default: bool = False
    category_ordering: list[ProductCategoryId] = Field(default_factory=list)

    def get_category_position(self, category_id: ProductCategoryId) -> int | None:
        """Helper for sorting - returns position or None if not in ordering."""
        try:
            return self.category_ordering.index(category_id)
        except ValueError:
            return None


__all__ = [
    "Shop",
    "ShopId",
]
