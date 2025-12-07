from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.domain import ProductId
from foodapp.features.units.domain import ProductAmount
from pydantic import Field


class RecipeTemplateId(TypedUUID):
    pass


class RecipeTemplateIngredient(BaseModel):
    product_id: ProductId
    amount: ProductAmount


class RawImageInput(BaseModel):
    """Raw image data input for processing."""

    data_base64: str
    mime_type: str


class RecipeTemplateImage(BaseModel):
    thumbnail_base64: str
    thumbnail_mime_type: str
    full_base64: str
    full_mime_type: str


class RecipeTemplate(BaseModel):
    id: RecipeTemplateId
    name: str = Field(min_length=1)
    notes: Optional[str] = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)
    image: Optional[RecipeTemplateImage] = None
    eat_fresh_only: bool = False
    overnight_cook: bool = False


__all__ = [
    "RawImageInput",
    "RecipeTemplate",
    "RecipeTemplateId",
    "RecipeTemplateIngredient",
    "RecipeTemplateImage",
]
