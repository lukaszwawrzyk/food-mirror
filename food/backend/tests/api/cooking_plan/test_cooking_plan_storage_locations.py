"""API tests for storage location resolution in cooking plan.

Tests that storage locations are correctly populated in cooking plan responses:
- Products with storage_location_id_override
- Products inheriting from category default_storage_location_id
- Products with no storage location
"""

from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date
from decimal import Decimal

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.cooking_plan.views import CookingTaskView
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
from foodapp.features.products.dtos import CreateProductRequest
from foodapp.features.recipe_template_integration.dtos import CreateRecipeTemplateRequest
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.storage_locations.domain import StorageLocation
from foodapp.features.units.domain import ProductAmount
from foodapp.features.users.dtos import UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_cooking_plan_storage_location_override(rest: ApiClient):
    """Test that products with storage_location_id_override show the override location."""
    # Get current user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    # Create storage locations
    fridge_resp = await rest.post("/storage-locations", {"name": "Fridge"})
    fridge_resp.assert_status_code(HttpStatus.CREATED)
    fridge = fridge_resp.entity(StorageLocation)

    pantry_resp = await rest.post("/storage-locations", {"name": "Pantry"})
    pantry_resp.assert_status_code(HttpStatus.CREATED)
    pantry = pantry_resp.entity(StorageLocation)

    # Create category with default storage location (pantry)
    category_resp = await rest.post(
        "/products/categories",
        {"name": "Dairy", "defaultStorageLocationId": str(pantry.id)},
    )
    category_resp.assert_status_code(HttpStatus.CREATED)
    category = category_resp.json()

    # Create product with category AND override (override should win)
    milk_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Milk",
            category_id=category["id"],
            nutrients=Nutrients(kcal=60, protein=Decimal("3.0"), fat=Decimal("3.0"), carbs=Decimal("5.0")),
            storage_location_id_override=fridge.id,
        ),
    )
    milk_resp.assert_status_code(HttpStatus.CREATED)
    milk = milk_resp.entity(Product)

    # Create recipe template
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    breakfast_slot = next(s for s in slots if s.name.lower() == "breakfast")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Cereal with Milk",
            notes="Breakfast recipe",
            allowed_slot_ids=[breakfast_slot.id],
            eat_fresh_only=False,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=milk.id, amount=ProductAmount.of_grams(200)),
            ],
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal to eating plan
    today = date.today()
    link_info = LinkInfo(mode=LinkMode.AUTO, start=today, end=today)
    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=breakfast_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    add_resp.assert_status_code(HttpStatus.CREATED)

    # Fetch cooking plan
    cooking_plan_resp = await rest.get(f"/cooking-plan?from_date={today}&to_date={today}")
    cooking_plan_resp.assert_status_code(HttpStatus.OK)
    sessions = cooking_plan_resp.entity_list(CookingTaskView)

    assert len(sessions) == 1
    session = sessions[0]
    assert len(session.recipe.ingredients) == 1
    ingredient = session.recipe.ingredients[0]

    # Verify the product has the correct storage location (override, not category default)
    assert ingredient.product.id == milk.id
    assert ingredient.product.storage_location is not None, "Storage location should be populated!"
    assert ingredient.product.storage_location.id == fridge.id, (
        "Should use override (Fridge), not category default (Pantry)"
    )
    assert ingredient.product.storage_location.name == "Fridge"


@pytest.mark.asyncio
async def test_cooking_plan_storage_location_from_category_default(rest: ApiClient):
    """Test that products without override inherit category's default_storage_location_id."""
    # Get current user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    # Create storage location
    freezer_resp = await rest.post("/storage-locations", {"name": "Freezer"})
    freezer_resp.assert_status_code(HttpStatus.CREATED)
    freezer = freezer_resp.entity(StorageLocation)

    # Create category with default storage location
    category_resp = await rest.post(
        "/products/categories",
        {"name": "Frozen Foods", "defaultStorageLocationId": str(freezer.id)},
    )
    category_resp.assert_status_code(HttpStatus.CREATED)
    category = category_resp.json()

    # Create product with category but NO override
    ice_cream_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Ice Cream",
            category_id=category["id"],
            nutrients=Nutrients(kcal=200, protein=Decimal("3.0"), fat=Decimal("11.0"), carbs=Decimal("23.0")),
        ),
    )
    ice_cream_resp.assert_status_code(HttpStatus.CREATED)
    ice_cream = ice_cream_resp.entity(Product)

    # Create recipe template
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    supper_slot = next(s for s in slots if s.name.lower() == "supper")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Ice Cream Bowl",
            notes="Dessert",
            allowed_slot_ids=[supper_slot.id],
            eat_fresh_only=False,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=ice_cream.id, amount=ProductAmount.of_grams(100)),
            ],
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal to eating plan
    today = date.today()
    link_info = LinkInfo(mode=LinkMode.AUTO, start=today, end=today)
    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=supper_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    add_resp.assert_status_code(HttpStatus.CREATED)

    # Fetch cooking plan
    cooking_plan_resp = await rest.get(f"/cooking-plan?from_date={today}&to_date={today}")
    cooking_plan_resp.assert_status_code(HttpStatus.OK)
    sessions = cooking_plan_resp.entity_list(CookingTaskView)

    assert len(sessions) == 1
    session = sessions[0]
    assert len(session.recipe.ingredients) == 1
    ingredient = session.recipe.ingredients[0]

    # Verify the product has storage location from category default
    assert ingredient.product.id == ice_cream.id
    assert ingredient.product.storage_location is not None, "Storage location should be populated from category!"
    assert ingredient.product.storage_location.id == freezer.id, "Should use category default (Freezer)"
    assert ingredient.product.storage_location.name == "Freezer"


@pytest.mark.asyncio
async def test_cooking_plan_storage_location_none_when_no_location(rest: ApiClient):
    """Test that products without category and without override have storage_location = None."""
    # Get current user
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    # Create product with no category and no override
    rice_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Rice",
            nutrients=Nutrients(kcal=130, protein=Decimal("2.7"), fat=Decimal("0.3"), carbs=Decimal("28.0")),
        ),
    )
    rice_resp.assert_status_code(HttpStatus.CREATED)
    rice = rice_resp.entity(Product)

    # Create recipe template
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Plain Rice",
            notes="Side dish",
            allowed_slot_ids=[dinner_slot.id],
            eat_fresh_only=False,
            overnight_cook=False,
            ingredients=[
                RecipeTemplateIngredient(product_id=rice.id, amount=ProductAmount.of_grams(150)),
            ],
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    # Add meal to eating plan
    today = date.today()
    link_info = LinkInfo(mode=LinkMode.AUTO, start=today, end=today)
    add_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=today, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    add_resp.assert_status_code(HttpStatus.CREATED)

    # Fetch cooking plan
    cooking_plan_resp = await rest.get(f"/cooking-plan?from_date={today}&to_date={today}")
    cooking_plan_resp.assert_status_code(HttpStatus.OK)
    sessions = cooking_plan_resp.entity_list(CookingTaskView)

    assert len(sessions) == 1
    session = sessions[0]
    assert len(session.recipe.ingredients) == 1
    ingredient = session.recipe.ingredients[0]

    # Verify the product has no storage location
    assert ingredient.product.id == rice.id
    assert ingredient.product.storage_location is None, (
        "Storage location should be None when no category and no override"
    )
