from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.image_models import ImageView
from foodapp.features.products.views import ProductView
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.units.domain import ProductAmount


class RecipeIngredientView(BaseModel):
    """View model for recipe ingredients with full product details."""

    product: ProductView
    amount: ProductAmount


class RecipeView(BaseModel):
    """View model for recipes with full ingredient details."""

    id: RecipeId
    name: str
    notes: Optional[str] = None
    ingredients: list[RecipeIngredientView]
    eat_fresh_only: bool
    overnight_cook: bool
    image_thumbnail: Optional[ImageView] = None
    image_full: Optional[ImageView] = None


__all__ = ["RecipeIngredientView", "RecipeView"]
