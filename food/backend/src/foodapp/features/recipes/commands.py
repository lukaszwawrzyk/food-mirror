from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.recipes.domain import RecipeId, RecipeIngredient


class EditRecipeCommand(BaseModel):
    recipe_id: RecipeId
    name: str | None = None
    notes: str | None = None
    ingredients: list[RecipeIngredient] | None = None
    eat_fresh_only: bool | None = None
    overnight_cook: bool | None = None


__all__ = ["EditRecipeCommand"]
