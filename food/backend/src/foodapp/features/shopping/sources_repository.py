from __future__ import annotations

from collections import defaultdict
from decimal import Decimal
from typing import Optional
from uuid import UUID

from foodapp.core.image_models import ImageView
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.products.domain import ProductId
from foodapp.features.recipe_templates.rows import RecipeTemplateRow
from foodapp.features.recipes.rows import RecipeIngredientRow, RecipeRow
from foodapp.features.shopping.domain import DateRange
from foodapp.features.shopping.views import ShoppingItemSourceView
from foodapp.features.units.domain import ProductAmount, ProductUnit
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class ShoppingItemSourcesRepository:
    """
    Responsible for calculating sources (recipes) for products in shopping list.
    """

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_sources_for_date_range(self, date_range: DateRange) -> dict[ProductId, list[ShoppingItemSourceView]]:
        """
        Calculate per-recipe contributions for each product over the date range.
        Returns a mapping of product IDs to their sources (recipes that use them).
        """
        stmt = (
            select(
                EatingPlanEntryRow.date,
                EatingPlanEntryRow.portion,
                RecipeRow.name.label("recipe_name"),
                RecipeRow.source_recipe_template_id,
                RecipeIngredientRow.product_id,
                RecipeIngredientRow.quantity,
                RecipeIngredientRow.grams_per_unit,
            )
            .join(RecipeRow, RecipeRow.id == EatingPlanEntryRow.recipe_id)
            .join(RecipeIngredientRow, RecipeIngredientRow.recipe_id == RecipeRow.id)
            .where(
                EatingPlanEntryRow.date >= date_range.start_date,
                EatingPlanEntryRow.date <= date_range.end_date,
            )
        )
        rows = (await self._session.execute(stmt)).all()

        # Collect unique template IDs and fetch images
        template_ids = {row.source_recipe_template_id for row in rows if row.source_recipe_template_id}
        template_images: dict[Optional[UUID], tuple[Optional[str], Optional[str]]] = {}
        if template_ids:
            template_stmt = select(
                RecipeTemplateRow.id,
                RecipeTemplateRow.thumbnail_base64,
                RecipeTemplateRow.thumbnail_mime_type,
            ).where(RecipeTemplateRow.id.in_(template_ids))
            template_rows = (await self._session.execute(template_stmt)).all()
            template_images = {
                row.id: (row.thumbnail_base64, row.thumbnail_mime_type)
                for row in template_rows
                if row.thumbnail_base64 and row.thumbnail_mime_type
            }

        sources: dict[ProductId, list[ShoppingItemSourceView]] = defaultdict(list)
        quantize_ctx = Decimal("0.01")

        for row in rows:
            entry_date, portion, recipe_name, template_id, product_id, quantity, grams_per_unit = row
            product_id_typed = ProductId(product_id)
            portion_decimal = Decimal(portion)
            base_quantity = Decimal(quantity)
            grams = base_quantity * Decimal(grams_per_unit) * portion_decimal
            amount = ProductAmount(quantity=grams.quantize(quantize_ctx), unit=ProductUnit.gram())

            # Get image from template if available
            thumbnail_base64, thumbnail_mime_type = template_images.get(template_id, (None, None))
            thumbnail = (
                ImageView(base64=thumbnail_base64, mime_type=thumbnail_mime_type)
                if thumbnail_base64 and thumbnail_mime_type
                else None
            )

            sources[product_id_typed].append(
                ShoppingItemSourceView(
                    recipe_name=recipe_name,
                    planned_date=entry_date,
                    amount=amount,
                    servings=portion_decimal,
                    image_thumbnail=thumbnail,
                )
            )

        return sources


__all__ = ["ShoppingItemSourcesRepository"]
