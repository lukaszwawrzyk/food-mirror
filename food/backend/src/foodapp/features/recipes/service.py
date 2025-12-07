from __future__ import annotations

from foodapp.features.recipes.commands import EditRecipeCommand
from foodapp.features.recipes.domain import Recipe, RecipeId
from foodapp.features.recipes.exceptions import RecipeNotFoundError
from foodapp.features.recipes.repository import RecipesRepository


class RecipesService:
    def __init__(self, repository: RecipesRepository) -> None:
        self._repository = repository

    async def create_recipe(self, recipe: Recipe) -> Recipe:
        return await self._repository.create(
            recipe_id=recipe.id,
            name=recipe.name,
            notes=recipe.notes,
            ingredients=recipe.ingredients,
            source_recipe_template_id=recipe.source_template_id,
            eat_fresh_only=recipe.eat_fresh_only,
            overnight_cook=recipe.overnight_cook,
        )

    async def get_by_id(self, recipe_id: RecipeId) -> Recipe | None:
        return await self._repository.get_by_id(recipe_id)

    async def edit(self, cmd: EditRecipeCommand) -> Recipe:
        updated = await self._repository.edit(cmd)
        if updated is None:
            raise RecipeNotFoundError()
        return updated

    async def clone(self, recipe_id: RecipeId) -> Recipe:
        original = await self._repository.get_by_id(recipe_id)
        if original is None:
            raise RecipeNotFoundError()
        clone = Recipe(
            id=RecipeId(),
            source_template_id=original.source_template_id,
            name=original.name,
            notes=original.notes,
            ingredients=original.ingredients,
            eat_fresh_only=original.eat_fresh_only,
            overnight_cook=original.overnight_cook,
        )
        return await self.create_recipe(clone)

    async def delete(self, recipe_id: RecipeId) -> None:
        await self._repository.delete(recipe_id)


__all__ = ["RecipesService"]
