from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.recipes.commands import EditRecipeCommand
from foodapp.features.recipes.domain import RecipeId, RecipeIngredient
from pydantic import Field


class EditRecipeRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    notes: str | None = None
    ingredients: list[RecipeIngredient] | None = None
    eat_fresh_only: bool | None = None
    overnight_cook: bool | None = None

    def to_command(self, recipe_id: RecipeId) -> EditRecipeCommand:
        fields: dict[str, object] = {"recipe_id": recipe_id}
        if "name" in self.model_fields_set:
            fields["name"] = self.name
        if "notes" in self.model_fields_set:
            fields["notes"] = self.notes
        if "ingredients" in self.model_fields_set:
            fields["ingredients"] = self.ingredients
        if "eat_fresh_only" in self.model_fields_set:
            fields["eat_fresh_only"] = self.eat_fresh_only
        if "overnight_cook" in self.model_fields_set:
            fields["overnight_cook"] = self.overnight_cook
        return EditRecipeCommand(**fields)


__all__ = ["EditRecipeRequest"]
