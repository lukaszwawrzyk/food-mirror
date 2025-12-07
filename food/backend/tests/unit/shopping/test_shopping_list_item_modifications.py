"""Unit tests for ShoppingList modifications - quantities, bought status, and renaming."""

import pytest
from foodapp.features.shopping.exceptions import (
    CannotRestoreAmountForUncataloguedItemError,
    DuplicateShoppingListItemError,
    DuplicateUncataloguedShoppingItemError,
    ShoppingListItemNotFoundError,
    ShoppingListItemNotInEatingPlanError,
    ShoppingListItemQuantityRequiredError,
)
from unit.shopping.shopping_list_fixtures import (
    create_amount,
    create_eating_plan_ingredients,
    create_item_change,
    create_product_item_id,
    create_shopping_list,
    create_uncatalogued_item_id,
    expect_modifications,
)


def test_change_item_amount_for_eating_plan_item():
    """Test changing item amount for eating plan item."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_amount(item_id, create_amount(750))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(750))})


def test_change_item_amount_for_ad_hoc_item():
    """Test changing item amount for ad-hoc item."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))
    shopping_list.change_item_amount(item_id, create_amount(400))

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(400))})


def test_add_uncatalogued_item_without_quantity():
    """Uncatalogued items may be added without specifying quantity."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Reusable Bag")

    shopping_list.add_item(item_id, None)

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=None)})


def test_change_uncatalogued_item_amount_to_none():
    """Clearing quantity for uncatalogued item should persist None."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(300))
    shopping_list.change_item_amount(item_id, None)

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=None)})


def test_add_product_item_without_quantity_raises_error():
    """Product items require specifying a quantity when added."""
    shopping_list = create_shopping_list()
    product_item = create_product_item_id()

    with pytest.raises(ShoppingListItemQuantityRequiredError):
        shopping_list.add_item(product_item, None)


def test_change_product_item_quantity_to_none_raises_error():
    """Clearing quantity for product items is not allowed."""
    product_item = create_product_item_id()
    eating_plan_ingredients = create_eating_plan_ingredients({product_item: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    with pytest.raises(ShoppingListItemQuantityRequiredError):
        shopping_list.change_item_amount(product_item, None)


def test_change_amount_of_non_existent_item_raises_error():
    """Test changing amount of non-existent item raises ShoppingListItemNotFoundError."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    with pytest.raises(ShoppingListItemNotFoundError):
        shopping_list.change_item_amount(item_id, create_amount(500))


def test_reset_item_amount_to_default():
    """Test resetting item amount to default removes user_quantity override."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # First override the quantity
    shopping_list.change_item_amount(item_id, create_amount(750))
    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(750))})

    # Then reset it
    shopping_list.reset_item_amount(item_id)

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=None)})


def test_reset_amount_for_uncatalogued_item_raises_error():
    """Test resetting amount for uncatalogued item raises CannotRestoreAmountForUncataloguedItemError."""
    shopping_list = create_shopping_list()
    item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(item_id, create_amount(200))

    with pytest.raises(CannotRestoreAmountForUncataloguedItemError) as exc_info:
        shopping_list.reset_item_amount(item_id)

    assert exc_info.value.params["raw_text"] == "Paper Towels"


def test_reset_amount_for_item_not_in_eating_plan_raises_error():
    """Test resetting amount for item not in eating plan raises ShoppingListItemNotInEatingPlanError."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    shopping_list.add_item(item_id, create_amount(500))

    with pytest.raises(ShoppingListItemNotInEatingPlanError):
        shopping_list.reset_item_amount(item_id)


def test_mark_item_as_bought():
    """Test marking item as bought."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_bought_status(item_id, is_bought=True)

    expect_modifications(shopping_list, {create_item_change(item_id, is_bought=True)})


def test_mark_item_as_not_bought():
    """Test marking item as not bought."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # First mark as bought
    shopping_list.change_item_bought_status(item_id, is_bought=True)
    # Then mark as not bought
    shopping_list.change_item_bought_status(item_id, is_bought=False)

    expect_modifications(shopping_list, {create_item_change(item_id, is_bought=False)})


def test_mark_non_existent_item_as_bought_raises_error():
    """Test marking non-existent item as bought raises ShoppingListItemNotFoundError."""
    shopping_list = create_shopping_list()
    item_id = create_product_item_id()

    with pytest.raises(ShoppingListItemNotFoundError):
        shopping_list.change_item_bought_status(item_id, is_bought=True)


def test_rename_uncatalogued_item():
    """Test renaming uncatalogued item."""
    shopping_list = create_shopping_list()
    old_item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(old_item_id, create_amount(200))
    shopping_list.rename_uncatalogued_item("Paper Towels", "Paper Napkins")

    new_item_id = create_uncatalogued_item_id("Paper Napkins")
    expect_modifications(shopping_list, {create_item_change(new_item_id, user_quantity=create_amount(200))})


def test_rename_uncatalogued_item_preserves_quantity_and_bought_status():
    """Test renaming uncatalogued item preserves quantity and bought status."""
    shopping_list = create_shopping_list()
    old_item_id = create_uncatalogued_item_id("Paper Towels")

    shopping_list.add_item(old_item_id, create_amount(200))
    shopping_list.change_item_bought_status(old_item_id, is_bought=True)
    shopping_list.rename_uncatalogued_item("Paper Towels", "Paper Napkins")

    new_item_id = create_uncatalogued_item_id("Paper Napkins")
    expect_modifications(
        shopping_list, {create_item_change(new_item_id, user_quantity=create_amount(200), is_bought=True)}
    )


def test_rename_to_existing_name_raises_error():
    """Test renaming to existing name raises DuplicateUncataloguedShoppingItemError."""
    shopping_list = create_shopping_list()
    item_id1 = create_uncatalogued_item_id("Paper Towels")
    item_id2 = create_uncatalogued_item_id("Paper Napkins")

    shopping_list.add_item(item_id1, create_amount(200))
    shopping_list.add_item(item_id2, create_amount(100))

    with pytest.raises(DuplicateUncataloguedShoppingItemError) as exc_info:
        shopping_list.rename_uncatalogued_item("Paper Towels", "Paper Napkins")

    assert exc_info.value.params["attempted_raw_text"] == "Paper Napkins"
    assert exc_info.value.params["existing_raw_text"] == "Paper Towels"


def test_rename_non_existent_item_raises_error():
    """Test renaming non-existent item raises ShoppingListItemNotFoundError."""
    shopping_list = create_shopping_list()

    with pytest.raises(ShoppingListItemNotFoundError):
        shopping_list.rename_uncatalogued_item("Non Existent", "New Name")


def test_change_amount_and_bought_status_together():
    """Test changing amount and bought status together for an item."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    shopping_list.change_item_amount(item_id, create_amount(750))
    shopping_list.change_item_bought_status(item_id, is_bought=True)

    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(750), is_bought=True)})


