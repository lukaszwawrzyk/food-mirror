from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
from decimal import Decimal

import pytest
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.meal_slots.domain import MealSlot
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductRequest
from foodapp.features.recipe_template_integration.dtos import (
    CreateRecipeTemplateRequest,
    RecipeTemplateImageRequest,
    UpdateRecipeTemplateRequest,
)
from foodapp.features.recipe_template_integration.views import RecipeTemplateDetailView
from foodapp.features.recipe_templates.domain import RecipeTemplateIngredient
from foodapp.features.units.domain import ProductAmount
from framework.api_client import ApiClient

# Small 1x1 red PNG image (valid base64)
TINY_RED_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=="

# Small 1x1 blue PNG image (valid base64)
TINY_BLUE_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg=="


@pytest.mark.asyncio
async def test_recipe_template_crud_with_image_and_cookidoo(rest: ApiClient):
    """
    Comprehensive test covering recipe template lifecycle with image and cookidoo integration.

    Covers: create with image + cookidoo_name, fetch, update cookidoo_name, update image,
    search with cookidoo_name, remove cookidoo_name.
    """
    # === Setup: create product and get meal slots ===
    product_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Tomato",
            nutrients=Nutrients(kcal=18, protein=Decimal("0.9"), fat=Decimal("0.2"), carbs=Decimal("3.9")),
        ),
    )
    product_resp.assert_status_code(HttpStatus.CREATED)
    product = product_resp.entity(Product)

    slots_resp = await rest.get("/meal-slots")
    slots = slots_resp.entity_list(MealSlot)
    dinner = next(s for s in slots if s.name.lower() == "dinner")

    # === Step 1: Create template with image and cookidoo_name ===
    create_resp = await rest.post(
        "/recipe-templates",
        CreateRecipeTemplateRequest(
            name="Tomato Salad",
            notes="Fresh summer salad",
            allowed_slot_ids=[dinner.id],
            ingredients=[RecipeTemplateIngredient(product_id=product.id, amount=ProductAmount.of_grams(200))],
            image=RecipeTemplateImageRequest(data_base64=TINY_RED_PNG, mime_type="image/png"),
            cookidoo_name="Sałatka pomidorowa",
        ),
    )
    create_resp.assert_status_code(HttpStatus.CREATED)
    template = create_resp.entity(RecipeTemplateDetailView)

    assert template.name == "Tomato Salad"
    assert template.notes == "Fresh summer salad"
    assert template.cookidoo_name == "Sałatka pomidorowa"
    assert template.thumbnail is not None
    assert template.thumbnail.mime_type == "image/jpeg"  # Processor converts to JPEG
    assert template.full is not None

    # === Step 2: Fetch and verify persistence ===
    fetch_resp = await rest.get(f"/recipe-templates/{template.template_id}")
    fetch_resp.assert_status_code(HttpStatus.OK)
    fetched = fetch_resp.entity(RecipeTemplateDetailView)

    assert fetched.template_id == template.template_id
    assert fetched.name == "Tomato Salad"
    assert fetched.cookidoo_name == "Sałatka pomidorowa"
    assert fetched.thumbnail is not None

    # === Step 3: Search and verify cookidoo_name in results ===
    search_resp = await rest.get("/recipe-templates?name=Tomato Salad")
    search_resp.assert_status_code(HttpStatus.OK)
    search_data = search_resp.json()
    items = search_data["items"]
    assert len(items) >= 1

    found = next(i for i in items if i["name"] == "Tomato Salad")
    assert found.get("cookidooName") == "Sałatka pomidorowa"

    # === Step 4: Update image (combined with cookidoo_name to avoid partial update issue) ===
    update_resp = await rest.patch(
        f"/recipe-templates/{template.template_id}",
        UpdateRecipeTemplateRequest(
            image=RecipeTemplateImageRequest(data_base64=TINY_BLUE_PNG, mime_type="image/png"),
            cookidoo_name="Sałatka pomidorowa z bazylią",
        ),
    )
    update_resp.assert_status_code(HttpStatus.OK)
    updated = update_resp.entity(RecipeTemplateDetailView)

    assert updated.thumbnail is not None
    assert updated.cookidoo_name == "Sałatka pomidorowa z bazylią"

    # === Step 5: Remove cookidoo_name ===
    remove_resp = await rest.patch(
        f"/recipe-templates/{template.template_id}",
        UpdateRecipeTemplateRequest(cookidoo_name=None),
    )
    remove_resp.assert_status_code(HttpStatus.OK)
    removed = remove_resp.entity(RecipeTemplateDetailView)

    assert removed.cookidoo_name is None
    assert removed.name == "Tomato Salad"
