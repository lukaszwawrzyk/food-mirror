# gazelle:include_dep //food/backend/tests:conftest
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from uuid import uuid4

import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.domain import (
    CellCoord,
    CellPlacement,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    RecipeSourceFromTemplate,
)
from foodapp.features.eating_plan_integration.dtos import AddMealsRequest
from foodapp.features.meal_slots.domain import MealSlot, MealSlotId
from foodapp.features.product_categories.domain import ProductCategory
from foodapp.features.products.domain import Nutrients, Product, ProductId
from foodapp.features.products.dtos import CreateProductCategoryRequest, CreateProductRequest
from foodapp.features.products.views import ProductCategoryView
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.shopping.domain import (
    DateRange,
    ProductShoppingListItem,
    UncataloguedShoppingListItem,
)
from foodapp.features.shopping.dtos import (
    AddItemRequest,
    ChangeItemAmountRequest,
    ChangeItemBoughtStatusRequest,
    ChangeUncataloguedItemNameRequest,
    CreateShoppingListRequest,
    RemoveItemRequest,
    ResetItemAmountRequest,
    UnpurchasedItemsResponse,
)
from foodapp.features.shopping.views import (
    ShoppingItemSourceView,
    ShoppingListCategoryView,
    ShoppingListItemView,
    ShoppingListView,
)
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.domain import UserId
from foodapp.features.users.dtos import UserView
from framework.api_client import ApiClient


async def setup_meal_plan(
    rest: ApiClient,
    meal_date: date,
    products_with_categories: list[tuple[str, Decimal, str | None]],  # [(name, mass_grams, category_name)]
    recipe_name: str,
    slot_name: str = "Dinner",
) -> tuple[list[Product], list[ProductCategoryView], RecipeTemplateDetailView, UserId, MealSlotId]:
    """
    Creates categories, products, recipe template, and adds meal to eating plan.
    Returns products, categories, template, user_id, slot_id for assertions.
    """
    # Get user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    assert len(users) > 0
    user_id = users[0].id

    # Get meal slot
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    slot = next(s for s in slots if s.name.lower() == slot_name.lower())

    # Create categories (unique)
    category_names = {cat_name for _, _, cat_name in products_with_categories if cat_name is not None}
    categories_map = {}
    categories_list = []
    for cat_name in sorted(category_names):  # Sort for consistent order
        cat_resp = await rest.post(
            "/products/categories",
            CreateProductCategoryRequest(name=cat_name),
        )
        cat_resp.assert_status_code(HttpStatus.CREATED)
        cat_view = cat_resp.entity(ProductCategoryView)
        categories_map[cat_name] = cat_view
        categories_list.append(cat_view)

    # Create products
    products = []
    ingredients = []
    for prod_name, mass_grams, cat_name in products_with_categories:
        category_id = categories_map[cat_name].id if cat_name else None
        prod_resp = await rest.post(
            "/products",
            CreateProductRequest(
                name=prod_name,
                category_id=category_id,
                nutrients=Nutrients(
                    kcal=100,
                    protein=Decimal("10"),
                    fat=Decimal("5"),
                    carbs=Decimal("20"),
                ),
            ),
        )
        prod_resp.assert_status_code(HttpStatus.CREATED)
        product = prod_resp.entity(Product)
        products.append(product)
        ingredients.append(RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(mass_grams)))

    # Create recipe template
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name=recipe_name,
            allowed_slot_ids=[slot.id],
            ingredients=ingredients,
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal to eating plan
    add_meals_req = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template.template_id),
        link_info=LinkInfo(mode=LinkMode.AUTO, start=meal_date, end=meal_date),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=meal_date, slot_id=slot.id)]),
    )
    meals_resp = await rest.post("/eating-plan/meals", add_meals_req)
    meals_resp.assert_status_code(HttpStatus.CREATED)

    return products, categories_list, template, user_id, slot.id


