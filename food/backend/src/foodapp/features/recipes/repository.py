from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Optional
from uuid import UUID

from foodapp.features.products.domain import ProductId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipes.commands import EditRecipeCommand
from foodapp.features.recipes.domain import Recipe, RecipeId, RecipeIngredient
from foodapp.features.recipes.rows import RecipeIngredientRow, RecipeRow
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession


class RecipesRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, recipe_id: RecipeId) -> Optional[Recipe]:
        stmt = select(RecipeRow).where(RecipeRow.id == recipe_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        ingredients = await self._fetch_ingredients(row.id)
        return self._wrap(row, ingredients)

    async def get_by_ids(self, recipe_ids: list[RecipeId]) -> dict[RecipeId, Recipe]:
        """Fetch multiple recipes by their IDs with optimized batch queries."""
        if not recipe_ids:
            return {}

        # Fetch all recipe rows in a single query
        stmt = select(RecipeRow).where(RecipeRow.id.in_([rid.uuid for rid in recipe_ids]))
        rows = (await self._session.execute(stmt)).scalars().all()
        if not rows:
            return {}

        # Fetch all ingredients for all recipes in a single query
        ingredients_by_recipe = await self._fetch_ingredients_batch(recipe_ids)

        # Build result dictionary
        return {RecipeId(row.id): self._wrap(row, ingredients_by_recipe.get(RecipeId(row.id), [])) for row in rows}

    async def create(
        self,
        recipe_id: RecipeId,
        name: str,
        notes: Optional[str],
        ingredients: list[RecipeIngredient],
        source_recipe_template_id: Optional[RecipeTemplateId],
        eat_fresh_only: bool = False,
        overnight_cook: bool = False,
    ) -> Recipe:
        row = RecipeRow(
            id=recipe_id.uuid,
            name=name,
            notes=notes,
            source_recipe_template_id=source_recipe_template_id.uuid if source_recipe_template_id else None,
            eat_fresh_only=eat_fresh_only,
            overnight_cook=overnight_cook,
        )
        self._session.add(row)
        await self._session.flush()
        await self._replace_ingredients(recipe_id, ingredients)
        ingredients_domain = await self._fetch_ingredients(recipe_id.uuid)
        return self._wrap(row, ingredients_domain)

    async def edit(self, cmd: EditRecipeCommand) -> Optional[Recipe]:
        stmt = select(RecipeRow).where(RecipeRow.id == cmd.recipe_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None

        if "name" in cmd.model_fields_set and cmd.name is not None:
            row.name = cmd.name
        if "notes" in cmd.model_fields_set and cmd.notes is not None:
            row.notes = cmd.notes
        if "ingredients" in cmd.model_fields_set and cmd.ingredients is not None:
            await self._replace_ingredients(cmd.recipe_id, cmd.ingredients)
        if "eat_fresh_only" in cmd.model_fields_set and cmd.eat_fresh_only is not None:
            row.eat_fresh_only = cmd.eat_fresh_only
        if "overnight_cook" in cmd.model_fields_set and cmd.overnight_cook is not None:
            row.overnight_cook = cmd.overnight_cook
        await self._session.flush()
        ingredients = await self._fetch_ingredients(row.id)
        return self._wrap(row, ingredients)

    async def delete(self, recipe_id: RecipeId) -> None:
        await self._session.execute(delete(RecipeIngredientRow).where(RecipeIngredientRow.recipe_id == recipe_id.uuid))
        await self._session.execute(delete(RecipeRow).where(RecipeRow.id == recipe_id.uuid))

    async def clone(self, original_recipe_id: RecipeId) -> Recipe:
        original = await self.get_by_id(original_recipe_id)
        if original is None:
            raise ValueError("Original recipe not found")
        new_id = RecipeId()
        clone = await self.create(
            recipe_id=new_id,
            name=original.name,
            notes=original.notes,
            ingredients=original.ingredients,
            source_recipe_template_id=original.source_template_id,
            eat_fresh_only=original.eat_fresh_only,
            overnight_cook=original.overnight_cook,
        )
        return clone

    async def _replace_ingredients(self, recipe_id: RecipeId, ingredients: list[RecipeIngredient]) -> None:
        await self._session.execute(delete(RecipeIngredientRow).where(RecipeIngredientRow.recipe_id == recipe_id.uuid))
        quantize_ctx = Decimal("0.01")
        for position, ingredient in enumerate(ingredients, start=1):
            amount = ingredient.amount
            unit_type = amount.unit.unit_type_id.uuid if amount.unit.unit_type_id else None
            self._session.add(
                RecipeIngredientRow(
                    recipe_id=recipe_id.uuid,
                    position=position,
                    product_id=ingredient.product_id.uuid,
                    quantity=amount.quantity.quantize(quantize_ctx),
                    unit_type_id=unit_type,
                    grams_per_unit=amount.unit.grams_per_unit.quantize(quantize_ctx),
                )
            )
        if ingredients:
            await self._session.flush()

    async def _fetch_ingredients(self, recipe_id: RecipeId | str | bytes | UUID) -> list[RecipeIngredient]:
        stmt = (
            select(RecipeIngredientRow)
            .where(RecipeIngredientRow.recipe_id == recipe_id)
            .order_by(RecipeIngredientRow.position.asc())
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._row_to_ingredient(row) for row in rows]

    async def _fetch_ingredients_batch(
        self,
        recipe_ids: list[RecipeId],
    ) -> dict[RecipeId, list[RecipeIngredient]]:
        """Fetch all ingredients for multiple recipes in a single query."""
        stmt = (
            select(RecipeIngredientRow)
            .where(RecipeIngredientRow.recipe_id.in_([rid.uuid for rid in recipe_ids]))
            .order_by(RecipeIngredientRow.recipe_id, RecipeIngredientRow.position.asc())
        )
        rows = (await self._session.execute(stmt)).scalars().all()

        result: dict[RecipeId, list[RecipeIngredient]] = defaultdict(list)
        for row in rows:
            result[RecipeId(row.recipe_id)].append(self._row_to_ingredient(row))

        return result

    @staticmethod
    def _row_to_ingredient(row: RecipeIngredientRow) -> RecipeIngredient:
        """Convert a database row to a RecipeIngredient domain object."""
        return RecipeIngredient(
            product_id=ProductId(row.product_id),
            amount=ProductAmount(
                quantity=Decimal(row.quantity),
                unit=ProductUnit(
                    unit_type_id=UnitTypeId(row.unit_type_id) if row.unit_type_id else None,
                    grams_per_unit=Decimal(row.grams_per_unit),
                ),
            ),
        )

    @staticmethod
    def _wrap(row: RecipeRow, ingredients: list[RecipeIngredient]) -> Recipe:
        source_template = RecipeTemplateId(row.source_recipe_template_id) if row.source_recipe_template_id else None
        return Recipe(
            id=RecipeId(row.id),
            source_template_id=source_template,
            name=row.name,
            notes=row.notes,
            ingredients=ingredients,
            eat_fresh_only=row.eat_fresh_only,
            overnight_cook=row.overnight_cook,
        )


__all__ = ["RecipesRepository"]
