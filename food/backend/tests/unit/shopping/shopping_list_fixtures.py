# gazelle:ignore all
"""Shared test fixtures for shopping list unit tests."""

from datetime import date, timedelta

from foodapp.features.eating_plan.eating_plan_ingredients import EatingPlanIngredient, EatingPlanIngredients
from foodapp.features.products.domain import ProductId
from foodapp.features.shopping.domain.date_range import DateRange
from foodapp.features.shopping.domain.modifications import ShoppingListItemChange
from foodapp.features.shopping.domain.shopping_list import ShoppingList
from foodapp.features.shopping.domain.shopping_list_item_id import (
    ProductShoppingListItem,
    ShoppingListItemId,
    UncataloguedShoppingListItem,
)
from foodapp.features.units.domain import ProductAmount


def create_product_item_id() -> ProductShoppingListItem:
    """Create ProductShoppingListItem with a generated ProductId."""
    return ProductShoppingListItem(product_id=ProductId())


def create_uncatalogued_item_id(raw_text: str) -> UncataloguedShoppingListItem:
    """Create UncataloguedShoppingListItem from string."""
    return UncataloguedShoppingListItem(raw_text=raw_text)


def create_amount(grams: int) -> ProductAmount:
    """Create ProductAmount representing gram-based quantities."""
    return ProductAmount.of_grams(grams)


def create_date_range(start_date: date | None = None, end_date: date | None = None) -> DateRange:
    """Create DateRange with sensible defaults."""
    if start_date is None:
        start_date = date.today()
    if end_date is None:
        end_date = start_date + timedelta(days=7)
    return DateRange(start_date=start_date, end_date=end_date)


def create_eating_plan_ingredients(items: dict[ProductShoppingListItem, int]) -> EatingPlanIngredients:
    """Create EatingPlanIngredients from dict mapping ProductShoppingListItem to gram amounts."""
    ingredients = [
        EatingPlanIngredient(product_id=item_id.product_id, amount=create_amount(grams))
        for item_id, grams in items.items()
    ]
    return EatingPlanIngredients(items=ingredients)


def create_item_change(
    item_id: ShoppingListItemId,
    user_quantity: ProductAmount | None = None,
    is_bought: bool = False,
    is_removed: bool = False,
) -> ShoppingListItemChange:
    """Create ShoppingListItemChange with specified values."""
    return ShoppingListItemChange(
        id=item_id,
        user_amount=user_quantity,
        is_bought=is_bought,
        is_removed=is_removed,
    )


def create_shopping_list(
    eating_plan_ingredients: EatingPlanIngredients | None = None,
    date_range: DateRange | None = None,
) -> ShoppingList:
    """Wrap ShoppingList.create() with defaults for clarity."""
    if date_range is None:
        date_range = create_date_range()
    return ShoppingList.create(date_range=date_range, eating_plan_ingredients=eating_plan_ingredients)


def expect_modifications(shopping_list: ShoppingList, expected: set[ShoppingListItemChange]) -> None:
    """Assert that the shopping list has the expected modifications."""
    assert shopping_list.get_modifications().items == expected
