from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.domain import (
    CellCoord,
    CellPlacement,
    EatingPlanEntry,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    RecipeSourceFromTemplate,
)
from foodapp.features.eating_plan_integration.dtos import AddMealsRequest
from foodapp.features.eating_plan_integration.views import RecipeUsageView
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductRequest
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.dtos import RegisterRequest, UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_recipe_usage_stats_no_usage(rest: ApiClient, unauth_rest: ApiClient):
    """Test that a recipe with no usage returns zero counts."""
    # Create product and template
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    # Get meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create template
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Grilled Chicken",
            notes="Simple grilled chicken",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(200))],
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal to create a recipe (but we'll query stats for a different date range)
    today = date.today()
    user_resp = await rest.get("/users")
    users = user_resp.entity_list(UserView)
    user = users[0]

    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user.id, portion=None)],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=today, end=today),
        ),
    )
    add_resp.assert_status_code(HttpStatus.CREATED)
    entries = add_resp.entity_list(EatingPlanEntry)
    recipe_id = entries[0].recipe_id

    # Query usage stats for a future date range (no usage)
    from_date = today + timedelta(days=30)
    to_date = today + timedelta(days=37)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage_resp.assert_status_code(HttpStatus.OK)
    usage = usage_resp.entity(RecipeUsageView)

    # Assertions
    assert usage.meal_count == 0
    assert usage.participant_count == 0
    assert usage.date_range_start == from_date
    assert usage.date_range_end == to_date


@pytest.mark.asyncio
async def test_recipe_usage_stats_single_meal_single_participant(rest: ApiClient):
    """Test usage stats for a recipe used in one meal by one participant."""
    # Create product and template
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Oatmeal",
            nutrients=Nutrients(kcal=389, protein=Decimal("17.0"), fat=Decimal("7.0"), carbs=Decimal("66.0")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    # Get meal slots and user
    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    breakfast = slots[0]

    user_resp = await rest.get("/users")
    users = user_resp.entity_list(UserView)
    user = users[0]

    # Create template
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Breakfast Oatmeal",
            notes="Healthy breakfast",
            allowed_slot_ids=[s.id for s in slots],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(100))],
        ),
    )
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal
    today = date.today()
    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=breakfast.id)]),
            participants=[ParticipantPortion(user_id=user.id, portion=None)],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=today, end=today),
        ),
    )
    entries = add_resp.entity_list(EatingPlanEntry)
    recipe_id = entries[0].recipe_id

    # Query usage stats
    from_date = today - timedelta(days=1)
    to_date = today + timedelta(days=1)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage = usage_resp.entity(RecipeUsageView)

    # Assertions
    assert usage.meal_count == 1
    assert usage.participant_count == 1


@pytest.mark.asyncio
async def test_recipe_usage_stats_multiple_meals(rest: ApiClient):
    """Test usage stats for a recipe used in multiple meals across different dates and slots."""
    # Setup
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Rice",
            nutrients=Nutrients(kcal=130, protein=Decimal("2.7"), fat=Decimal("0.3"), carbs=Decimal("28.0")),
        ),
    )
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    breakfast = slots[0]
    lunch = slots[1]

    user_resp = await rest.get("/users")
    user = user_resp.entity_list(UserView)[0]

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Steamed Rice",
            notes="Plain rice",
            allowed_slot_ids=[s.id for s in slots],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(150))],
        ),
    )
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add recipe to multiple meals
    today = date.today()
    tomorrow = today + timedelta(days=1)

    # Create in 3 different slots
    cells = [
        CellCoord(date=today, slot_id=breakfast.id),
        CellCoord(date=today, slot_id=lunch.id),
        CellCoord(date=tomorrow, slot_id=breakfast.id),
    ]

    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=cells),
            participants=[ParticipantPortion(user_id=user.id, portion=None)],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.AUTO, start=today, end=tomorrow),
        ),
    )
    entries = add_resp.entity_list(EatingPlanEntry)
    recipe_id = entries[0].recipe_id

    # Query usage stats
    from_date = today - timedelta(days=1)
    to_date = tomorrow + timedelta(days=1)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage = usage_resp.entity(RecipeUsageView)

    # Assertions: 3 distinct meals (date+slot combinations)
    assert usage.meal_count == 3
    assert usage.participant_count == 1


