# gazelle:ignore all
"""
Domain models for eating plan ingredients.

These models represent ingredients calculated from eating plan entries,
decoupled from shopping list concerns.
"""

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.products.domain import ProductId
from foodapp.features.units.domain import ProductAmount


class EatingPlanIngredient(BaseModel):
    """
    A single ingredient required by the eating plan.

    Contains only the product ID and quantity needed from eating plan calculation.
    Uses ProductId instead of ShoppingListItemId to maintain proper domain boundaries.
    """

    product_id: ProductId
    amount: ProductAmount


class EatingPlanIngredients(BaseModel):
    """
    Collection of ingredients calculated from eating plan entries.

    Represents the aggregated ingredients needed for a date range,
    before any user modifications are applied.
    """

    items: list[EatingPlanIngredient]

    def find_ingredient(self, product_id: ProductId) -> Optional[EatingPlanIngredient]:
        return next((ingredient for ingredient in self.items if ingredient.product_id == product_id), None)


__all__ = ["EatingPlanIngredient", "EatingPlanIngredients"]
