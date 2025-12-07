from typing import Optional

from foodapp.features.eating_plan.eating_plan_ingredients import EatingPlanIngredients
from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.products.domain import Product, ProductId
from foodapp.features.shopping.domain import (
    ProductShoppingListItem,
    ShoppingListItem,
    ShoppingListItemChange,
    ShoppingListItemId,
)
from foodapp.features.shopping.views import ShoppingItemSourceView, ShoppingListItemView


class ShoppingItemViewMapper:
    """
    Maps domain shopping items to view models.
    Pure transformation logic without business rules.
    """

    @staticmethod
    def _is_item_overridden(
        item_id: ShoppingListItemId,
        modification: Optional[ShoppingListItemChange],
        eating_plan_ingredients: EatingPlanIngredients,
    ) -> bool:
        """
        Check if shopping list item has user override.

        An item is overridden when:
        - There's a modification with user_amount set
        - The item is a product (not raw text)
        - The product is found in eating plan ingredients
        """
        return bool(
            modification
            and modification.user_amount is not None
            and isinstance(item_id, ProductShoppingListItem)
            and eating_plan_ingredients.find_ingredient(item_id.product_id) is not None
        )

    @staticmethod
    def to_view(
        item: ShoppingListItem,
        products: dict[ProductId, Product],
        sources: dict[ProductId, list[ShoppingItemSourceView]],
        modification: Optional[ShoppingListItemChange],
        eating_plan_ingredients: EatingPlanIngredients,
    ) -> tuple[ShoppingListItemView, Optional[ProductCategoryId]]:
        """
        Transform a shopping list item to its view representation.

        Returns a tuple of (ShoppingListItemView, category_id) where category_id
        is used for grouping items by category.
        """
        if isinstance(item.id, ProductShoppingListItem):
            product = products.get(item.id.product_id)
            if product is None:
                name = str(item.id.product_id.uuid)
                category_id = None
                product_ref = None
            else:
                name = product.name
                category_id = product.category_id
                product_ref = product
            sources_list = sources.get(item.id.product_id, [])
        else:
            # Uncatalogued item (raw text)
            name = item.id.raw_text
            category_id = None
            sources_list = []
            product_ref = None

        overridden = ShoppingItemViewMapper._is_item_overridden(item.id, modification, eating_plan_ingredients)

        item_view = ShoppingListItemView(
            id=item.id,
            name=name,
            amount=item.amount,
            is_bought=item.is_bought,
            is_overridden=overridden,
            sources=sources_list,
            product=product_ref,
        )

        return item_view, category_id


__all__ = ["ShoppingItemViewMapper"]
