from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import (
    RawImageInput,
    RecipeTemplateId,
    RecipeTemplateIngredient,
)
from pydantic import Field


class CreateRecipeTemplateCommand(BaseModel):
    name: str = Field(min_length=1)
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)
    image: RawImageInput | None = None
    cookidoo_name: str | None = None
    eat_fresh_only: bool = False
    overnight_cook: bool = False


class UpdateRecipeTemplateCommand(BaseModel):
    template_id: RecipeTemplateId
    name: str | None = None
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] | None = None
    ingredients: list[RecipeTemplateIngredient] | None = None
    image: RawImageInput | None = None
    cookidoo_name: str | None = None
    eat_fresh_only: bool | None = None
    overnight_cook: bool | None = None


class DeleteRecipeTemplateCommand(BaseModel):
    template_id: RecipeTemplateId


__all__ = [
    "CreateRecipeTemplateCommand",
    "DeleteRecipeTemplateCommand",
    "UpdateRecipeTemplateCommand",
]
