from datetime import date
from decimal import Decimal
from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.image_models import ImageView
from foodapp.features.product_categories.domain import ProductCategory
from foodapp.features.products.domain import Product
from foodapp.features.shopping.domain import DateRange, ShoppingListItemId
from foodapp.features.units.domain import ProductAmount
from pydantic import Field


class ShoppingItemSourceView(BaseModel):
    recipe_name: str
    planned_date: date
    amount: ProductAmount
    servings: Decimal
    image_thumbnail: Optional[ImageView] = None


class ShoppingListItemView(BaseModel):
    id: ShoppingListItemId
    name: str
    amount: Optional[ProductAmount] = None
    is_bought: bool
    is_overridden: bool
    sources: list[ShoppingItemSourceView]
    product: Optional[Product] = None


class ShoppingListCategoryView(BaseModel):
    category: Optional[ProductCategory] = None
    items: list[ShoppingListItemView] = Field(default_factory=list)


class ShoppingListView(BaseModel):
    date_range: DateRange
    categories: list[ShoppingListCategoryView] = Field(default_factory=list)


__all__ = [
    "ShoppingItemSourceView",
    "ShoppingListCategoryView",
    "ShoppingListItemView",
    "ShoppingListView",
]
