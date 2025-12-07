# gazelle:include_dep //food/backend/tests:conftest
from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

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
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductCategoryRequest, CreateProductRequest
from foodapp.features.products.views import ProductCategoryView
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.shopping.domain import (
    DateRange,
    ProductShoppingListItem,
    ShoppingListItem,
    UncataloguedShoppingListItem,
)
from foodapp.features.shopping.dtos import (
    AddItemRequest,
    ChangeItemBoughtStatusRequest,
    CreateShoppingListRequest,
    UnpurchasedItemsResponse,
)
from foodapp.features.shopping.views import (
    ShoppingItemSourceView,
    ShoppingListCategoryView,
    ShoppingListItemView,
    ShoppingListView,
)
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.dtos import UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_carry_over_unpurchased_items(rest: ApiClient):
    """
    Test carry-over of unpurchased items from one shopping list to the next:
    - Create meal plan for period 1
    - Create shopping list for period 1
    - Mark some items as bought, leave others
    - Get unpurchased items
    - Create shopping list for period 2 with carry-over
    - Verify unpurchased items are included with summed quantities
    - Verify bought items are NOT carried over
    - Test duplicate and older list errors
    """

    # ==================== SETUP ====================

    # Create category
    dairy_cat_resp = await rest.post("/products/categories", CreateProductCategoryRequest(name="Dairy"))
    dairy_cat_resp.assert_status_code(HttpStatus.CREATED)
    dairy_cat = dairy_cat_resp.entity(ProductCategoryView)

    # Create products
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken Breast",
            category_id=dairy_cat.id,
            nutrients=Nutrients(kcal=165, protein=Decimal("31"), fat=Decimal("3.6"), carbs=Decimal("0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    rice_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Rice",
            nutrients=Nutrients(kcal=130, protein=Decimal("2.7"), fat=Decimal("0.3"), carbs=Decimal("28")),
        ),
    )
    rice_resp.assert_status_code(HttpStatus.CREATED)
    rice = rice_resp.entity(Product)

    # Get user and slot
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create recipe
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Dinner",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
                RecipeTemplateIngredient(product_id=rice.id, amount=ProductAmount.of_grams(150)),
            ],
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Period 1
    period1_start = date.today()
    period1_end = period1_start + timedelta(days=3)

    # Add meal to period 1
    add_meals_p1 = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template.template_id),
        link_info=LinkInfo(mode=LinkMode.AUTO, start=period1_start, end=period1_end),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=period1_start, slot_id=dinner_slot.id)]),
    )
    meals_p1_resp = await rest.post("/eating-plan/meals", add_meals_p1)
    meals_p1_resp.assert_status_code(HttpStatus.CREATED)

    # ==================== 1. Create list period 1 ====================

    create_p1 = CreateShoppingListRequest(
        date_range=DateRange(start_date=period1_start, end_date=period1_end),
        carry_over_unpurchased=False,
    )
    create_p1_resp = await rest.post("/shopping", create_p1)
    create_p1_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 2. Mark Chicken bought, leave Rice ====================

    list_resp = await rest.get("/shopping/latest")
    list_resp.assert_status_code(HttpStatus.OK)
    shopping_list_p1 = list_resp.entity(ShoppingListView)

    # Find chicken item (in Dairy category)
    dairy_category = next(cat for cat in shopping_list_p1.categories if cat.category and cat.category.name == "Dairy")
    chicken_item = dairy_category.items[0]

    bought_chicken = ChangeItemBoughtStatusRequest(id=chicken_item.id, is_bought=True)
    bought_resp = await rest.post("/shopping/latest/items/bought", bought_chicken)
    bought_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 3. Get unpurchased items ====================

    unpurchased_resp = await rest.get("/shopping/latest/items/unpurchased")
    unpurchased_resp.assert_status_code(HttpStatus.OK)
    unpurchased_view = unpurchased_resp.entity(UnpurchasedItemsResponse)
    assert unpurchased_view == UnpurchasedItemsResponse(
        items=[ShoppingListItem(id=ProductShoppingListItem(product_id=rice.id), amount=ProductAmount.of_grams(150))]
    )

    # ==================== 4. Create period 2 meal plan ====================

    period2_start = period1_end + timedelta(days=1)
    period2_end = period2_start + timedelta(days=3)

    add_meals_p2 = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template.template_id),
        link_info=LinkInfo(mode=LinkMode.AUTO, start=period2_start, end=period2_end),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=period2_start, slot_id=dinner_slot.id)]),
    )
    meals_p2_resp = await rest.post("/eating-plan/meals", add_meals_p2)
    meals_p2_resp.assert_status_code(HttpStatus.CREATED)

    # ==================== 5. Create list period 2 WITH carry_over=True ====================

    create_p2 = CreateShoppingListRequest(
        date_range=DateRange(start_date=period2_start, end_date=period2_end),
        carry_over_unpurchased=True,
    )
    create_p2_resp = await rest.post("/shopping", create_p2)
    create_p2_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 6. Verify carried over items ====================

    list_p2_resp = await rest.get("/shopping/latest")
    list_p2_resp.assert_status_code(HttpStatus.OK)
    shopping_list_p2 = list_p2_resp.entity(ShoppingListView)

    # Chicken: NOT carried (was bought), only from period 2
    dairy_cat_p2 = next(cat for cat in shopping_list_p2.categories if cat.category and cat.category.name == "Dairy")
    chicken_item_p2 = dairy_cat_p2.items[0]

    assert chicken_item_p2 == ShoppingListItemView(
        id=ProductShoppingListItem(product_id=chicken.id),
        name="Chicken Breast",
        amount=ProductAmount.of_grams(200),  # Only from period 2
        is_bought=False,
        is_overridden=False,
        sources=[
            ShoppingItemSourceView(
                recipe_name="Dinner",
                planned_date=period2_start,
                amount=ProductAmount.of_grams(200),
                servings=Decimal("1"),
            )
        ],
        product=chicken,
    )

    # Rice: carried over (was NOT bought), quantity summed
    other_cat_p2 = next((cat for cat in shopping_list_p2.categories if cat.category is None), None)
    assert other_cat_p2 is not None
    rice_item_p2 = next(item for item in other_cat_p2.items if item.name == "Rice")

    assert rice_item_p2 == ShoppingListItemView(
        id=ProductShoppingListItem(product_id=rice.id),
        name="Rice",
        amount=ProductAmount.of_grams(300),  # 150 period1 + 150 period2
        is_bought=False,
        is_overridden=True,  # Carried over items are treated as manual overrides
        sources=[
            ShoppingItemSourceView(
                recipe_name="Dinner",
                planned_date=period2_start,
                amount=ProductAmount.of_grams(150),
                servings=Decimal("1"),
            )
        ],  # Sources only from eating plan, not from carry-over
        product=rice,
    )

    # ==================== 7. ❌ Try create again with same date_range ====================

    create_p2_dup = await rest.post("/shopping", create_p2)
    create_p2_dup.assert_status_code(HttpStatus.CONFLICT)
    error = create_p2_dup.entity(ErrorResponse)
    assert error.error.message_key == "shopping.list.exists"

    # ==================== 8. Delete list period 2 ====================

    delete_resp = await rest.delete("/shopping/latest")
    delete_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 9. ❌ Try create older list than period 1 ====================
    # MoreRecentShoppingListExistsError checks: current.end_date >= new.end_date
    # Current list is period1 (end_date = period1_end)
    # Create list with end_date < period1_end

    older_list_req = CreateShoppingListRequest(
        date_range=DateRange(
            start_date=period1_start - timedelta(days=10),
            end_date=period1_start - timedelta(days=5),  # end_date < period1_end
        ),
        carry_over_unpurchased=False,
    )
    older_resp = await rest.post("/shopping", older_list_req)
    older_resp.assert_status_code(HttpStatus.CONFLICT)
    error = older_resp.entity(ErrorResponse)
    assert error.error.message_key == "shopping.list.more_recent_exists"
    assert error.error.params == {"from_date": period1_start.isoformat(), "to_date": period1_end.isoformat()}