def test_ad_hoc_product_item_can_be_bought_and_removed_without_errors():
    # Eating plan contains one product (A)
    eating_plan_item = create_product_item_id()
    eating_plan_ingredients = create_eating_plan_ingredients({eating_plan_item: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Ad-hoc product (B) that is NOT part of the eating plan
    ad_hoc_item = create_product_item_id()

    # User adds ad-hoc product with a custom amount
    shopping_list.add_item(ad_hoc_item, create_amount(300))

    # User marks the ad-hoc product as bought — should NOT raise
    shopping_list.change_item_bought_status(ad_hoc_item, is_bought=True)

    # The modification should reflect both the custom quantity and bought status
    expect_modifications(
        shopping_list,
        {create_item_change(ad_hoc_item, user_quantity=create_amount(300), is_bought=True)},
    )

    # User removes the ad-hoc product — should NOT raise and should clear its modification
    shopping_list.remove_item(ad_hoc_item)

    # Since ad-hoc items are not from the eating plan, removing them should remove their modification entirely
    expect_modifications(shopping_list, set())


def test_ad_hoc_product_change_amount_updates_modification():
    """Changing amount of ad-hoc ProductShoppingListItem updates its modification."""
    eating_plan_item = create_product_item_id()
    eating_plan_ingredients = create_eating_plan_ingredients({eating_plan_item: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    ad_hoc_product = create_product_item_id()
    shopping_list.add_item(ad_hoc_product, create_amount(200))

    shopping_list.change_item_amount(ad_hoc_product, create_amount(450))

    expect_modifications(shopping_list, {create_item_change(ad_hoc_product, user_quantity=create_amount(450))})


def test_add_duplicate_ad_hoc_product_raises_error():
    """Adding same ad-hoc ProductShoppingListItem twice raises DuplicateShoppingListItemError."""
    shopping_list = create_shopping_list()
    ad_hoc_product = create_product_item_id()

    shopping_list.add_item(ad_hoc_product, create_amount(100))

    with pytest.raises(DuplicateShoppingListItemError):
        shopping_list.add_item(ad_hoc_product, create_amount(250))


def test_add_product_already_in_eating_plan_raises_duplicate_error():
    """Adding ProductShoppingListItem that exists in eating plan raises DuplicateShoppingListItemError."""
    product = create_product_item_id()
    eating_plan_ingredients = create_eating_plan_ingredients({product: 300})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    with pytest.raises(DuplicateShoppingListItemError):
        shopping_list.add_item(product, create_amount(150))


def test_reset_clears_ad_hoc_product_and_later_change_raises():
    """After reset, ad-hoc ProductShoppingListItem is gone; changing it raises not found."""
    shopping_list = create_shopping_list()
    ad_hoc_product = create_product_item_id()

    shopping_list.add_item(ad_hoc_product, create_amount(100))
    shopping_list.reset()

    with pytest.raises(ShoppingListItemNotFoundError):
        shopping_list.change_item_amount(ad_hoc_product, create_amount(200))


def test_remove_eating_plan_item_then_add_it_again_with_quantity():
    """Test removing eating plan item and re-adding it with user specified quantity."""
    item_id = create_product_item_id()

    eating_plan_ingredients = create_eating_plan_ingredients({item_id: 500})
    shopping_list = create_shopping_list(eating_plan_ingredients=eating_plan_ingredients)

    # Remove the item from eating plan
    shopping_list.remove_item(item_id)

    # Verify it's marked as removed
    expect_modifications(shopping_list, {create_item_change(item_id, is_removed=True)})

    # Add the same item again with custom quantity
    shopping_list.add_item(item_id, create_amount(750))

    # Should have user specified quantity, not be removed anymore
    expect_modifications(shopping_list, {create_item_change(item_id, user_quantity=create_amount(750))})

    # Verify the item appears in the list with the user quantity
    all_items = shopping_list.get_all_items()
    item = next(item for item in all_items if item.id == item_id)
    assert item.amount == create_amount(750)
    assert not item.is_bought
