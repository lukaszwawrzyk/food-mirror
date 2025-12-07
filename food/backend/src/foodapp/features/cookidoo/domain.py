from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.features.recipe_templates.domain import RecipeTemplateId


class CookidooRecipeMapping(BaseModel):
    """Maps a recipe template to its Cookidoo recipe name."""

    recipe_template_id: RecipeTemplateId
    cookidoo_name: str


class CookidooSyncResult(BaseModel):
    """Result of a Cookidoo sync operation."""

    synced_count: int
    already_synced_count: int
    not_found_recipes: list[str]


__all__ = [
    "CookidooRecipeMapping",
    "CookidooSyncResult",
]
