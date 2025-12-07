"""View repository for assembling RecipeViews with optimized batch queries."""

from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Optional

from foodapp.core.image_models import ImageView
from foodapp.features.products.domain import ProductId
from foodapp.features.products.repositories.product_view_repository import ProductViewRepository
from foodapp.features.recipe_templates.rows import RecipeTemplateRow
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.rows import RecipeIngredientRow, RecipeRow
from foodapp.features.recipes.views import RecipeIngredientView, RecipeView
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class RecipeViewRepository:
    """Repository for fetching RecipeViews with optimized batch SQL queries."""

    def __init__(
        self,
        session: AsyncSession,
        product_view_repo: ProductViewRepository,
    ) -> None:
        self._session = session
        self._product_view_repo = product_view_repo

    async def get_by_id(self, recipe_id: RecipeId, with_full_image: bool = False) -> Optional[RecipeView]:
        """Fetch a single RecipeView by ID."""
        result = await self.get_recipe_views([recipe_id], with_full_image=with_full_image)
        return result.get(recipe_id)

    async def get_recipe_views(
        self,
        recipe_ids: list[RecipeId],
        with_full_image: bool = False,
    ) -> dict[RecipeId, RecipeView]:
        if not recipe_ids:
            return {}

        recipe_data = await self._fetch_recipes(recipe_ids, with_full_image=with_full_image)
        if not recipe_data:
            return {}

        ingredients_by_recipe = await self._fetch_all_ingredients(recipe_ids)

        all_product_ids = {
            ingredient.product_id for ingredients in ingredients_by_recipe.values() for ingredient in ingredients
        }

        # Delegate to ProductViewRepository for resolved products with storage locations
        product_views = await self._product_view_repo.get_by_ids(list(all_product_ids))

        result: dict[RecipeId, RecipeView] = {}
        for recipe_id, data in recipe_data.items():
            ingredient_views: list[RecipeIngredientView] = []
            for ingredient in ingredients_by_recipe.get(recipe_id, []):
                product_view = product_views.get(ingredient.product_id)
                if product_view is None:
                    raise ValueError(f"Product {ingredient.product_id} not found")
                ingredient_views.append(
                    RecipeIngredientView(
                        product=product_view,
                        amount=ingredient.amount,
                    )
                )

            thumbnail = (
                ImageView(base64=data.thumbnail_base64, mime_type=data.thumbnail_mime_type)
                if data.thumbnail_base64 and data.thumbnail_mime_type
                else None
            )
            full = (
                ImageView(base64=data.full_base64, mime_type=data.full_mime_type)
                if data.full_base64 and data.full_mime_type
                else None
            )

            result[recipe_id] = RecipeView(
                id=recipe_id,
                name=data.name,
                notes=data.notes,
                ingredients=ingredient_views,
                eat_fresh_only=data.eat_fresh_only,
                overnight_cook=data.overnight_cook,
                image_thumbnail=thumbnail,
                image_full=full,
            )

        return result

    async def _fetch_recipes(
        self,
        recipe_ids: list[RecipeId],
        with_full_image: bool,
    ) -> dict[RecipeId, _RecipeData]:
        """Fetch recipes with template images via LEFT JOIN."""
        columns = [
            RecipeRow.id,
            RecipeRow.name,
            RecipeRow.notes,
            RecipeRow.eat_fresh_only,
            RecipeRow.overnight_cook,
            RecipeTemplateRow.thumbnail_base64,
            RecipeTemplateRow.thumbnail_mime_type,
        ]
        if with_full_image:
            columns.extend(
                [
                    RecipeTemplateRow.full_base64,
                    RecipeTemplateRow.full_mime_type,
                ]
            )

        stmt = (
            select(*columns)
            .select_from(RecipeRow)
            .outerjoin(
                RecipeTemplateRow,
                RecipeRow.source_recipe_template_id == RecipeTemplateRow.id,
            )
            .where(RecipeRow.id.in_([rid.uuid for rid in recipe_ids]))
        )

        rows = (await self._session.execute(stmt)).all()
        return {
            RecipeId(row.id): _RecipeData(
                name=row.name,
                notes=row.notes,
                eat_fresh_only=row.eat_fresh_only,
                overnight_cook=row.overnight_cook,
                thumbnail_base64=row.thumbnail_base64,
                thumbnail_mime_type=row.thumbnail_mime_type,
                full_base64=getattr(row, "full_base64", None) if with_full_image else None,
                full_mime_type=getattr(row, "full_mime_type", None) if with_full_image else None,
            )
            for row in rows
        }

    async def _fetch_all_ingredients(
        self,
        recipe_ids: list[RecipeId],
    ) -> dict[RecipeId, list[_IngredientData]]:
        """Fetch all ingredients for multiple recipes in a single query."""
        stmt = (
            select(RecipeIngredientRow)
            .where(RecipeIngredientRow.recipe_id.in_([rid.uuid for rid in recipe_ids]))
            .order_by(RecipeIngredientRow.recipe_id, RecipeIngredientRow.position.asc())
        )

        rows = (await self._session.execute(stmt)).scalars().all()

        result: dict[RecipeId, list[_IngredientData]] = defaultdict(list)
        for row in rows:
            result[RecipeId(row.recipe_id)].append(
                _IngredientData(
                    product_id=ProductId(row.product_id),
                    amount=ProductAmount(
                        quantity=Decimal(row.quantity),
                        unit=ProductUnit(
                            unit_type_id=UnitTypeId(row.unit_type_id) if row.unit_type_id else None,
                            grams_per_unit=Decimal(row.grams_per_unit),
                        ),
                    ),
                )
            )

        return result


class _RecipeData:
    """Internal data class for recipe row data with template thumbnail."""

    __slots__ = (
        "name",
        "notes",
        "eat_fresh_only",
        "overnight_cook",
        "thumbnail_base64",
        "thumbnail_mime_type",
        "full_base64",
        "full_mime_type",
    )

    def __init__(
        self,
        name: str,
        notes: Optional[str],
        eat_fresh_only: bool,
        overnight_cook: bool,
        thumbnail_base64: Optional[str],
        thumbnail_mime_type: Optional[str],
        full_base64: Optional[str],
        full_mime_type: Optional[str],
    ) -> None:
        self.name = name
        self.notes = notes
        self.eat_fresh_only = eat_fresh_only
        self.overnight_cook = overnight_cook
        self.thumbnail_base64 = thumbnail_base64
        self.thumbnail_mime_type = thumbnail_mime_type
        self.full_base64 = full_base64
        self.full_mime_type = full_mime_type


class _IngredientData:
    """Internal data class for ingredient row data."""

    __slots__ = ("product_id", "amount")

    def __init__(self, product_id: ProductId, amount: ProductAmount) -> None:
        self.product_id = product_id
        self.amount = amount


__all__ = ["RecipeViewRepository"]
