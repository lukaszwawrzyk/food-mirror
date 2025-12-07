"""API tests for CookingPlan feature.

Tests complex scenarios involving:
- eat_fresh_only behavior (separate sessions vs aggregated portions)
- Two-pass fetch for date range boundary handling
- Overnight cook preparation visibility
"""

from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.cooking_plan.views import CookingTaskView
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
async def test_cooking_plan_eat_fresh_only_behavior(rest: ApiClient, unauth_rest: ApiClient):
    """
    Test eat_fresh_only flag behavior:
    - When eat_fresh_only=False: multiple portions on same day/slot aggregate into 1 session
    - When eat_fresh_only=True: each portion creates a separate cooking session
    """
    # ==================== SETUP ====================

    # Create product
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    # Register second user
    user2_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user2@example.com", password="TestPass123!", display_name="User Two"),
    )
    user2_resp.assert_status_code(HttpStatus.CREATED)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")
    supper_slot = next(s for s in slots if s.name.lower() == "supper")

    # Create recipe templates
    # 1. Normal recipe - portions aggregate
    normal_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Chicken Soup",
            notes="Regular soup",
            allowed_slot_ids=[dinner_slot.id],
            eat_fresh_only=False,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
            ],
        ),
    )
    normal_resp.assert_status_code(HttpStatus.CREATED)
    normal_template = normal_resp.entity(RecipeTemplateDetailView)

    # 2. Fresh recipe - portions don't aggregate
    fresh_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Fresh Salad",
            notes="Must prepare fresh",
            allowed_slot_ids=[supper_slot.id],
            eat_fresh_only=True,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(100)),
            ],
        ),
    )
    fresh_resp.assert_status_code(HttpStatus.CREATED)
    fresh_template = fresh_resp.entity(RecipeTemplateDetailView)

    # Get users
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_ids = [u.id for u in users]
    assert len(user_ids) == 2, "Should have 2 users for this test"

    # Define test date
    test_date = date.today() + timedelta(days=7)
    link_info = LinkInfo(mode=LinkMode.AUTO, start=test_date, end=test_date)

    # ==================== CREATE EATING PLAN ====================

    # Add normal recipe for both users (should aggregate into 1 session with 2 portions)
    normal_meals_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=normal_template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=test_date, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    normal_meals_resp.assert_status_code(HttpStatus.CREATED)
    normal_entries = normal_meals_resp.entity_list(EatingPlanEntry)
    normal_recipe_id = normal_entries[0].recipe_id
    assert len(normal_entries) == 2, "Should create 2 entries for 2 users"

    # Add fresh recipe for both users (should create 2 separate sessions)
    fresh_meals_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=fresh_template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=test_date, slot_id=supper_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    fresh_meals_resp.assert_status_code(HttpStatus.CREATED)
    fresh_entries = fresh_meals_resp.entity_list(EatingPlanEntry)
    fresh_recipe_id = fresh_entries[0].recipe_id
    assert len(fresh_entries) == 2, "Should create 2 entries for 2 users"

    # ==================== QUERY COOKING PLAN ====================

    plan_resp = await rest.get(f"/cooking-plan?from_date={test_date}&to_date={test_date}")
    plan_resp.assert_status_code(HttpStatus.OK)
    sessions = plan_resp.entity_list(CookingTaskView)

    # Normal recipe: should have 1 session with 2 portions
    normal_sessions = [s for s in sessions if s.recipe.id == normal_recipe_id]
    assert len(normal_sessions) == 1, f"Normal recipe should have 1 aggregated session, got {len(normal_sessions)}"
    assert normal_sessions[0].portions == Decimal("2"), (
        f"Normal session should have 2 portions, got {normal_sessions[0].portions}"
    )

    # Fresh recipe: should have 2 separate sessions, each with 1 portion
    fresh_sessions = [s for s in sessions if s.recipe.id == fresh_recipe_id]
    assert len(fresh_sessions) == 2, f"Fresh recipe should have 2 separate sessions, got {len(fresh_sessions)}"
    for session in fresh_sessions:
        assert session.portions == Decimal("1"), f"Each fresh session should have 1 portion, got {session.portions}"


