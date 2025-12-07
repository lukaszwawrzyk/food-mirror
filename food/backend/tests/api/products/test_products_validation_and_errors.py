from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.core.errors.error_response import ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import (
    CreateProductCategoryRequest,
    CreateProductRequest,
    UpdateProductCategoryRequest,
    UpdateProductRequest,
)
from foodapp.features.products.views import ProductCategoryView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_products_validation_and_error_mapping(rest: ApiClient):
    # Validation: empty name on create
    invalid_create_response = await rest.post(
        "/products",
        {"name": " ", "category_id": None, "nutrients": {"kcal": 1, "protein": 1.0, "fat": 1.0, "carbs": 1.0}},
    )
    invalid_create_response.assert_status_code(HttpStatus.UNPROCESSABLE_ENTITY)
    assert invalid_create_response.entity(ErrorResponse).error.message_key == "validation.failed"

    # Create a valid category
    category_resp = await rest.post("/products/categories", CreateProductCategoryRequest(name="Produce"))
    category_resp.assert_status_code(HttpStatus.CREATED)
    category = category_resp.entity(ProductCategoryView)

    # Invalid reference: create product with non-existent category id
    invalid_ref = await rest.post(
        "/products",
        CreateProductRequest(
            name="Apple",
            category_id=category.id.__class__(),  # random new TypedUUID
            nutrients=Nutrients(kcal=52, protein=0.3, fat=0.2, carbs=14.0),
        ),
    )
    invalid_ref.assert_status_code(HttpStatus.BAD_REQUEST)
    assert invalid_ref.entity(ErrorResponse).error.message_key == "products.categories.invalid_reference"

    # Duplicate category name
    dup_cat = await rest.post("/products/categories", CreateProductCategoryRequest(name="Produce"))
    dup_cat.assert_status_code(HttpStatus.CONFLICT)
    assert dup_cat.entity(ErrorResponse).error.message_key == "products.categories.duplicate_name"

    # Duplicate product name (normalized)
    create_1 = await rest.post(
        "/products",
        CreateProductRequest(
            name="Smoked Gouda",
            category_id=None,
            nutrients=Nutrients(kcal=356, protein=25.0, fat=27.0, carbs=2.0),
        ),
    )
    create_1.assert_status_code(HttpStatus.CREATED)
    _p = create_1.entity(Product)

    duplicate = await rest.post(
        "/products",
        CreateProductRequest(
            name="  smoked   gouda ",
            category_id=None,
            nutrients=Nutrients(kcal=350, protein=24.0, fat=28.0, carbs=3.0),
        ),
    )
    duplicate.assert_status_code(HttpStatus.CONFLICT)
    assert duplicate.entity(ErrorResponse).error.message_key == "products.duplicate_name"

    # Duplicate on update: create another product then attempt to rename to existing normalized name
    create_2 = await rest.post(
        "/products",
        CreateProductRequest(
            name="Cheddar",
            category_id=None,
            nutrients=Nutrients(kcal=402, protein=25.0, fat=33.0, carbs=1.3),
        ),
    )
    create_2.assert_status_code(HttpStatus.CREATED)
    p2 = create_2.entity(Product)

    dup_update = await rest.patch(f"/products/{p2.id}", UpdateProductRequest(name=" smoked    gouda"))
    dup_update.assert_status_code(HttpStatus.CONFLICT)
    assert dup_update.entity(ErrorResponse).error.message_key == "products.duplicate_name"

    # Not found: product/category ids
    # Not found: get/update/delete/unarchive/archive with random id
    random_pid = _p.id.__class__()
    not_found_get = await rest.get(f"/products/{random_pid}")
    not_found_get.assert_status_code(HttpStatus.NOT_FOUND)
    assert not_found_get.entity(ErrorResponse).error.message_key == "products.not_found"

    not_found_update = await rest.patch(f"/products/{random_pid}", UpdateProductRequest(name="X"))
    not_found_update.assert_status_code(HttpStatus.NOT_FOUND)
    assert not_found_update.entity(ErrorResponse).error.message_key == "products.not_found"

    not_found_archive = await rest.post(f"/products/{random_pid}/archive")
    not_found_archive.assert_status_code(HttpStatus.NOT_FOUND)
    assert not_found_archive.entity(ErrorResponse).error.message_key == "products.not_found"

    not_found_unarchive = await rest.post(f"/products/{random_pid}/unarchive")
    not_found_unarchive.assert_status_code(HttpStatus.NOT_FOUND)
    assert not_found_unarchive.entity(ErrorResponse).error.message_key == "products.not_found"

    not_found_delete = await rest.delete(f"/products/{random_pid}")
    not_found_delete.assert_status_code(HttpStatus.NOT_FOUND)

    cat_not_found_get = await rest.get(f"/products/categories/{category.id.__class__()}?with_counts=true")
    cat_not_found_get.assert_status_code(HttpStatus.NOT_FOUND)
    assert cat_not_found_get.entity(ErrorResponse).error.message_key == "products.categories.not_found"

    # Update validation: too long name and ensure field_errors present
    long_name = "x" * 500
    invalid_update = await rest.patch(f"/products/{_p.id}", {"name": long_name})
    invalid_update.assert_status_code(HttpStatus.UNPROCESSABLE_ENTITY)
    error = invalid_update.entity(ErrorResponse)
    assert error.error.message_key == "validation.failed"
    assert error.error.field_errors is not None

    # Category update/delete non-existent
    random_cid = category.id.__class__()
    cat_update_nf = await rest.patch(f"/products/categories/{random_cid}", UpdateProductCategoryRequest(name="X"))
    cat_update_nf.assert_status_code(HttpStatus.NOT_FOUND)
    assert cat_update_nf.entity(ErrorResponse).error.message_key == "products.categories.not_found"

    cat_delete_nf = await rest.delete(f"/products/categories/{random_cid}")
    cat_delete_nf.assert_status_code(HttpStatus.NOT_FOUND)
