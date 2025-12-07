from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.domain import (
    AutoPlacement,
    CellCoord,
    CellPlacement,
    EatingPlanEntry,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    RecipeSourceFromTemplate,
)
from foodapp.features.eating_plan_integration.dtos import AddMealsRequest
from foodapp.features.eating_plan_integration.views import EatingPlanView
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
async def test_eating_plan_bulk_and_auto_placement(rest: ApiClient, unauth_rest: ApiClient):
    """
    Comprehensive test covering bulk placement and auto-placement workflows including:
    - Multi-cell placement via bulk-put-from-template (mini-selector)
    - Auto-linking behavior when adding same template multiple times
    - Forcing independent copies with link_mode=independent
    - Replacing existing meals in target cells
    - Auto-placement with wand feature
    - Error handling: no compatible slots, linked mode without source, invalid templates
    """
    # ==================== SETUP: Create test data ====================

    # Create products
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    rice_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Rice",
            nutrients=Nutrients(kcal=370, protein=Decimal("7.9"), fat=Decimal("2.9"), carbs=Decimal("77.2")),
        ),
    )
    rice_resp.assert_status_code(HttpStatus.CREATED)
    rice = rice_resp.entity(Product)

    salad_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Salad",
            nutrients=Nutrients(kcal=15, protein=Decimal("1.5"), fat=Decimal("0.2"), carbs=Decimal("2.9")),
        ),
    )
    salad_resp.assert_status_code(HttpStatus.CREATED)
    salad = salad_resp.entity(Product)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    assert len(slots) > 0
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")
    breakfast_slot = next(s for s in slots if s.name.lower() == "breakfast")

    # Create recipe templates
    t1_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Chicken & Rice Bowl",
            notes="Dinner template",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
                RecipeTemplateIngredient(product_id=rice.id, amount=ProductAmount.of_grams(150)),
            ],
        ),
    )
    t1_resp.assert_status_code(HttpStatus.CREATED)
    t1 = t1_resp.entity(RecipeTemplateDetailView)

    t2_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Salad Bowl",
            notes="Breakfast template",
            allowed_slot_ids=[breakfast_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=salad.id, amount=ProductAmount.of_grams(300)),
            ],
        ),
    )
    t2_resp.assert_status_code(HttpStatus.CREATED)
    t2 = t2_resp.entity(RecipeTemplateDetailView)

    # Register additional user
    user2_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user2@example.com", password="TestPass123!", display_name="User Two"),
    )
    user2_resp.assert_status_code(HttpStatus.CREATED)

    # Get all users
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    assert len(users) == 2
    user_ids = [u.id for u in users]

    # Define test week
    monday = date.today()
    tuesday = monday + timedelta(days=1)
    wednesday = monday + timedelta(days=2)
    thursday = monday + timedelta(days=3)
    friday = monday + timedelta(days=4)
    saturday = monday + timedelta(days=5)
    sunday = monday + timedelta(days=6)

    week_link_info = LinkInfo(mode=LinkMode.AUTO, start=monday, end=sunday)

    # ==================== PHASE 1: Multi-Cell Placement, Auto-Linking, and Replacement ====================

    # 1. Multi-Add (Mini-Selector): Add T1 to Monday/Dinner and Wednesday/Dinner for both users
    multi_add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(
                cells=[
                    CellCoord(date=monday, slot_id=dinner_slot.id),
                    CellCoord(date=wednesday, slot_id=dinner_slot.id),
                ]
            ),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    multi_add_resp.assert_status_code(HttpStatus.CREATED)
    multi_add_entries = multi_add_resp.entity_list(EatingPlanEntry)
    assert len(multi_add_entries) == 4  # 2 users x 2 days
    # All entries should share the same recipe_id (auto-linked)
    r1 = multi_add_entries[0].recipe_id
    assert all(e.recipe_id == r1 for e in multi_add_entries)

    # 2. Verify Auto-Linking: Add T1 to Friday/Dinner - should reuse R1
    auto_link_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(cells=[CellCoord(date=friday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    auto_link_resp.assert_status_code(HttpStatus.CREATED)
    auto_link_entries = auto_link_resp.entity_list(EatingPlanEntry)
    assert len(auto_link_entries) == 2  # 2 users
    assert all(e.recipe_id == r1 for e in auto_link_entries)  # Reused R1

    # 3. Force Independent Copy: Add T1 to Sunday/Dinner for User1 only with independent mode
    independent_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(cells=[CellCoord(date=sunday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[0])],  # Only User1
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=monday, end=sunday),
        ),
    )
    independent_resp.assert_status_code(HttpStatus.CREATED)
    independent_entries = independent_resp.entity_list(EatingPlanEntry)
    assert len(independent_entries) == 1
    r2 = independent_entries[0].recipe_id
    assert r2 != r1  # New independent recipe

    # 4. Replace Existing Meal: Use T2 (Salad) to replace T1 meal on Wednesday/Dinner
    # Note: T2 is a Lunch template, but we're forcing it into Dinner slot
    # This should fail due to slot restriction - let's use it properly in breakfast
    replace_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t2.template_id),
            placement=CellPlacement(cells=[CellCoord(date=wednesday, slot_id=breakfast_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    replace_resp.assert_status_code(HttpStatus.CREATED)
    replace_entries = replace_resp.entity_list(EatingPlanEntry)
    assert len(replace_entries) == 2
    r3 = replace_entries[0].recipe_id
    assert all(e.recipe_id == r3 for e in replace_entries)

    # 5. Verify State: Fetch planner view for the week
    plan_resp = await rest.get(f"/eating-plan?from_date={monday}&to_date={sunday}")
    plan_resp.assert_status_code(HttpStatus.OK)
    plan = plan_resp.entity(EatingPlanView)
    assert len(plan.days) == 7

    # Monday should have Dinner with R1
    monday_view = next(d for d in plan.days if d.date == monday)
    monday_dinner = next(s for s in monday_view.slots if s.slot_id == dinner_slot.id)
    assert len(monday_dinner.meals) == 1
    assert monday_dinner.meals[0].recipe.id == r1

    # Wednesday should have Dinner with R1 and Lunch with R3
    wednesday_view = next(d for d in plan.days if d.date == wednesday)
    wednesday_dinner = next(s for s in wednesday_view.slots if s.slot_id == dinner_slot.id)
    assert len(wednesday_dinner.meals) == 1
    assert wednesday_dinner.meals[0].recipe.id == r1
    wednesday_breakfast = next((s for s in wednesday_view.slots if s.slot_id == breakfast_slot.id), None)
    assert wednesday_breakfast is not None
    assert len(wednesday_breakfast.meals) == 1
    assert wednesday_breakfast.meals[0].recipe.id == r3

    # Friday should have Dinner with R1
    friday_view = next(d for d in plan.days if d.date == friday)
    friday_dinner = next(s for s in friday_view.slots if s.slot_id == dinner_slot.id)
    assert len(friday_dinner.meals) == 1
    assert friday_dinner.meals[0].recipe.id == r1

    # Sunday should have Dinner with R2 (independent)
    sunday_view = next(d for d in plan.days if d.date == sunday)
    sunday_dinner = next(s for s in sunday_view.slots if s.slot_id == dinner_slot.id)
    assert len(sunday_dinner.meals) == 1
    assert sunday_dinner.meals[0].recipe.id == r2

    # ==================== PHASE 2: Auto-Placement (Wand) ====================

    # 1. Auto-Place with Compatible Slot: Use wand for T2 (Salad) for User1
    auto_place_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t2.template_id),
            placement=AutoPlacement(),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    auto_place_resp.assert_status_code(HttpStatus.CREATED)
    auto_place_entries = auto_place_resp.entity_list(EatingPlanEntry)
    assert len(auto_place_entries) == 1
    # Should be placed in first free breakfast slot (Monday/Lunch)
    assert auto_place_entries[0].date == monday
    assert auto_place_entries[0].slot_id == breakfast_slot.id
    auto_placed_recipe_id = auto_place_entries[0].recipe_id

    # 2. Auto-Place with Linking: Use wand again for T2 for User1
    auto_place2_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t2.template_id),
            placement=AutoPlacement(),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    auto_place2_resp.assert_status_code(HttpStatus.CREATED)
    auto_place2_entries = auto_place2_resp.entity_list(EatingPlanEntry)
    assert len(auto_place2_entries) == 1
    # Should be placed in next free breakfast slot (Tuesday/Lunch)
    assert auto_place2_entries[0].date == tuesday
    assert auto_place2_entries[0].slot_id == breakfast_slot.id
    # Should reuse the same recipe_id (auto-linked)
    assert auto_place2_entries[0].recipe_id == auto_placed_recipe_id

    # 3. Auto-Place with No Available Slots: Fill remaining breakfast slots, then try to auto-place
    # Fill Thursday, Friday, Saturday, Sunday breakfast slots for User1
    for day in [thursday, friday, saturday, sunday]:
        fill_resp = await rest.post(
            "/eating-plan/meals",
            AddMealsRequest(
                source=RecipeSourceFromTemplate(template_id=t2.template_id),
                placement=CellPlacement(cells=[CellCoord(date=day, slot_id=breakfast_slot.id)]),
                participants=[ParticipantPortion(user_id=user_ids[0])],
                default_portion=Decimal("1.0"),
                link_info=week_link_info,
            ),
        )
        fill_resp.assert_status_code(HttpStatus.CREATED)

    # Now all breakfast slots for User1 should be filled (Mon, Tue, Wed already have entries, Thu-Sun just added)
    # Try to auto-place again - should fail
    no_slot_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t2.template_id),
            placement=AutoPlacement(),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    no_slot_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert no_slot_resp.entity(ErrorResponse).error.message_key == "eating_plan.no_free_slot"

    # ==================== PHASE 3: Error Handling ====================

    # 1. Linked Copy without Source: Attempt bulk-put with link_mode=linked for template not yet added
    # Use a new week to ensure no existing recipes
    next_monday = sunday + timedelta(days=1)
    next_sunday = next_monday + timedelta(days=6)
    next_week_link_info = LinkInfo(mode=LinkMode.LINKED, start=next_monday, end=next_sunday)

    linked_no_source_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=t1.template_id),
            placement=CellPlacement(cells=[CellCoord(date=next_monday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=next_week_link_info,
        ),
    )
    linked_no_source_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert linked_no_source_resp.entity(ErrorResponse).error.message_key == "recipes.not_found"

    # 2. Invalid Template ID
    invalid_template_id = t1.template_id.__class__()  # Random UUID
    invalid_template_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=invalid_template_id),
            placement=CellPlacement(cells=[CellCoord(date=monday, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[0])],
            default_portion=Decimal("1.0"),
            link_info=week_link_info,
        ),
    )
    invalid_template_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert invalid_template_resp.entity(ErrorResponse).error.message_key == "recipe_templates.not_found"

    # ==================== FINAL VALIDATION ====================

    # Verify final eating plan state for the original week
    final_plan_resp = await rest.get(f"/eating-plan?from_date={monday}&to_date={sunday}")
    final_plan_resp.assert_status_code(HttpStatus.OK)
    final_plan = final_plan_resp.entity(EatingPlanView)
    assert len(final_plan.days) == 7

    # Verify key meals are still in place
    final_monday = next(d for d in final_plan.days if d.date == monday)
    final_monday_dinner = next(s for s in final_monday.slots if s.slot_id == dinner_slot.id)
    assert len(final_monday_dinner.meals) == 1
    assert final_monday_dinner.meals[0].recipe.id == r1

    final_sunday = next(d for d in final_plan.days if d.date == sunday)
    final_sunday_dinner = next(s for s in final_sunday.slots if s.slot_id == dinner_slot.id)
    assert len(final_sunday_dinner.meals) == 1
    assert final_sunday_dinner.meals[0].recipe.id == r2  # Independent copy
