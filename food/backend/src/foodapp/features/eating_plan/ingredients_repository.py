from __future__ import annotations

from collections import defaultdict
from decimal import Decimal

from foodapp.features.eating_plan.eating_plan_ingredients import EatingPlanIngredient, EatingPlanIngredients
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.products.domain import ProductId
from foodapp.features.recipes.rows import RecipeIngredientRow, RecipeRow
from foodapp.features.shopping.domain import DateRange
from foodapp.features.units.domain import ProductAmount, ProductUnit
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


# TODO - it will need to be wrapped in a service for example to filter ingredients that are currently disabled or at least query logic will need to be updated
class EatingPlanIngredientsRepository:
    """
    Repository for calculating ingredients from eating plan entries.

    This repository is responsible for aggregating ingredients across all
    recipes in a date range, accounting for portions. It provides a clean
    separation between eating plan data and shopping list concerns.
    """

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def calculate_ingredients(self, date_range: DateRange) -> EatingPlanIngredients:
        """
        Calculate the ingredients from eating plan entries in the given date range.

        Aggregates ingredients from all recipes, multiplying base quantities by portions.
        Returns the total quantity needed for each product.
        """
        # Query eating plan entries with recipe and ingredient data
        stmt = (
            select(
                EatingPlanEntryRow.portion,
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

        # Aggregate by product: (product_id -> total_grams)
        product_quantities: dict[ProductId, Decimal] = defaultdict(Decimal)

        for row in rows:
            portion, product_id, quantity, grams_per_unit = row
            product_id_typed = ProductId(product_id)
            base_quantity = Decimal(quantity)
            required_quantity = base_quantity * Decimal(portion)
            required_mass = required_quantity * Decimal(grams_per_unit)
            product_quantities[product_id_typed] += required_mass

        # Convert to EatingPlanIngredient list
        items = [
            EatingPlanIngredient(
                product_id=product_id,
                amount=ProductAmount(
                    quantity=quantity.quantize(Decimal("0.01")),
                    unit=ProductUnit.gram(),
                ),
            )
            for product_id, quantity in product_quantities.items()
        ]

        return EatingPlanIngredients(items=items)


__all__ = ["EatingPlanIngredientsRepository"]