@pytest.mark.asyncio
async def test_shopping_list_complete_lifecycle(rest: ApiClient):
    """
    Complete lifecycle test covering all shopping list operations with errors:
    - CREATE list with multiple sources
    - ADD items (product + uncatalogued) + duplicate errors
    - CHANGE AMOUNT + errors
    - MARK BOUGHT
    - REMOVE items + errors
    - RESTORE AMOUNT + errors
    - RENAME uncatalogued + errors
    - GET unpurchased
    - RESET list
    - DELETE list + operations on deleted list
    """

    period_start = date.today()
    period_end = period_start + timedelta(days=3)

    # ==================== SETUP: Create 2 recipes with shared product ====================

    # Recipe 1 "Breakfast": Milk(300g, Dairy), Rice(150g, Grains) on period_start
    products_r1, categories, template1, user_id, slot_id = await setup_meal_plan(
        rest,
        period_start,
        [("Milk", Decimal("300"), "Dairy"), ("Rice", Decimal("150"), "Grains")],
        "Breakfast",
    )
    milk, rice = products_r1
    dairy_cat = categories[0]  # "Dairy" (alphabetically first)
    grains_cat = categories[1]  # "Grains"

    # Recipe 2 "Lunch": Milk(200g, Dairy), Bread(100g, None) on period_start+1
    # Create Bread product (without category)
    bread_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Bread",
            nutrients=Nutrients(kcal=265, protein=Decimal("8.5"), fat=Decimal("3.3"), carbs=Decimal("49.0")),
        ),
    )
    bread_resp.assert_status_code(HttpStatus.CREATED)
    bread = bread_resp.entity(Product)

    # Get meal slot
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create recipe template for Lunch (reuse milk, add bread)
    template2_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Lunch",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=milk.id, amount=ProductAmount.of_grams(200)),
                RecipeTemplateIngredient(product_id=bread.id, amount=ProductAmount.of_grams(100)),
            ],
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template2_resp.assert_status_code(HttpStatus.CREATED)
    template2 = template2_resp.entity(RecipeTemplateDetailView)

    # Add meal to eating plan
    add_meals2_req = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template2.template_id),
        link_info=LinkInfo(
            mode=LinkMode.AUTO, start=period_start + timedelta(days=1), end=period_start + timedelta(days=1)
        ),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=period_start + timedelta(days=1), slot_id=dinner_slot.id)]),
    )
    meals2_resp = await rest.post("/eating-plan/meals", add_meals2_req)
    meals2_resp.assert_status_code(HttpStatus.CREATED)

    # ==================== 1. CREATE shopping list + verify full structure ====================

    create_req = CreateShoppingListRequest(
        date_range=DateRange(start_date=period_start, end_date=period_end),
        carry_over_unpurchased=False,
    )
    create_resp = await rest.post("/shopping", create_req)
    create_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # GET and verify COMPLETE structure
    list_resp = await rest.get("/shopping/latest")
    list_resp.assert_status_code(HttpStatus.OK)
    shopping_list = list_resp.entity(ShoppingListView)

    # Build expected with full construction
    expected = ShoppingListView(
        date_range=DateRange(start_date=period_start, end_date=period_end),
        categories=[
            ShoppingListCategoryView(
                category=ProductCategory(id=dairy_cat.id, name="Dairy"),
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=milk.id),
                        name="Milk",
                        amount=ProductAmount.of_grams(500),  # 300 + 200 from both recipes
                        is_bought=False,
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Breakfast",
                                planned_date=period_start,
                                amount=ProductAmount.of_grams(300),
                                servings=Decimal("1"),
                            ),
                            ShoppingItemSourceView(
                                recipe_name="Lunch",
                                planned_date=period_start + timedelta(days=1),
                                amount=ProductAmount.of_grams(200),
                                servings=Decimal("1"),
                            ),
                        ],
                        product=milk,
                    )
                ],
            ),
            ShoppingListCategoryView(
                category=ProductCategory(id=grains_cat.id, name="Grains"),
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=rice.id),
                        name="Rice",
                        amount=ProductAmount.of_grams(150),
                        is_bought=False,
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Breakfast",
                                planned_date=period_start,
                                amount=ProductAmount.of_grams(150),
                                servings=Decimal("1"),
                            )
                        ],
                        product=rice,
                    )
                ],
            ),
            ShoppingListCategoryView(
                category=None,  # "Other" category
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=bread.id),
                        name="Bread",
                        amount=ProductAmount.of_grams(100),
                        is_bought=False,
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Lunch",
                                planned_date=period_start + timedelta(days=1),
                                amount=ProductAmount.of_grams(100),
                                servings=Decimal("1"),
                            )
                        ],
                        product=bread,
                    )
                ],
            ),
        ],
    )
    assert shopping_list == expected

    # ❌ Try create duplicate list
    duplicate_resp = await rest.post("/shopping", create_req)
    duplicate_resp.assert_status_code(HttpStatus.CONFLICT)
    error = duplicate_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.list.exists"
    assert error.error.params == {"from_date": period_start.isoformat(), "to_date": period_end.isoformat()}

    # ==================== 2. ADD items (product + uncatalogued) with errors ====================

    # ✓ Add ad-hoc product item (Eggs - NOT in meal plan)
    eggs_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Eggs",
            nutrients=Nutrients(kcal=155, protein=Decimal("13"), fat=Decimal("11"), carbs=Decimal("1.1")),
        ),
    )
    eggs_resp.assert_status_code(HttpStatus.CREATED)
    eggs = eggs_resp.entity(Product)

    # ❌ Try add product without quantity
    missing_quantity_product = AddItemRequest(
        id=ProductShoppingListItem(product_id=eggs.id),
        amount=None,
    )
    missing_quantity_resp = await rest.post("/shopping/latest/items", missing_quantity_product)
    missing_quantity_resp.assert_status_code(HttpStatus.BAD_REQUEST)
    error = missing_quantity_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.quantity_required"

    add_eggs_req = AddItemRequest(
        id=ProductShoppingListItem(product_id=eggs.id),
        amount=ProductAmount.of_grams(360),
    )
    add_eggs_resp = await rest.post("/shopping/latest/items", add_eggs_req)
    add_eggs_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ❌ Try add duplicate product item
    dup_eggs_resp = await rest.post("/shopping/latest/items", add_eggs_req)
    dup_eggs_resp.assert_status_code(HttpStatus.CONFLICT)
    error = dup_eggs_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.duplicate"

    # ✓ Add uncatalogued item
    add_uncatalogued = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="Paper Towels"),
        amount=None,
    )
    add_unc_resp = await rest.post("/shopping/latest/items", add_uncatalogued)
    add_unc_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ❌ Try add duplicate uncatalogued (case-insensitive)
    dup_uncatalogued = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="paper towels"),
        amount=None,
    )
    dup_unc_resp = await rest.post("/shopping/latest/items", dup_uncatalogued)
    dup_unc_resp.assert_status_code(HttpStatus.CONFLICT)
    error = dup_unc_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.duplicate"
    assert error.error.params == {"item_id": "paper towels"}

    # ❌ Try add non-existent product
    fake_product_id = ProductId(uuid4())
    add_fake = AddItemRequest(
        id=ProductShoppingListItem(product_id=fake_product_id),
        amount=ProductAmount.of_grams(100),
    )
    add_fake_resp = await rest.post("/shopping/latest/items", add_fake)
    add_fake_resp.assert_status_code(HttpStatus.NOT_FOUND)
    error = add_fake_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.product.not_found"

    # Verify all items present
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)

    # Find "Other" category and verify Eggs and Paper Towels
    other_category = next(cat for cat in shopping_list.categories if cat.category is None)
    eggs_item = next(item for item in other_category.items if item.name == "Eggs")
    paper_item = next(item for item in other_category.items if item.name == "Paper Towels")

    assert eggs_item == ShoppingListItemView(
        id=ProductShoppingListItem(product_id=eggs.id),
        name="Eggs",
        amount=ProductAmount.of_grams(360),
        is_bought=False,
        is_overridden=False,
        sources=[],  # Ad-hoc item has no sources
        product=eggs,
    )
    assert paper_item.id == UncataloguedShoppingListItem(raw_text="Paper Towels")
    assert paper_item.name == "Paper Towels"
    assert paper_item.amount is None
    assert paper_item.is_bought is False
    assert paper_item.is_overridden is False
    assert paper_item.sources == []

    # ==================== 3. CHANGE AMOUNT with errors ====================

    # ✓ Change Milk quantity (override calculated)
    change_milk = ChangeItemAmountRequest(
        id=ProductShoppingListItem(product_id=milk.id),
        amount=ProductAmount.of_grams(1000),
    )
    change_resp = await rest.post("/shopping/latest/items/amount", change_milk)
    change_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify is_overridden=True
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    dairy_category = next(cat for cat in shopping_list.categories if cat.category and cat.category.name == "Dairy")
    milk_item = dairy_category.items[0]

    assert milk_item.amount.to_grams() == Decimal("1000")
    assert milk_item.is_overridden is True
    assert len(milk_item.sources) == 2  # Sources unchanged

    # ❌ Try change product quantity without amount
    change_milk_missing = ChangeItemAmountRequest(
        id=ProductShoppingListItem(product_id=milk.id),
        amount=None,
    )
    change_milk_missing_resp = await rest.post("/shopping/latest/items/amount", change_milk_missing)
    change_milk_missing_resp.assert_status_code(HttpStatus.BAD_REQUEST)
    error = change_milk_missing_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.quantity_required"

    # ✓ Change uncatalogued quantity
    change_paper = ChangeItemAmountRequest(
        id=UncataloguedShoppingListItem(raw_text="Paper Towels"),
        amount=ProductAmount.of_grams(800),
    )
    change_paper_resp = await rest.post("/shopping/latest/items/amount", change_paper)
    change_paper_resp.assert_status_code(HttpStatus.NO_CONTENT)

    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    other_category = next(cat for cat in shopping_list.categories if cat.category is None)
    paper_item = next(item for item in other_category.items if item.name == "Paper Towels")
    assert paper_item.amount and paper_item.amount.to_grams() == Decimal("800")

    # ✓ Clear uncatalogued quantity (allow missing amount)
    clear_paper_quantity = ChangeItemAmountRequest(
        id=UncataloguedShoppingListItem(raw_text="Paper Towels"),
        amount=None,
    )
    clear_paper_resp = await rest.post("/shopping/latest/items/amount", clear_paper_quantity)
    clear_paper_resp.assert_status_code(HttpStatus.NO_CONTENT)

    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    other_category = next(cat for cat in shopping_list.categories if cat.category is None)
    paper_item = next(item for item in other_category.items if item.name == "Paper Towels")
    assert paper_item.amount is None

    # ❌ Try change non-existent item
    change_fake = ChangeItemAmountRequest(
        id=ProductShoppingListItem(product_id=ProductId(uuid4())),
        amount=ProductAmount.of_grams(100),
    )
    change_fake_resp = await rest.post("/shopping/latest/items/amount", change_fake)
    change_fake_resp.assert_status_code(HttpStatus.NOT_FOUND)
    error = change_fake_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.not_found"

    # ==================== 4. MARK BOUGHT ====================

    # ✓ Mark Rice as bought
    bought_req = ChangeItemBoughtStatusRequest(
        id=ProductShoppingListItem(product_id=rice.id),
        is_bought=True,
    )
    bought_resp = await rest.post("/shopping/latest/items/bought", bought_req)
    bought_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ✓ Mark Paper Towels as bought
    bought_paper = ChangeItemBoughtStatusRequest(
        id=UncataloguedShoppingListItem(raw_text="Paper Towels"),
        is_bought=True,
    )
    bought_paper_resp = await rest.post("/shopping/latest/items/bought", bought_paper)
    bought_paper_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)

    grains_category = next(cat for cat in shopping_list.categories if cat.category and cat.category.name == "Grains")
    rice_item = grains_category.items[0]
    assert rice_item.is_bought is True

    other_category = next(cat for cat in shopping_list.categories if cat.category is None)
    paper_item = next(item for item in other_category.items if item.name == "Paper Towels")
    assert paper_item.is_bought is True

    # ❌ Try mark non-existent item
    bought_fake = ChangeItemBoughtStatusRequest(
        id=ProductShoppingListItem(product_id=ProductId(uuid4())),
        is_bought=True,
    )
    bought_fake_resp = await rest.post("/shopping/latest/items/bought", bought_fake)
    bought_fake_resp.assert_status_code(HttpStatus.NOT_FOUND)

    # ==================== 5. REMOVE items with errors ====================

    # ✓ Remove Bread (from eating plan) - should set is_removed=True internally
    remove_bread = RemoveItemRequest(id=ProductShoppingListItem(product_id=bread.id))
    remove_bread_resp = await rest.post("/shopping/latest/items/remove", remove_bread)
    remove_bread_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify Bread not in list anymore
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    other_category = next((cat for cat in shopping_list.categories if cat.category is None), None)
    if other_category:
        bread_items = [item for item in other_category.items if item.name == "Bread"]
        assert len(bread_items) == 0

    # ✓ Remove Eggs (ad-hoc product) - should delete from modifications
    remove_eggs = RemoveItemRequest(id=ProductShoppingListItem(product_id=eggs.id))
    remove_eggs_resp = await rest.post("/shopping/latest/items/remove", remove_eggs)
    remove_eggs_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ✓ Remove Paper Towels (uncatalogued) - should delete from modifications
    remove_paper = RemoveItemRequest(id=UncataloguedShoppingListItem(raw_text="Paper Towels"))
    remove_paper_resp = await rest.post("/shopping/latest/items/remove", remove_paper)
    remove_paper_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify all removed from "Other"
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    other_category = next((cat for cat in shopping_list.categories if cat.category is None), None)
    # "Other" category should not exist anymore (all items removed)
    assert other_category is None

    # ❌ Try remove non-existent item
    remove_fake = RemoveItemRequest(id=ProductShoppingListItem(product_id=ProductId(uuid4())))
    remove_fake_resp = await rest.post("/shopping/latest/items/remove", remove_fake)
    remove_fake_resp.assert_status_code(HttpStatus.NOT_FOUND)

    # ==================== 6. RESTORE AMOUNT with errors ====================

    # ✓ Restore Milk amount (was overridden to 1000, should go back to 500)
    restore_milk = ResetItemAmountRequest(id=ProductShoppingListItem(product_id=milk.id))
    restore_milk_resp = await rest.post("/shopping/latest/items/amount/reset", restore_milk)
    restore_milk_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify is_overridden=False and quantity back to calculated
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    dairy_category = next(cat for cat in shopping_list.categories if cat.category and cat.category.name == "Dairy")
    milk_item = dairy_category.items[0]

    assert milk_item.amount.to_grams() == Decimal("500")  # Back to calculated
    assert milk_item.is_overridden is False
    assert len(milk_item.sources) == 2  # Sources unchanged

    # ❌ Try restore uncatalogued item
    restore_uncatalogued = ResetItemAmountRequest(id=UncataloguedShoppingListItem(raw_text="Some Item"))
    restore_unc_resp = await rest.post("/shopping/latest/items/amount/reset", restore_uncatalogued)
    restore_unc_resp.assert_status_code(HttpStatus.BAD_REQUEST)
    error = restore_unc_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.cannot_restore_uncatalogued"

    # ❌ Try restore ad-hoc product (not in eating plan)
    # First add Eggs back
    add_eggs_resp = await rest.post("/shopping/latest/items", add_eggs_req)
    add_eggs_resp.assert_status_code(HttpStatus.NO_CONTENT)

    restore_eggs = ResetItemAmountRequest(id=ProductShoppingListItem(product_id=eggs.id))
    restore_eggs_resp = await rest.post("/shopping/latest/items/amount/reset", restore_eggs)
    restore_eggs_resp.assert_status_code(HttpStatus.NOT_FOUND)
    error = restore_eggs_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.not_in_eating_plan"

    # ==================== 7. RENAME uncatalogued with errors ====================

    # ✓ Add uncatalogued item with typo
    add_typo = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="Chees"),
        amount=ProductAmount.of_grams(200),
    )
    add_typo_resp = await rest.post("/shopping/latest/items", add_typo)
    add_typo_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ✓ Rename to correct spelling
    rename_req = ChangeUncataloguedItemNameRequest(old_name="Chees", new_name="Cheese")
    rename_resp = await rest.patch("/shopping/latest/items/uncatalogued-name", rename_req)
    rename_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify renamed
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)
    other_category = next(cat for cat in shopping_list.categories if cat.category is None)
    cheese_item = next(item for item in other_category.items if item.name == "Cheese")
    assert cheese_item.name == "Cheese"
    assert cheese_item.amount.to_grams() == Decimal("200")

    # ❌ Try rename to existing item (case-insensitive)
    add_another = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="Butter"),
        amount=ProductAmount.of_grams(100),
    )
    await rest.post("/shopping/latest/items", add_another)

    rename_conflict = ChangeUncataloguedItemNameRequest(old_name="Cheese", new_name="butter")
    rename_conflict_resp = await rest.patch("/shopping/latest/items/uncatalogued-name", rename_conflict)
    rename_conflict_resp.assert_status_code(HttpStatus.CONFLICT)
    error = rename_conflict_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.item.uncatalogued_duplicate"

    # ❌ Try rename non-existent item
    rename_fake = ChangeUncataloguedItemNameRequest(old_name="Does Not Exist", new_name="Something")
    rename_fake_resp = await rest.patch("/shopping/latest/items/uncatalogued-name", rename_fake)
    rename_fake_resp.assert_status_code(HttpStatus.NOT_FOUND)

    # ==================== 8. GET unpurchased items ====================

    unpurchased_resp = await rest.get("/shopping/latest/items/unpurchased")
    unpurchased_resp.assert_status_code(HttpStatus.OK)
    unpurchased_items = unpurchased_resp.entity(UnpurchasedItemsResponse)

    # Verify only unbought items (Rice was bought, others not)
    expected_unbought = {
        ProductShoppingListItem(product_id=milk.id),
        ProductShoppingListItem(product_id=eggs.id),
        UncataloguedShoppingListItem(raw_text="Cheese"),
        UncataloguedShoppingListItem(raw_text="Butter"),
    }
    actual_names = {item.id for item in unpurchased_items.items}
    assert actual_names == expected_unbought

    # ==================== 9. RESET list ====================

    reset_resp = await rest.post("/shopping/latest/reset")
    reset_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify back to original calculated state
    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)

    expected_after_reset = ShoppingListView(
        date_range=DateRange(start_date=period_start, end_date=period_end),
        categories=[
            ShoppingListCategoryView(
                category=ProductCategory(id=dairy_cat.id, name="Dairy"),
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=milk.id),
                        name="Milk",
                        amount=ProductAmount.of_grams(500),
                        is_bought=False,  # Reset
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Breakfast",
                                planned_date=period_start,
                                amount=ProductAmount.of_grams(300),
                                servings=Decimal("1"),
                            ),
                            ShoppingItemSourceView(
                                recipe_name="Lunch",
                                planned_date=period_start + timedelta(days=1),
                                amount=ProductAmount.of_grams(200),
                                servings=Decimal("1"),
                            ),
                        ],
                        product=milk,
                    )
                ],
            ),
            ShoppingListCategoryView(
                category=ProductCategory(id=grains_cat.id, name="Grains"),
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=rice.id),
                        name="Rice",
                        amount=ProductAmount.of_grams(150),
                        is_bought=False,  # Reset (was bought)
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Breakfast",
                                planned_date=period_start,
                                amount=ProductAmount.of_grams(150),
                                servings=Decimal("1"),
                            )
                        ],
                        product=rice,
                    )
                ],
            ),
            ShoppingListCategoryView(
                category=None,  # "Other" - Bread is back
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=bread.id),
                        name="Bread",
                        amount=ProductAmount.of_grams(100),
                        is_bought=False,
                        is_overridden=False,
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Lunch",
                                planned_date=period_start + timedelta(days=1),
                                amount=ProductAmount.of_grams(100),
                                servings=Decimal("1"),
                            )
                        ],
                        product=bread,
                    )
                ],
            ),
        ],
    )
    assert shopping_list == expected_after_reset

    # ==================== 10. DELETE list ====================

    # ✓ Delete shopping list
    delete_resp = await rest.delete("/shopping/latest")
    delete_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify GET returns None
    list_resp = await rest.get("/shopping/latest")
    list_resp.assert_status_code(HttpStatus.OK)
    assert list_resp.json() is None

    # ❌ Try operations on deleted list
    add_item_req = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="Test"),
        amount=ProductAmount.of_grams(100),
    )
    add_deleted_resp = await rest.post("/shopping/latest/items", add_item_req)
    add_deleted_resp.assert_status_code(HttpStatus.NOT_FOUND)
    error = add_deleted_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.list.not_found"

    # ❌ Try reset on deleted list
    reset_deleted = await rest.post("/shopping/latest/reset")
    reset_deleted.assert_status_code(HttpStatus.NOT_FOUND)

    # ✓ Delete again (idempotent - no error)
    delete_again = await rest.delete("/shopping/latest")
    delete_again.assert_status_code(HttpStatus.NOT_FOUND)
    error = delete_again.entity(ErrorResponse)
    assert error.error.message_key == "shopping.list.not_found"


__all__ = ["test_shopping_list_complete_lifecycle"]