@pytest.mark.asyncio
async def test_carry_over_disabled(rest: ApiClient):
    """
    Test that carry_over=False does NOT carry over unpurchased items.
    Verify list only contains items from current period's eating plan.
    """

    # ==================== SETUP ====================

    # Create products
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31"), fat=Decimal("3.6"), carbs=Decimal("0")),
        ),
    )
    chicken = chicken_resp.entity(Product)

    rice_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Rice",
            nutrients=Nutrients(kcal=130, protein=Decimal("2.7"), fat=Decimal("0.3"), carbs=Decimal("28")),
        ),
    )
    rice = rice_resp.entity(Product)

    # Get user and slot
    users_resp = await rest.get("/users")
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create recipe
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Simple Dinner",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
                RecipeTemplateIngredient(product_id=rice.id, amount=ProductAmount.of_grams(150)),
            ],
        ),
    )
    template = template_resp.entity(RecipeTemplateDetailView)

    # Period 1
    period1_start = date.today()
    period1_end = period1_start + timedelta(days=3)

    # Add meal to period 1
    add_meals_p1 = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template.template_id),
        link_info=LinkInfo(mode=LinkMode.AUTO, start=period1_start, end=period1_end),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=period1_start, slot_id=dinner_slot.id)]),
    )
    await rest.post("/eating-plan/meals", add_meals_p1)

    # Create list period 1
    create_p1 = CreateShoppingListRequest(
        date_range=DateRange(start_date=period1_start, end_date=period1_end),
        carry_over_unpurchased=False,
    )
    await rest.post("/shopping", create_p1)

    # Mark nothing as bought (leave all unpurchased)

    # Create period 2 meal plan
    period2_start = period1_end + timedelta(days=1)
    period2_end = period2_start + timedelta(days=3)

    add_meals_p2 = AddMealsRequest(
        source=RecipeSourceFromTemplate(template_id=template.template_id),
        link_info=LinkInfo(mode=LinkMode.AUTO, start=period2_start, end=period2_end),
        participants=[ParticipantPortion(user_id=user_id, portion=Decimal("1"))],
        placement=CellPlacement(cells=[CellCoord(date=period2_start, slot_id=dinner_slot.id)]),
    )
    await rest.post("/eating-plan/meals", add_meals_p2)

    # ==================== Create list period 2 with carry_over=False ====================

    create_p2_no_carry = CreateShoppingListRequest(
        date_range=DateRange(start_date=period2_start, end_date=period2_end),
        carry_over_unpurchased=False,  # Disabled
    )
    await rest.post("/shopping", create_p2_no_carry)

    # ==================== Verify NO items carried over ====================

    list_p2_resp = await rest.get("/shopping/latest")
    shopping_list_p2 = list_p2_resp.entity(ShoppingListView)

    # Should only have items from period 2 eating plan, with original quantities
    expected_p2 = ShoppingListView(
        date_range=DateRange(start_date=period2_start, end_date=period2_end),
        categories=[
            ShoppingListCategoryView(
                category=None,  # Both products have no category
                items=[
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=chicken.id),
                        name="Chicken",
                        amount=ProductAmount.of_grams(200),  # Only period 2, NOT 400
                        is_bought=False,
                        is_overridden=False,  # NOT carried over
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Simple Dinner",
                                planned_date=period2_start,
                                amount=ProductAmount.of_grams(200),
                                servings=Decimal("1"),
                            )
                        ],
                        product=chicken,
                    ),
                    ShoppingListItemView(
                        id=ProductShoppingListItem(product_id=rice.id),
                        name="Rice",
                        amount=ProductAmount.of_grams(150),  # Only period 2, NOT 300
                        is_bought=False,
                        is_overridden=False,  # NOT carried over
                        sources=[
                            ShoppingItemSourceView(
                                recipe_name="Simple Dinner",
                                planned_date=period2_start,
                                amount=ProductAmount.of_grams(150),
                                servings=Decimal("1"),
                            )
                        ],
                        product=rice,
                    ),
                ],
            )
        ],
    )
    assert shopping_list_p2 == expected_p2


