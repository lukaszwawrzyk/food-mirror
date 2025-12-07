"""Unit tests for ShoppingList get_all_items() method (secondary validation)."""

from unit.shopping.shopping_list_fixtures import (
    create_amount,
    create_eating_plan_ingredients,
    create_product_item_id,
    create_shopping_list,
    create_uncatalogued_item_id,
)

# Product item IDs for testing
milk = create_product_item_id()
eggs = create_product_item_id()
flour = create_product_item_id()
bread = create_product_item_id()
cheese = create_product_item_id()
butter = create_product_item_id()


def test_empty_list_returns_empty_items():
    """Test empty list returns empty items."""
    shopping_list = create_shopping_list()

    all_items = shopping_list.get_all_items()
    assert all_items == []


def test_list_with_only_eating_plan_items_no_modifications():
    """Test list with only eating plan items (no modifications)."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 2

    item_dict = {item.id: item for item in all_items}
    assert milk in item_dict
    assert eggs in item_dict
    assert item_dict[milk].amount == create_amount(500)
    assert item_dict[eggs].amount == create_amount(1000)
    assert item_dict[milk].is_bought is False
    assert item_dict[eggs].is_bought is False


def test_list_with_eating_plan_items_and_modifications():
    """Test list with eating plan items and modifications."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_amount(milk, create_amount(750))
    shopping_list.change_item_bought_status(eggs, is_bought=True)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 2

    item_dict = {item.id: item for item in all_items}
    assert item_dict[milk].amount == create_amount(750)  # Overridden
    assert item_dict[eggs].amount == create_amount(1000)  # Original
    assert item_dict[milk].is_bought is False
    assert item_dict[eggs].is_bought is True  # Set to bought


def test_removed_eating_plan_items_dont_appear():
    """Test removed eating plan items don't appear."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.remove_item(milk)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 1
    assert all_items[0].id == eggs


def test_ad_hoc_items_appear_correctly():
    """Test ad-hoc items appear correctly."""
    shopping_list = create_shopping_list()
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(uncatalogued_id, create_amount(200))

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 1
    assert all_items[0].id == uncatalogued_id
    assert all_items[0].amount == create_amount(200)
    assert all_items[0].is_bought is False


def test_removed_ad_hoc_items_dont_appear():
    """Test removed ad-hoc items don't appear."""
    shopping_list = create_shopping_list()
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(uncatalogued_id, create_amount(200))
    shopping_list.remove_item(uncatalogued_id)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 0


def test_quantities_correctly_override_eating_plan_quantities():
    """Test quantities correctly override eating plan quantities."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Override quantity
    shopping_list.change_item_amount(milk, create_amount(750))

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 1
    assert all_items[0].amount == create_amount(750)  # Overridden, not original 500

    # Reset to default
    shopping_list.reset_item_amount(milk)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 1
    assert all_items[0].amount == create_amount(500)  # Back to original


def test_bought_status_correctly_applied():
    """Test bought status correctly applied."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_bought_status(milk, is_bought=True)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 2

    item_dict = {item.id: item for item in all_items}
    assert item_dict[milk].is_bought is True
    assert item_dict[eggs].is_bought is False


def test_complex_mixed_scenario():
    """Test complex mixed scenario with eating plan items, ad-hoc items, modifications, and removals."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000, flour: 750})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Modify milk
    shopping_list.change_item_amount(milk, create_amount(600))
    shopping_list.change_item_bought_status(milk, is_bought=True)

    # Remove eggs
    shopping_list.remove_item(eggs)

    # flour remains unchanged

    # Add ad-hoc items
    uncatalogued_id1 = create_uncatalogued_item_id("Paper Towels")
    uncatalogued_id2 = create_uncatalogued_item_id("Paper Napkins")
    shopping_list.add_item(uncatalogued_id1, create_amount(200))
    shopping_list.add_item(uncatalogued_id2, create_amount(100))
    shopping_list.change_item_bought_status(uncatalogued_id1, is_bought=True)

    # Remove one ad-hoc item
    shopping_list.remove_item(uncatalogued_id2)

    all_items = shopping_list.get_all_items()
    assert len(all_items) == 3  # milk, flour, uncatalogued_id1

    item_dict = {item.id: item for item in all_items}
    assert milk in item_dict
    assert flour in item_dict
    assert uncatalogued_id1 in item_dict
    assert eggs not in item_dict  # Removed
    assert uncatalogued_id2 not in item_dict  # Removed

    assert item_dict[milk].amount == create_amount(600)
    assert item_dict[milk].is_bought is True
    assert item_dict[flour].amount == create_amount(750)
    assert item_dict[flour].is_bought is False
    assert item_dict[uncatalogued_id1].amount == create_amount(200)
    assert item_dict[uncatalogued_id1].is_bought is True
