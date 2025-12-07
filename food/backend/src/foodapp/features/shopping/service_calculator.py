from __future__ import annotations

from decimal import Decimal

from foodapp.features.eating_plan.eating_plan_ingredients import EatingPlanIngredient, EatingPlanIngredients
from foodapp.features.eating_plan.ingredients_repository import EatingPlanIngredientsRepository
from foodapp.features.products.domain import UnitDefaultScope
from foodapp.features.products.repositories.products_repository import ProductsRepository
from foodapp.features.shopping.domain import DateRange
from foodapp.features.units.domain import ProductAmount, ProductUnit


class ShoppingListCalculator:
    def __init__(
        self,
        ingredients_repository: EatingPlanIngredientsRepository,
        products_repository: ProductsRepository,
    ) -> None:
        self._ingredients_repository = ingredients_repository
        self._products_repository = products_repository

    async def calculate(self, date_range: DateRange) -> EatingPlanIngredients:
        base_ingredients = await self._ingredients_repository.calculate_ingredients(date_range)
        product_ids = [ingredient.product_id for ingredient in base_ingredients.items]
        products = await self._products_repository.get_products(product_ids)
        product_map = {product.id: product for product in products}

        converted_items: list[EatingPlanIngredient] = []
        quantize_ctx = Decimal("0.01")

        for ingredient in base_ingredients.items:
            grams = ingredient.amount.to_grams()
            product = product_map.get(ingredient.product_id)

            target_unit = None
            if product and product.units:
                target_unit = product.units.get_default(UnitDefaultScope.SHOPPING)

            if target_unit:
                quantity = (grams / target_unit.grams_per_unit).quantize(quantize_ctx)
                unit = ProductUnit(
                    unit_type_id=target_unit.unit_type_id,
                    grams_per_unit=target_unit.grams_per_unit,
                )
            else:
                quantity = grams.quantize(quantize_ctx)
                unit = ProductUnit.gram()

            converted_items.append(
                EatingPlanIngredient(
                    product_id=ingredient.product_id,
                    amount=ProductAmount(quantity=quantity, unit=unit),
                )
            )

        return EatingPlanIngredients(items=converted_items)


__all__ = ["ShoppingListCalculator"]