@pytest.mark.asyncio
async def test_empty_list_operations(rest: ApiClient):
    """
    Test operations on shopping list when no meal plan exists:
    - GET latest when none exists
    - Create empty shopping list (no eating plan)
    - Add uncatalogued item to empty list
    - Verify structure
    """

    # ==================== 1. GET latest when none exists ====================

    list_resp = await rest.get("/shopping/latest")
    list_resp.assert_status_code(HttpStatus.OK)
    assert list_resp.json() is None

    # ==================== 2. Create empty shopping list (no eating plan) ====================

    today = date.today()
    create_empty = CreateShoppingListRequest(
        date_range=DateRange(start_date=today, end_date=today + timedelta(days=7)),
        carry_over_unpurchased=False,
    )
    create_resp = await rest.post("/shopping", create_empty)
    create_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 3. Verify empty list ====================

    list_resp = await rest.get("/shopping/latest")
    list_resp.assert_status_code(HttpStatus.OK)
    shopping_list = list_resp.entity(ShoppingListView)

    expected_empty = ShoppingListView(
        date_range=DateRange(start_date=today, end_date=today + timedelta(days=7)),
        categories=[],  # Empty
    )
    assert shopping_list == expected_empty

    # ==================== 4. Add uncatalogued item to empty list ====================

    add_item = AddItemRequest(
        id=UncataloguedShoppingListItem(raw_text="Shopping Bag"),
        amount=None,
    )
    add_resp = await rest.post("/shopping/latest/items", add_item)
    add_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # ==================== 5. Verify item added ====================

    list_resp = await rest.get("/shopping/latest")
    shopping_list = list_resp.entity(ShoppingListView)

    expected_with_item = ShoppingListView(
        date_range=DateRange(start_date=today, end_date=today + timedelta(days=7)),
        categories=[
            ShoppingListCategoryView(
                category=None,  # "Other"
                items=[
                    ShoppingListItemView(
                        id=UncataloguedShoppingListItem(raw_text="Shopping Bag"),
                        name="Shopping Bag",
                        amount=None,
                        is_bought=False,
                        is_overridden=False,
                        sources=[],
                    )
                ],
            )
        ],
    )
    assert shopping_list == expected_with_item


__all__ = [
    "test_carry_over_unpurchased_items",
    "test_carry_over_disabled",
    "test_empty_list_operations",
]
