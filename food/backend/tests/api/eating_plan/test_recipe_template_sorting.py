from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from datetime import date, timedelta
from decimal import Decimal

import pytest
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
from foodapp.features.eating_plan_integration.views import EatingPlanRecipeTemplateSearchResult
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
async def test_recipe_templates_sorted_by_last_eaten_asc(rest: ApiClient):
    """Oldest last eaten first, never eaten before any eaten, then tie-break by name."""
    # Product
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Sorting Helper Product",
            nutrients=Nutrients(kcal=100, protein=Decimal("10"), fat=Decimal("1"), carbs=Decimal("5")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    # Meal slot and user
    slots_resp = await rest.get("/meal-slots")
    slots_resp.assert_status_code(HttpStatus.OK)
    slots = slots_resp.entity_list(MealSlot)
    slot = slots[0]

    users_resp = await rest.get("/users")
    users = users_resp.entity_list(UserView)
    user = users[0]

    # Create templates
    async def create_template(name: str) -> RecipeTemplateDetailView:
        resp = await rest.post(
            "/recipe-templates",
            CreateRecipeTemplateRequest(
                name=name,
                notes=None,
                allowed_slot_ids=[slot.id],
                ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(50))],
            ),
        )
        resp.assert_status_code(HttpStatus.CREATED)
        return resp.entity(RecipeTemplateDetailView)

    never = await create_template("Never Eaten")
    older = await create_template("Older Meal")
    recent = await create_template("Recent Meal")

    today = date.today()

    async def add_meal(template: RecipeTemplateDetailView, day: date):
        add_resp = await rest.post(
            "/eating-plan/meals",
            AddMealsRequest(
                source=RecipeSourceFromTemplate(template_id=template.template_id),
                placement=CellPlacement(cells=[CellCoord(date=day, slot_id=slot.id)]),
                participants=[ParticipantPortion(user_id=user.id, portion=None)],
                default_portion=Decimal("1.0"),
                link_info=LinkInfo(mode=LinkMode.INDEPENDENT, start=day, end=day),
            ),
        )
        add_resp.assert_status_code(HttpStatus.CREATED)

    await add_meal(older, today - timedelta(days=10))
    await add_meal(recent, today - timedelta(days=1))

    # Query with last_eaten sorting
    search_resp = await rest.get("/eating-plan/recipe-templates?sort_field=last_eaten&sort_order=asc&page_size=20")
    search_resp.assert_status_code(HttpStatus.OK)
    result = search_resp.entity(EatingPlanRecipeTemplateSearchResult)

    items = result.items
    name_to_index = {
        item.name: idx for idx, item in enumerate(items) if item.name in {never.name, older.name, recent.name}
    }

    assert name_to_index[never.name] < name_to_index[older.name] < name_to_index[recent.name]
    never_item = next(item for item in items if item.name == never.name)
    older_item = next(item for item in items if item.name == older.name)
    recent_item = next(item for item in items if item.name == recent.name)

    assert never_item.last_eaten_at is None
    assert older_item.last_eaten_at < recent_item.last_eaten_at
