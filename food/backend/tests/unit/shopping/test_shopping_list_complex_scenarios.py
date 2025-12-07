"""Unit tests for ShoppingList complex scenarios and real-world workflows."""

from datetime import date, timedelta

from foodapp.features.shopping.domain.shopping_list import ShoppingList
from unit.shopping.shopping_list_fixtures import (
    create_amount,
    create_date_range,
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
bread = create_product_item_id()
cheese = create_product_item_id()
butter = create_product_item_id()


def test_complete_workflow():
    """Test complete workflow: create → add items → modify quantities → mark bought → remove some."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000, flour: 750})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Add ad-hoc item
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")
    shopping_list.add_item(uncatalogued_id, create_amount(200))

    # Modify quantities
    shopping_list.change_item_amount(milk, create_amount(750))
    shopping_list.change_item_amount(uncatalogued_id, create_amount(300))

    # Mark some as bought
    shopping_list.change_item_bought_status(milk, is_bought=True)
    shopping_list.change_item_bought_status(eggs, is_bought=True)

    # Remove one
    shopping_list.remove_item(flour)

    # Verify final state
    expect_modifications(
        shopping_list,
        {
            create_item_change(milk, user_quantity=create_amount(750), is_bought=True),
            create_item_change(eggs, is_bought=True),
            create_item_change(flour, is_removed=True),
            create_item_change(uncatalogued_id, user_quantity=create_amount(300)),
        },
    )


def test_multiple_modifications_to_same_item():
    """Test multiple modifications to same item (quantity → bought → remove)."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Change quantity
    shopping_list.change_item_amount(milk, create_amount(750))
    expect_modifications(shopping_list, {create_item_change(milk, user_quantity=create_amount(750))})

    # Mark as bought
    shopping_list.change_item_bought_status(milk, is_bought=True)
    expect_modifications(shopping_list, {create_item_change(milk, user_quantity=create_amount(750), is_bought=True)})

    # Remove
    shopping_list.remove_item(milk)
    expect_modifications(
        shopping_list, {create_item_change(milk, user_quantity=create_amount(750), is_bought=True, is_removed=True)}
    )


def test_operating_on_list_with_mixed_eating_plan_and_ad_hoc_items():
    """Test operating on list with mixed eating plan and ad-hoc items."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Add ad-hoc item
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")
    shopping_list.add_item(uncatalogued_id, create_amount(200))

    # Modify eating plan item
    shopping_list.change_item_amount(milk, create_amount(750))
    shopping_list.change_item_bought_status(milk, is_bought=True)

    # Modify ad-hoc item
    shopping_list.change_item_amount(uncatalogued_id, create_amount(300))

    # Remove eating plan item (sets is_removed=True)
    shopping_list.remove_item(milk)

    # Remove ad-hoc item (removes from modifications)
    shopping_list.remove_item(uncatalogued_id)

    expect_modifications(
        shopping_list, {create_item_change(milk, user_quantity=create_amount(750), is_bought=True, is_removed=True)}
    )


def test_reset_all_modifications_returns_to_empty_state():
    """Test reset all modifications returns to empty state."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_amount(milk, create_amount(750))
    shopping_list.change_item_bought_status(eggs, is_bought=True)
    shopping_list.remove_item(milk)

    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")
    shopping_list.add_item(uncatalogued_id, create_amount(200))

    # Reset
    shopping_list.reset()

    expect_modifications(shopping_list, set())


def test_add_item_then_remove_then_add_again():
    """Test adding item, then removing it, then adding again."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))
    shopping_list.remove_item(item_id)

    expect_modifications(shopping_list, set())

    # Add again
    shopping_list.add_item(item_id, create_amount(300))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(300))})


def test_change_amount_then_reset_then_change_again():
    """Test changing amount, then resetting, then changing again."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Change amount
    shopping_list.change_item_amount(milk, create_amount(750))
    expect_modifications(shopping_list, {create_item_change(milk, user_quantity=create_amount(750))})

    # Reset
    shopping_list.reset_item_amount(milk)
    expect_modifications(shopping_list, {create_item_change(milk, user_quantity=None)})

    # Change again
    shopping_list.change_item_amount(milk, create_amount(600))
    expect_modifications(shopping_list, {create_item_change(milk, user_quantity=create_amount(600))})


def test_complex_carry_over_scenario_with_unpurchased_items():
    """Test complex carry-over scenario with unpurchased items."""
    # Create previous list
    previous_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())
    previous_eating_plan = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    previous_list = create_shopping_list(eating_plan_ingredients=previous_eating_plan, date_range=previous_date_range)

    # Mark some as bought, some not
    previous_list.change_item_bought_status(milk, is_bought=True)
    previous_list.change_item_bought_status(eggs, is_bought=False)

    # Add ad-hoc item and mark as not bought
    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")
    previous_list.add_item(uncatalogued_id, create_amount(200))
    previous_list.change_item_bought_status(uncatalogued_id, is_bought=False)

    # Create new list with carry-over
    new_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    new_eating_plan = create_eating_plan_ingredients({flour: 800})
    new_list = ShoppingList.create(
        date_range=new_date_range,
        eating_plan_ingredients=new_eating_plan,
        current_list=previous_list,
        carry_over_unpurchased=True,
    )

    expect_modifications(
        new_list,
        {
            create_item_change(eggs, user_quantity=create_amount(1000)),
            create_item_change(uncatalogued_id, user_quantity=create_amount(200)),
        },
    )


