from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.eating_plan.domain import (
    CellCoord,
    CellPlacement,
    EatingPlanEntry,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    Portion,
    RecipeContent,
    RecipeSourceAdHoc,
    RecipeSourceFromTemplate,
)
from foodapp.features.eating_plan_integration.dtos import AddMealsRequest, AdjustPortionRequest
from foodapp.features.eating_plan_integration.views import EatingPlanView
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductRequest
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.recipes.domain import RecipeIngredient
from foodapp.features.recipes.dtos import EditRecipeRequest
from foodapp.features.recipes.views import RecipeView
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.dtos import RegisterRequest, UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_eating_plan_collaborative_workflows(rest: ApiClient, unauth_rest: ApiClient):
    """
    Comprehensive test covering collaborative meal planning workflows including:
    - Creating meals from templates and ad-hoc for multiple users
    - Adjusting portions, editing shared recipes
    - Splitting meals for individual customization
    - Deleting individual entries and group deletions
    - Validation and error handling throughout
    """
    # ==================== SETUP: Create test data ====================

    # Create products
    chicken_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Chicken Breast",
            nutrients=Nutrients(kcal=165, protein=Decimal("31.0"), fat=Decimal("3.6"), carbs=Decimal("0.0")),
        ),
    )
    chicken_resp.assert_status_code(HttpStatus.CREATED)
    chicken = chicken_resp.entity(Product)

    rice_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Brown Rice",
            nutrients=Nutrients(kcal=370, protein=Decimal("7.9"), fat=Decimal("2.9"), carbs=Decimal("77.2")),
        ),
    )
    rice_resp.assert_status_code(HttpStatus.CREATED)
    rice = rice_resp.entity(Product)

    broccoli_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Broccoli",
            nutrients=Nutrients(kcal=34, protein=Decimal("2.8"), fat=Decimal("0.4"), carbs=Decimal("7.0")),
        ),
    )
    broccoli_resp.assert_status_code(HttpStatus.CREATED)
    broccoli = broccoli_resp.entity(Product)

    # Fetch meal slots
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    assert len(slots) > 0
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    # Create a recipe template
    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Chicken & Rice Bowl",
            notes="Healthy protein-rich meal",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[
                RecipeTemplateIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(200)),
                RecipeTemplateIngredient(product_id=rice.id, amount=ProductAmount.of_grams(150)),
                RecipeTemplateIngredient(product_id=broccoli.id, amount=ProductAmount.of_grams(100)),
            ],
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Register additional users
    user2_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user2@example.com", password="TestPass123!", display_name="User Two"),
    )
    user2_resp.assert_status_code(HttpStatus.CREATED)

    user3_resp = await unauth_rest.post(
        "/auth/register",
        RegisterRequest(email="user3@example.com", password="TestPass123!", display_name="User Three"),
    )
    user3_resp.assert_status_code(HttpStatus.CREATED)

    # Get all users to extract IDs
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    assert len(users) == 3
    user_ids = [u.id for u in users]

    # ==================== TEST: Add meal from template for multiple users ====================

    today = date.today()
    add_from_template_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids[:2]],  # First two users
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=today, end=today),
        ),
    )
    add_from_template_resp.assert_status_code(HttpStatus.CREATED)
    entries = add_from_template_resp.entity_list(EatingPlanEntry)
    assert len(entries) == 2
    assert all(e.recipe_id == entries[0].recipe_id for e in entries)  # Same recipe
    shared_recipe_id = entries[0].recipe_id
    entry1_id = entries[0].id
    entry2_id = entries[1].id

    # ==================== ERROR: Invalid template ID ====================

    invalid_template_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id.__class__()),  # Random UUID
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids[:1]],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=today, end=today),
        ),
    )
    invalid_template_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert invalid_template_resp.entity(ErrorResponse).error.message_key == "recipe_templates.not_found"

    # ==================== TEST: Add ad-hoc meal for user 3 ====================

    tomorrow = today + timedelta(days=1)
    ad_hoc_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceAdHoc(
                recipe_content=RecipeContent(
                    name="Quick Stir-Fry",
                    notes="Fast dinner",
                    ingredients=[
                        RecipeIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(150)),
                        RecipeIngredient(product_id=broccoli.id, amount=ProductAmount.of_grams(200)),
                    ],
                    allowed_slot_ids=[],
                )
            ),
            placement=CellPlacement(cells=[CellCoord(date=tomorrow, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_ids[2])],  # Third user only
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=tomorrow, end=tomorrow),
        ),
    )
    ad_hoc_resp.assert_status_code(HttpStatus.CREATED)
    ad_hoc_entries = ad_hoc_resp.entity_list(EatingPlanEntry)
    assert len(ad_hoc_entries) == 1
    ad_hoc_recipe_id = ad_hoc_entries[0].recipe_id

    # ==================== ERROR: Empty name for ad-hoc meal ====================

    invalid_ad_hoc_resp = await rest.post(
        "/eating-plan/meals",
        {
            "source": {
                "recipe_content": {
                    "name": "",  # Empty name
                    "ingredients": [],
                    "allowed_slot_ids": [],
                }
            },
            "placement": {"type": "cells", "cells": [{"date": str(today), "slot_id": str(dinner_slot.id)}]},
            "participants": [{"user_id": str(user_ids[0])}],
            "link_info": {"mode": "INDEPENDENT", "start": str(today), "end": str(today)},
        },
    )
    invalid_ad_hoc_resp.assert_status_code(HttpStatus.UNPROCESSABLE_ENTITY)
    assert invalid_ad_hoc_resp.entity(ErrorResponse).error.message_key == "validation.failed"

    # ==================== TEST: Fetch eating plan view ====================

    plan_resp = await rest.get(f"/eating-plan?from_date={today}&to_date={tomorrow}")
    plan_resp.assert_status_code(HttpStatus.OK)
    plan = plan_resp.entity(EatingPlanView)
    assert len(plan.days) == 2

    # Verify today's plan
    today_view = next(d for d in plan.days if d.date == today)
    dinner_view = next(s for s in today_view.slots if s.slot_id == dinner_slot.id)
    assert len(dinner_view.meals) == 1
    shared_meal = dinner_view.meals[0]
    assert shared_meal.recipe.id == shared_recipe_id
    assert len(shared_meal.participants) == 2

    # Verify tomorrow's plan
    tomorrow_view = next(d for d in plan.days if d.date == tomorrow)
    tomorrow_dinner = next(s for s in tomorrow_view.slots if s.slot_id == dinner_slot.id)
    assert len(tomorrow_dinner.meals) == 1
    assert tomorrow_dinner.meals[0].recipe.id == ad_hoc_recipe_id

    # ==================== TEST: Adjust individual portion ====================

    adjust_resp = await rest.patch(
        f"/eating-plan/entries/{entry1_id}/portion",
        AdjustPortionRequest(new_portion=Decimal("1.5")),
    )
    adjust_resp.assert_status_code(HttpStatus.OK)
    adjusted_entry = adjust_resp.entity(EatingPlanEntry)
    assert adjusted_entry.portion == Portion(value=Decimal("1.5"))

    # ==================== ERROR: Invalid portion (zero) ====================

    invalid_portion_resp = await rest.patch(
        f"/eating-plan/entries/{entry1_id}/portion",
        {"new_portion": "0"},
    )
    invalid_portion_resp.assert_status_code(HttpStatus.UNPROCESSABLE_ENTITY)
    assert invalid_portion_resp.entity(ErrorResponse).error.message_key == "validation.failed"

    # ==================== ERROR: Entry not found ====================

    random_entry_id = entry1_id.__class__()
    not_found_portion_resp = await rest.patch(
        f"/eating-plan/entries/{random_entry_id}/portion",
        AdjustPortionRequest(new_portion=Decimal("2.0")),
    )
    not_found_portion_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert not_found_portion_resp.entity(ErrorResponse).error.message_key == "eating_plan.entry_not_found"

    # ==================== TEST: Edit shared recipe (affects all participants) ====================

    # First, get the recipe to see current state
    get_recipe_resp = await rest.get(f"/recipes/{shared_recipe_id}")
    get_recipe_resp.assert_status_code(HttpStatus.OK)
    get_recipe_resp.entity(RecipeView)

    # Edit the shared recipe
    edit_shared_resp = await rest.patch(
        f"/recipes/{shared_recipe_id}",
        EditRecipeRequest(
            name="Deluxe Chicken Bowl",
            notes="Updated recipe",
            ingredients=[
                RecipeIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(250)),  # Increased
                RecipeIngredient(product_id=rice.id, amount=ProductAmount.of_grams(200)),  # Increased
            ],
        ),
    )
    edit_shared_resp.assert_status_code(HttpStatus.OK)
    edited_recipe = edit_shared_resp.entity(RecipeView)
    assert edited_recipe.name == "Deluxe Chicken Bowl"
    assert len(edited_recipe.ingredients) == 2

    # Verify the change affects all participants in the plan
    plan_after_edit = await rest.get(f"/eating-plan?from_date={today}&to_date={today}")
    plan_after_edit.assert_status_code(HttpStatus.OK)
    plan_data = plan_after_edit.entity(EatingPlanView)
    today_after_edit = plan_data.days[0]
    dinner_after_edit = next(s for s in today_after_edit.slots if s.slot_id == dinner_slot.id)
    shared_meal_after_edit = dinner_after_edit.meals[0]
    assert shared_meal_after_edit.recipe.name == "Deluxe Chicken Bowl"

    # ==================== ERROR: Recipe not found when editing ====================

    random_recipe_id = shared_recipe_id.__class__()
    edit_not_found_resp = await rest.patch(
        f"/recipes/{random_recipe_id}",
        EditRecipeRequest(name="Should Fail"),
    )
    edit_not_found_resp.assert_status_code(HttpStatus.NOT_FOUND)
    assert edit_not_found_resp.entity(ErrorResponse).error.message_key == "recipes.not_found"

    # ==================== TEST: Split meal for one user ====================

    split_resp = await rest.post(f"/eating-plan/entries/{entry2_id}/split")
    split_resp.assert_status_code(HttpStatus.OK)
    split_entry = split_resp.entity(EatingPlanEntry)
    assert split_entry.id == entry2_id
    split_recipe_id = split_entry.recipe_id

    # Verify the split created a different recipe_id
    assert split_recipe_id != shared_recipe_id

    # Verify the split created an independent recipe
    get_split_recipe_resp = await rest.get(f"/recipes/{split_recipe_id}")
    get_split_recipe_resp.assert_status_code(HttpStatus.OK)
    split_recipe = get_split_recipe_resp.entity(RecipeView)
    assert split_recipe.name == "Deluxe Chicken Bowl"  # Copied from shared
    assert len(split_recipe.ingredients) == 2

    # ==================== TEST: Edit split (individual) recipe - verify isolation ====================

    edit_split_resp = await rest.patch(
        f"/recipes/{split_recipe_id}",
        EditRecipeRequest(
            name="Personal Chicken Bowl",
            ingredients=[
                RecipeIngredient(product_id=chicken.id, amount=ProductAmount.of_grams(100)),  # Much smaller
                RecipeIngredient(product_id=broccoli.id, amount=ProductAmount.of_grams(300)),  # More veggies
            ],
        ),
    )
    edit_split_resp.assert_status_code(HttpStatus.OK)
    edited_split_recipe = edit_split_resp.entity(RecipeView)
    assert edited_split_recipe.name == "Personal Chicken Bowl"
    assert len(edited_split_recipe.ingredients) == 2

    # Verify the shared recipe is unchanged
    get_shared_after_split_edit = await rest.get(f"/recipes/{shared_recipe_id}")
    get_shared_after_split_edit.assert_status_code(HttpStatus.OK)
    shared_after_split_edit = get_shared_after_split_edit.entity(RecipeView)
    assert shared_after_split_edit.name == "Deluxe Chicken Bowl"  # Still the shared name
    assert len(shared_after_split_edit.ingredients) == 2
    assert shared_after_split_edit.ingredients[0].amount.to_grams() == Decimal("250")  # Original shared amount

    # Verify in eating plan view that split meal shows separately
    plan_after_split = await rest.get(f"/eating-plan?from_date={today}&to_date={today}")
    plan_after_split.assert_status_code(HttpStatus.OK)
    plan_split_data = plan_after_split.entity(EatingPlanView)
    today_split = plan_split_data.days[0]
    dinner_split = next(s for s in today_split.slots if s.slot_id == dinner_slot.id)
    assert len(dinner_split.meals) == 2  # Now two separate meals

    shared_meal_view = next(m for m in dinner_split.meals if m.recipe.id == shared_recipe_id)
    assert len(shared_meal_view.participants) == 1  # Only one user left on shared

    split_meal_view = next(m for m in dinner_split.meals if m.recipe.id == split_recipe_id)
    assert split_meal_view.recipe.name == "Personal Chicken Bowl"
    assert len(split_meal_view.participants) == 1

    # ==================== TEST: Delete individual entry ====================

    delete_entry_resp = await rest.delete(f"/eating-plan/entries/{entry1_id}")
    delete_entry_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify the plan after single delete
    plan_after_single_delete = await rest.get(f"/eating-plan?from_date={today}&to_date={today}")
    plan_after_single_delete.assert_status_code(HttpStatus.OK)
    plan_single_delete_data = plan_after_single_delete.entity(EatingPlanView)
    today_single_delete = plan_single_delete_data.days[0]
    dinner_single_delete = next(s for s in today_single_delete.slots if s.slot_id == dinner_slot.id)

    # After deleting entry1, we should have exactly 1 meal (the split one for entry2)
    assert len(dinner_single_delete.meals) == 1
    assert dinner_single_delete.meals[0].recipe.id == split_recipe_id

    # ==================== TEST: Group delete shared meal ====================

    # First, create a new shared meal for testing group delete (use different date)
    day_after_tomorrow = tomorrow + timedelta(days=1)
    new_shared_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=day_after_tomorrow, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=uid) for uid in user_ids[:2]],
            default_portion=Decimal("1.0"),
            link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=day_after_tomorrow, end=day_after_tomorrow),
        ),
    )
    new_shared_resp.assert_status_code(HttpStatus.CREATED)
    new_shared_entries = new_shared_resp.entity_list(EatingPlanEntry)
    new_shared_recipe_id = new_shared_entries[0].recipe_id

    # Group delete
    group_delete_resp = await rest.delete(f"/eating-plan/meals/{new_shared_recipe_id}")
    group_delete_resp.assert_status_code(HttpStatus.NO_CONTENT)

    # Verify all entries are removed for that date
    plan_after_group_delete = await rest.get(
        f"/eating-plan?from_date={day_after_tomorrow}&to_date={day_after_tomorrow}"
    )
    plan_after_group_delete.assert_status_code(HttpStatus.OK)
    plan_group_delete_data = plan_after_group_delete.entity(EatingPlanView)

    # After group delete, day_after_tomorrow should have no meals in dinner slot
    assert len(plan_group_delete_data.days) == 1
    day_delete_view = plan_group_delete_data.days[0]
    dinner_delete_view = next((s for s in day_delete_view.slots if s.slot_id == dinner_slot.id), None)
    if dinner_delete_view:
        assert len(dinner_delete_view.meals) == 0

    # ==================== FINAL VALIDATION ====================

    # Verify final eating plan state
    final_plan_resp = await rest.get(f"/eating-plan?from_date={today}&to_date={tomorrow}")
    final_plan_resp.assert_status_code(HttpStatus.OK)
    final_plan = final_plan_resp.entity(EatingPlanView)

    # Verify we have 2 days in the plan
    assert len(final_plan.days) == 2

    # Tomorrow should still have the ad-hoc meal
    final_tomorrow = next(d for d in final_plan.days if d.date == tomorrow)
    final_tomorrow_dinner = next(s for s in final_tomorrow.slots if s.slot_id == dinner_slot.id)
    assert len(final_tomorrow_dinner.meals) == 1
    assert final_tomorrow_dinner.meals[0].recipe.id == ad_hoc_recipe_id
