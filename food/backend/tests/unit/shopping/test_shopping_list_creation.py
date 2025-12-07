"""Unit tests for ShoppingList creation scenarios."""

from datetime import date, timedelta

import pytest
from foodapp.features.shopping.domain.shopping_list import ShoppingList
from foodapp.features.shopping.exceptions import MoreRecentShoppingListExistsError, ShoppingListExistsError
from unit.shopping.shopping_list_fixtures import (
    create_amount,
    create_date_range,
    create_eating_plan_ingredients,
    create_item_change,
    create_product_item_id,
    create_shopping_list,
    expect_modifications,
)

# Product item IDs for testing
milk = create_product_item_id()
eggs = create_product_item_id()
flour = create_product_item_id()


def test_create_empty_list():
    """Test creating an empty shopping list."""
    shopping_list = create_shopping_list()

    expect_modifications(shopping_list, set())
    assert shopping_list.date_range.start_date == date.today()
    assert shopping_list.date_range.end_date == date.today() + timedelta(days=7)


def test_create_list_with_items_from_eating_plan():
    """Test creating a list with items from eating plan."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    expect_modifications(shopping_list, set())


def test_create_list_with_same_date_range_raises_error():
    """Test creating a list with same date range raises ShoppingListExistsError."""
    date_range = create_date_range()
    current_list = create_shopping_list(date_range=date_range)

    with pytest.raises(ShoppingListExistsError) as exc_info:
        ShoppingList.create(date_range=date_range, current_list=current_list)

    assert exc_info.value.params["from_date"] == date_range.start_date.isoformat()
    assert exc_info.value.params["to_date"] == date_range.end_date.isoformat()


def test_create_list_with_more_recent_date_range_raises_error():
    """Test creating a list with more recent date range raises MoreRecentShoppingListExistsError."""
    current_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    current_list = create_shopping_list(date_range=current_date_range)

    older_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())

    with pytest.raises(MoreRecentShoppingListExistsError) as exc_info:
        ShoppingList.create(date_range=older_date_range, current_list=current_list)

    assert exc_info.value.params["from_date"] == current_date_range.start_date.isoformat()
    assert exc_info.value.params["to_date"] == current_date_range.end_date.isoformat()


def test_create_list_with_carry_over_from_previous_list():
    """Test creating a list with carry-over from previous list."""
    # Create previous list with items
    previous_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())
    previous_eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    previous_list = create_shopping_list(
        eating_plan_ingredients=previous_eating_plan_ingredients, date_range=previous_date_range
    )

    # Mark first item as bought, second as not bought
    previous_list.change_item_bought_status(milk, is_bought=True)
    previous_list.change_item_bought_status(eggs, is_bought=False)

    # Create new list with carry-over
    new_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    new_list = ShoppingList.create(
        date_range=new_date_range,
        current_list=previous_list,
        carry_over_unpurchased=True,
    )

    expect_modifications(new_list, {create_item_change(eggs, user_quantity=create_amount(1000))})


def test_create_list_with_carry_over_but_no_previous_list():
    """Test creating a list with carry_over=True but no previous list."""
    new_date_range = create_date_range()
    new_list = ShoppingList.create(date_range=new_date_range, current_list=None, carry_over_unpurchased=True)

    expect_modifications(new_list, set())


def test_create_list_validates_initial_modifications_state_is_empty():
    """Test that initial modifications state is empty for newly created lists."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    expect_modifications(shopping_list, set())
