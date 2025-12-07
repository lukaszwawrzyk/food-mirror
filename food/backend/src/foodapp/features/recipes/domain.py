from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.products.domain import ProductId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.units.domain import ProductAmount
from pydantic import Field


class RecipeId(TypedUUID):
    """Typed ID for recipes."""


class RecipeIngredient(BaseModel):
    product_id: ProductId
    amount: ProductAmount


class Recipe(BaseModel):
    id: RecipeId
    source_template_id: Optional[RecipeTemplateId]
    name: str = Field(min_length=1)
    notes: Optional[str] = None
    ingredients: list[RecipeIngredient] = Field(default_factory=list)
    eat_fresh_only: bool = False
    overnight_cook: bool = False


__all__ = [
    "Recipe",
    "RecipeId",
    "RecipeIngredient",
]