@pytest.mark.asyncio
async def test_recipe_usage_stats_multiple_participants(rest: ApiClient, unauth_rest: ApiClient):
    """Test usage stats for a recipe shared by multiple participants in the same meal."""
    # Create second user
    user2_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user2@example.com", password="TestPass123!", display_name="User Two"),
    )
    user2_resp.assert_status_code(HttpStatus.CREATED)

    # Setup
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Pasta",
            nutrients=Nutrients(kcal=157, protein=Decimal("5.8"), fat=Decimal("0.9"), carbs=Decimal("31.0")),
        ),
    )
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    dinner = slots[2]

    users_resp = await rest.get("/users")
    users = users_resp.entity_list(UserView)

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Pasta Dinner",
            notes="Family dinner",
            allowed_slot_ids=[s.id for s in slots],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(200))],
        ),
    )
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal for both users
    today = date.today()

    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=dinner.id)]),
            participants=[
                ParticipantPortion(user_id=users[0].id, portion=Decimal("1.0")),
                ParticipantPortion(user_id=users[1].id, portion=Decimal("1.5")),
            ],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=today, end=today),
        ),
    )
    entries = add_resp.entity_list(EatingPlanEntry)
    recipe_id = entries[0].recipe_id

    # Query usage stats
    from_date = today - timedelta(days=1)
    to_date = today + timedelta(days=1)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage = usage_resp.entity(RecipeUsageView)

    # Assertions: 1 meal but 2 participants
    assert usage.meal_count == 1
    assert usage.participant_count == 2


@pytest.mark.asyncio
async def test_recipe_usage_stats_date_range_filtering(rest: ApiClient):
    """Test that date range filtering works correctly."""
    # Setup
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Eggs",
            nutrients=Nutrients(kcal=155, protein=Decimal("13.0"), fat=Decimal("11.0"), carbs=Decimal("1.1")),
        ),
    )
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    breakfast = slots[0]

    user_resp = await rest.get("/users")
    user = user_resp.entity_list(UserView)[0]

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Scrambled Eggs",
            notes="Quick breakfast",
            allowed_slot_ids=[s.id for s in slots],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(100))],
        ),
    )
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add recipe to three different dates
    today = date.today()
    day_minus_5 = today - timedelta(days=5)
    day_plus_5 = today + timedelta(days=5)

    cells = [
        CellCoord(date=day_minus_5, slot_id=breakfast.id),
        CellCoord(date=today, slot_id=breakfast.id),
        CellCoord(date=day_plus_5, slot_id=breakfast.id),
    ]

    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=cells),
            participants=[ParticipantPortion(user_id=user.id, portion=None)],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.AUTO, start=day_minus_5, end=day_plus_5),
        ),
    )
    entries = add_resp.entity_list(EatingPlanEntry)
    recipe_id = entries[0].recipe_id

    # Query with narrow range (should only include today)
    from_date = today - timedelta(days=1)
    to_date = today + timedelta(days=1)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage = usage_resp.entity(RecipeUsageView)

    assert usage.meal_count == 1
    assert usage.participant_count == 1

    # Query with wider range (should include all three)
    from_date = day_minus_5 - timedelta(days=1)
    to_date = day_plus_5 + timedelta(days=1)

    usage_resp = await rest.get(
        f"/eating-plan/recipes/{recipe_id}/usage?from_date={from_date.isoformat()}&to_date={to_date.isoformat()}"
    )
    usage = usage_resp.entity(RecipeUsageView)

    assert usage.meal_count == 3
    assert usage.participant_count == 1