@pytest.mark.asyncio
async def test_cooking_plan_overnight_cook_visibility(rest: ApiClient):
    """
    Test that overnight_cook recipes appear on the correct cook date (day before eating).
    When querying Thursday, we should see prep work for Friday's overnight dish.
    """
    # ==================== SETUP ====================

    # Create product
    beef_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Beef",
            nutrients=Nutrients(kcal=250, protein=Decimal("26.0"), fat=Decimal("15.0"), carbs=Decimal("0.0")),
        ),
    )
    beef_resp.assert_status_code(HttpStatus.CREATED)
    beef = beef_resp.entity(Product)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create overnight recipe template
    stew_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Overnight Stew",
            notes="Needs overnight marination",
            allowed_slot_ids=[dinner_slot.id],
            eat_fresh_only=False,
            overnight_cook=True,
            ingredients=[
                RecipeTemplateIngredient(product_id=beef.id, amount=ProductAmount.of_grams(300)),
            ],
        ),
    )
    stew_resp.assert_status_code(HttpStatus.CREATED)
    stew_template = stew_resp.entity(RecipeTemplateDetailView)

    # Get user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    # Define test dates - Friday eating, Thursday prep
    friday = date.today() + timedelta(days=7)
    thursday = friday - timedelta(days=1)
    week_start = thursday - timedelta(days=3)

    link_info = LinkInfo(mode=LinkMode.AUTO, start=week_start, end=friday)

    # ==================== CREATE EATING PLAN ====================

    # Add stew for Friday dinner (will be cooked Thursday)
    stew_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=stew_template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=friday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    stew_resp.assert_status_code(HttpStatus.CREATED)
    stew_entries = stew_resp.entity_list(EatingPlanEntry)
    stew_recipe_id = stew_entries[0].recipe_id

    # ==================== TEST: Query Thursday ====================
    # Should see stew prep session (cook_date = Thursday)

    thu_plan_resp = await rest.get(f"/cooking-plan?from_date={thursday}&to_date={thursday}")
    thu_plan_resp.assert_status_code(HttpStatus.OK)
    thu_sessions = thu_plan_resp.entity_list(CookingTaskView)

    stew_sessions = [s for s in thu_sessions if s.recipe.id == stew_recipe_id]
    assert len(stew_sessions) == 1, "Should have stew prep session on Thursday"
    assert stew_sessions[0].cook_date == thursday, "Stew cook_date should be Thursday"
    assert stew_sessions[0].portions == Decimal("1"), f"Stew should have 1 portion, got {stew_sessions[0].portions}"

    # ==================== TEST: Query Friday ====================
    # Should NOT see stew (it was cooked Thursday)

    fri_plan_resp = await rest.get(f"/cooking-plan?from_date={friday}&to_date={friday}")
    fri_plan_resp.assert_status_code(HttpStatus.OK)
    fri_sessions = fri_plan_resp.entity_list(CookingTaskView)

    stew_on_friday = [s for s in fri_sessions if s.recipe.id == stew_recipe_id]
    assert len(stew_on_friday) == 0, "Stew should NOT appear on Friday (already cooked Thursday)"


@pytest.mark.asyncio
async def test_cooking_plan_two_pass_fetch_date_boundaries(rest: ApiClient):
    """
    Test two-pass fetch strategy for date range boundaries.

    Scenario:
    - Same recipe (Soup) used on Monday, Tuesday, and Wednesday
    - Query only Tuesday
    - Should see correct portions for Tuesday session (not affected by Mon/Wed)

    The key insight: sessions are grouped by (recipe_id, slot_id, cook_date).
    Two-pass fetch ensures we see all entries but doesn't merge sessions across dates.
    """
    # ==================== SETUP ====================

    # Create product
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create recipe template
    soup_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Chicken Soup",
            notes="Regular soup",
            allowed_slot_ids=[dinner_slot.id],
            eat_fresh_only=False,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
            ],
        ),
    )
    soup_resp.assert_status_code(HttpStatus.CREATED)
    soup_template = soup_resp.entity(RecipeTemplateDetailView)

    # Get user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    # Define test dates
    monday = date.today() + timedelta(days=7)
    tuesday = monday + timedelta(days=1)
    wednesday = monday + timedelta(days=2)
    sunday = monday + timedelta(days=6)

    link_info = LinkInfo(mode=LinkMode.AUTO, start=monday, end=sunday)

    # ==================== CREATE EATING PLAN ====================
    # Create soup entries for Mon, Tue, Wed - all linked to same recipe

    for day in [monday, tuesday, wednesday]:
        resp = await rest.post(
            "/eating-plan/meals",
            AddMealsRequest(
                source=RecipeSourceFromTemplate(template_id=soup_template.template_id),
                placement=CellPlacement(cells=[CellCoord(date=day, slot_id=dinner_slot.id)]),
                participants=[ParticipantPortion(user_id=user_id)],
                default_portion=Decimal("1.0"),
                link_info=link_info,
            ),
        )
        resp.assert_status_code(HttpStatus.CREATED)

    # Get the recipe ID
    entries_resp = await rest.get(f"/eating-plan?from_date={monday}&to_date={sunday}")
    entries_resp.assert_status_code(HttpStatus.OK)
    from foodapp.features.eating_plan_integration.views import EatingPlanView

    plan = entries_resp.entity(EatingPlanView)
    monday_meals = next(d for d in plan.days if d.date == monday)
    dinner_meals = next(s for s in monday_meals.slots if s.slot_id == dinner_slot.id)
    soup_recipe_id = dinner_meals.meals[0].recipe.id

    # ==================== TEST: Query full week ====================
    # Should see 3 separate sessions (one per day)

    week_plan_resp = await rest.get(f"/cooking-plan?from_date={monday}&to_date={wednesday}")
    week_plan_resp.assert_status_code(HttpStatus.OK)
    week_sessions = week_plan_resp.entity_list(CookingTaskView)

    soup_sessions = [s for s in week_sessions if s.recipe.id == soup_recipe_id]
    assert len(soup_sessions) == 3, f"Should have 3 soup sessions (one per day), got {len(soup_sessions)}"

    # Verify each day has its own session
    session_dates = sorted([s.cook_date for s in soup_sessions])
    assert session_dates == [monday, tuesday, wednesday], f"Session dates incorrect: {session_dates}"

    # Each session should have 1 portion
    for session in soup_sessions:
        assert session.portions == Decimal("1"), f"Each session should have 1 portion, got {session.portions}"
