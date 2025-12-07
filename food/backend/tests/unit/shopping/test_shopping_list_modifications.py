"""Unit tests for ShoppingList basic operations - adding and removing items."""

import pytest
from foodapp.features.shopping.exceptions import DuplicateShoppingListItemError, ShoppingListItemNotFoundError
from unit.shopping.shopping_list_fixtures import (
    create_amount,
    create_eating_plan_ingredients,
    create_item_change,
    create_product_item_id,
    create_shopping_list,
    create_uncatalogued_item_id,
    expect_modifications,
)

# Product item IDs for testing
milk = create_product_item_id()
eggs = create_product_item_id()
flour = create_product_item_id()


def test_add_product_item_to_empty_list():
    """Test adding a product item to an empty list."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    shopping_list.add_item(item_id, create_amount(500))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(500))})


def test_add_product_item_when_already_exists_raises_error():
    """Test adding a product item when it already exists raises DuplicateShoppingListItemError."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    shopping_list.add_item(item_id, create_amount(500))

    with pytest.raises(DuplicateShoppingListItemError) as exc_info:
        shopping_list.add_item(item_id, create_amount(300))

    assert str(item_id) in exc_info.value.params.get("item_id", "")


def test_add_uncatalogued_item_to_empty_list():
    """Test adding an uncatalogued item to an empty list."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(200))})


def test_add_uncatalogued_item_when_already_exists_raises_error():
    """Test adding an uncatalogued item when it already exists raises DuplicateShoppingListItemError."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))

    with pytest.raises(DuplicateShoppingListItemError):
        shopping_list.add_item(item_id, create_amount(300))


def test_remove_product_item_from_eating_plan_sets_is_removed():
    """Test removing a product item from eating plan sets is_removed=True."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.remove_item(item_id)

    expect_modifications(shopping_list, {create_item_change(item_id, is_removed=True)})


def test_remove_ad_hoc_item_removes_from_modifications():
    """Test removing an ad-hoc item removes it from modifications entirely."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))
    shopping_list.remove_item(item_id)

    expect_modifications(shopping_list, set())


def test_remove_non_existent_item_raises_error():
    """Test removing a non-existent item raises ShoppingListItemNotFoundError."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    with pytest.raises(ShoppingListItemNotFoundError) as exc_info:
        shopping_list.remove_item(item_id)

    assert str(item_id) in exc_info.value.params.get("item_id", "")


def test_operating_on_empty_list():
    """Test operations on empty list."""
    shopping_list = create_shopping_list()

    # Adding should work
    item_id = create_product_item_id()
    shopping_list.add_item(item_id, create_amount(500))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(500))})

    # Removing non-existent should fail
    other_item_id = create_product_item_id()
    with pytest.raises(ShoppingListItemNotFoundError):
        shopping_list.remove_item(other_item_id)


def test_add_multiple_items_in_sequence():
    """Test adding multiple items in sequence."""
    shopping_list = create_shopping_list()
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(milk, create_amount(500))
    shopping_list.add_item(eggs, create_amount(1000))
    shopping_list.add_item(uncatalogued_id, create_amount(200))

    expect_modifications(
        shopping_list,
        {
            create_item_change(milk, user_quantity=create_amount(500)),
            create_item_change(eggs, user_quantity=create_amount(1000)),
            create_item_change(uncatalogued_id, user_quantity=create_amount(200)),
        },
    )


def test_remove_multiple_items():
    """Test removing multiple items."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.remove_item(milk)
    shopping_list.remove_item(eggs)

    expect_modifications(
        shopping_list,
        {
            create_item_change(milk, is_removed=True),
            create_item_change(eggs, is_removed=True),
        },
    )