def test_get_unpurchased_items_returns_correct_subset():
    """Test get_unpurchased_items() returns correct subset."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500, eggs: 1000})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_bought_status(milk, is_bought=True)
    shopping_list.change_item_bought_status(eggs, is_bought=False)

    uncatalogued_id = create_uncatalogued_item_id("Paper Towels")
    shopping_list.add_item(uncatalogued_id, create_amount(200))
    shopping_list.change_item_bought_status(uncatalogued_id, is_bought=False)

    unpurchased_items = shopping_list.get_unpurchased_items()
    assert {item.id for item in unpurchased_items} == {eggs, uncatalogued_id}


def test_carry_over_with_quantity_summing():
    """Test carry-over sums quantities when item exists in both previous list and new eating plan."""
    # Create previous list with milk (500g, not bought)
    previous_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())
    previous_eating_plan = create_eating_plan_ingredients({milk: 500})
    previous_list = create_shopping_list(eating_plan_ingredients=previous_eating_plan, date_range=previous_date_range)

    # Mark milk as not bought (will be carried over)
    previous_list.change_item_bought_status(milk, is_bought=False)

    # Create new list with milk (800g) and carry-over enabled
    # Expected: milk should appear with 1300g (500 from carry-over + 800 from new plan)
    new_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    new_eating_plan = create_eating_plan_ingredients({milk: 800})
    new_list = ShoppingList.create(
        date_range=new_date_range,
        eating_plan_ingredients=new_eating_plan,
        current_list=previous_list,
        carry_over_unpurchased=True,
    )

    # Verify that the modification reflects the summed quantity
    expect_modifications(
        new_list,
        {
            create_item_change(milk, user_quantity=create_amount(1300)),
        },
    )

    # Also verify through get_all_items() that the quantity is correctly displayed
    all_items = new_list.get_all_items()
    assert len(all_items) == 1
    assert all_items[0].id == milk
    assert all_items[0].amount == create_amount(1300)


def test_get_unpurchased_items_includes_ad_hoc_product_item():
    """get_unpurchased_items() should include ad-hoc ProductShoppingListItem when not bought."""
    eating_plan_ingredients = create_eating_plan_ingredients({milk: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    ad_hoc_product = create_product_item_id()
    shopping_list.add_item(ad_hoc_product, create_amount(200))

    shopping_list.change_item_bought_status(milk, is_bought=True)
    shopping_list.change_item_bought_status(ad_hoc_product, is_bought=False)

    unpurchased = shopping_list.get_unpurchased_items()
    assert {item.id for item in unpurchased} == {ad_hoc_product}


def test_carry_over_unpurchased_ad_hoc_product_item():
    """Unpurchased ad-hoc ProductShoppingListItem should carry over into the new list."""
    previous_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())
    previous_eating_plan = create_eating_plan_ingredients({milk: 500})
    previous_list = create_shopping_list(eating_plan_ingredients=previous_eating_plan, date_range=previous_date_range)

    ad_hoc_product = create_product_item_id()
    previous_list.add_item(ad_hoc_product, create_amount(300))
    previous_list.change_item_bought_status(ad_hoc_product, is_bought=False)
    # Mark the eating plan item as bought so only the ad-hoc product carries over
    previous_list.change_item_bought_status(milk, is_bought=True)

    new_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    new_list = ShoppingList.create(date_range=new_date_range, current_list=previous_list, carry_over_unpurchased=True)

    expect_modifications(new_list, {create_item_change(ad_hoc_product, user_quantity=create_amount(300))})


def test_carry_over_merges_with_eating_plan_for_ad_hoc_product_item():
    """If the new eating plan contains the same product, carry-over sum should be applied."""
    previous_date_range = create_date_range(start_date=date.today() - timedelta(days=7), end_date=date.today())
    ad_hoc_product = create_product_item_id()
    previous_list = create_shopping_list(date_range=previous_date_range)
    previous_list.add_item(ad_hoc_product, create_amount(300))
    previous_list.change_item_bought_status(ad_hoc_product, is_bought=False)

    new_date_range = create_date_range(start_date=date.today(), end_date=date.today() + timedelta(days=7))
    new_eating_plan = create_eating_plan_ingredients({ad_hoc_product: 200})
    new_list = ShoppingList.create(
        date_range=new_date_range,
        eating_plan_ingredients=new_eating_plan,
        current_list=previous_list,
        carry_over_unpurchased=True,
    )

    expect_modifications(new_list, {create_item_change(ad_hoc_product, user_quantity=create_amount(500))})
