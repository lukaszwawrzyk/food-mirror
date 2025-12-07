from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.cooking_sessions.dtos import (
    AbortCookingSessionRequest,
    ConfirmCookingSessionRequest,
    CookingSessionCoordsRequest,
    StartCookingSessionRequest,
)
from foodapp.features.cooking_sessions.views import CookingSessionView, PaginatedCookingSessions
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
from foodapp.features.users.dtos import UserView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_start_confirm_list_cooking_session(rest: ApiClient):
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Test Product",
            nutrients=Nutrients(kcal=100, protein=Decimal("5.0"), fat=Decimal("2.0"), carbs=Decimal("10.0")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Cook Session Test",
            notes="",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(100))],
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    target_date = date.today() + timedelta(days=1)
    link_info = LinkInfo(mode=LinkMode.AUTO, start=target_date, end=target_date)
    meals_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=target_date, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.5"),
            link_info=link_info,
        ),
    )
    meals_resp.assert_status_code(HttpStatus.CREATED)
    entry = meals_resp.entity_list(EatingPlanEntry)[0]
    recipe_id = entry.recipe_id

    started_at = datetime.now(UTC)
    start_resp = await rest.post(
        "/cooking-sessions/start",
        StartCookingSessionRequest(
            coords=CookingSessionCoordsRequest(cook_date=target_date, meal_slot_id=dinner_slot.id, recipe_id=recipe_id),
            portions=None,
            started_at=started_at,
        ),
    )
    start_resp.assert_status_code(HttpStatus.CREATED)
    started_view = start_resp.entity(CookingSessionView)
    assert started_view.in_progress

    ended_at = started_at + timedelta(minutes=10)
    confirm_resp = await rest.post(
        "/cooking-sessions/confirm",
        ConfirmCookingSessionRequest(
            coords=CookingSessionCoordsRequest(cook_date=target_date, meal_slot_id=dinner_slot.id, recipe_id=recipe_id),
            ended_at=ended_at,
            duration_override_sec=650,
            portions=None,
        ),
    )
    confirm_resp.assert_status_code(HttpStatus.OK)
    confirmed = confirm_resp.entity(CookingSessionView)
    assert confirmed.portions == Decimal("1.5")
    assert confirmed.duration_override_sec == 650
    assert confirmed.in_progress is False

    list_resp = await rest.get(f"/cooking-sessions?recipe_template_id={template.template_id}&page=1&page_size=10")
    list_resp.assert_status_code(HttpStatus.OK)
    sessions = list_resp.entity(PaginatedCookingSessions)
    assert sessions.pagination.total == 1
    assert sessions.items[0].id == confirmed.id
    assert sessions.items[0].effective_duration_sec == 650


@pytest.mark.asyncio
async def test_update_completed_session(rest: ApiClient):
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Edit Product",
            nutrients=Nutrients(kcal=120, protein=Decimal("6.0"), fat=Decimal("3.0"), carbs=Decimal("12.0")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    dinner_slot = next(s for s in slots if s.name.lower() == "dinner")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Edit Session Template",
            notes="",
            allowed_slot_ids=[dinner_slot.id],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(120))],
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    target_date = date.today() + timedelta(days=3)
    link_info = LinkInfo(mode=LinkMode.AUTO, start=target_date, end=target_date)
    meals_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=target_date, slot_id=dinner_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.25"),
            link_info=link_info,
        ),
    )
    meals_resp.assert_status_code(HttpStatus.CREATED)
    entry = meals_resp.entity_list(EatingPlanEntry)[0]
    recipe_id = entry.recipe_id

    started_at = datetime.now(UTC)
    start_resp = await rest.post(
        "/cooking-sessions/start",
        StartCookingSessionRequest(
            coords=CookingSessionCoordsRequest(cook_date=target_date, meal_slot_id=dinner_slot.id, recipe_id=recipe_id),
            portions=None,
            started_at=started_at,
        ),
    )
    start_resp.assert_status_code(HttpStatus.CREATED)
    started_view = start_resp.entity(CookingSessionView)

    ended_at = started_at + timedelta(minutes=15)
    confirm_resp = await rest.post(
        "/cooking-sessions/confirm",
        ConfirmCookingSessionRequest(
            session_id=started_view.id,
            ended_at=ended_at,
            duration_override_sec=900,
            portions=None,
        ),
    )
    confirm_resp.assert_status_code(HttpStatus.OK)
    confirmed = confirm_resp.entity(CookingSessionView)
    assert confirmed.in_progress is False

    second_confirm = await rest.post(
        "/cooking-sessions/confirm",
        ConfirmCookingSessionRequest(
            session_id=confirmed.id,
            ended_at=confirmed.ended_at,
            duration_override_sec=1200,
            portions=Decimal("2.0"),
        ),
    )
    second_confirm.assert_status_code(HttpStatus.OK)
    updated = second_confirm.entity(CookingSessionView)
    assert updated.duration_override_sec == 1200
    assert updated.effective_duration_sec == 1200
    assert updated.portions == Decimal("2.0")
    assert updated.in_progress is False


@pytest.mark.asyncio
async def test_abort_cooking_session(rest: ApiClient):
    users_resp = await rest.get("/users")
    users_resp.assert_status_code(HttpStatus.OK)
    users = users_resp.entity_list(UserView)
    user_id = users[0].id

    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Abort Product",
            nutrients=Nutrients(kcal=50, protein=Decimal("2.0"), fat=Decimal("1.0"), carbs=Decimal("6.0")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    breakfast_slot = next(s for s in slots if s.name.lower() == "breakfast")

    template_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Abort Template",
            notes="",
            allowed_slot_ids=[breakfast_slot.id],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(80))],
            eat_fresh_only=False,
            overnight_cook=False,
        ),
    )
    template_resp.assert_status_code(HttpStatus.CREATED)
    template = template_resp.entity(RecipeTemplateDetailView)

    target_date = date.today() + timedelta(days=2)
    link_info = LinkInfo(mode=LinkMode.AUTO, start=target_date, end=target_date)
    meals_resp = await rest.post(
        "/eating-plan/meals",
        AddMealsRequest(
            source=RecipeSourceFromTemplate(template_id=template.template_id),
            placement=CellPlacement(cells=[CellCoord(date=target_date, slot_id=breakfast_slot.id)]),
            participants=[ParticipantPortion(user_id=user_id)],
            default_portion=Decimal("1.0"),
            link_info=link_info,
        ),
    )
    meals_resp.assert_status_code(HttpStatus.CREATED)
    entry = meals_resp.entity_list(EatingPlanEntry)[0]
    recipe_id = entry.recipe_id

    start_resp = await rest.post(
        "/cooking-sessions/start",
        StartCookingSessionRequest(
            coords=CookingSessionCoordsRequest(
                cook_date=target_date, meal_slot_id=breakfast_slot.id, recipe_id=recipe_id
            ),
            portions=Decimal("1.0"),
            started_at=datetime.now(UTC),
        ),
    )
    start_resp.assert_status_code(HttpStatus.CREATED)
    started_view = start_resp.entity(CookingSessionView)

    abort_resp = await rest.post(
        "/cooking-sessions/abort",
        AbortCookingSessionRequest(session_id=started_view.id),
    )
    abort_resp.assert_status_code(HttpStatus.NO_CONTENT)

    list_resp = await rest.get(f"/cooking-sessions?recipe_template_id={template.template_id}")
    list_resp.assert_status_code(HttpStatus.OK)
    sessions = list_resp.entity(PaginatedCookingSessions)
    assert sessions.pagination.total == 0
