"""Test category default storage location functionality."""

from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.features.products.dtos import CreateProductCategoryRequest, UpdateProductCategoryRequest
from foodapp.features.products.views import ProductCategoryView
from foodapp.features.storage_locations.domain import StorageLocation
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_category_default_storage_location(rest: ApiClient):
    """Test setting and updating a category's default storage location."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Test Fridge"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a category without a default storage location
    create_cat_resp = await rest.post("/products/categories", CreateProductCategoryRequest(name="Test Category"))
    create_cat_resp.assert_status_code(201)
    category = create_cat_resp.entity(ProductCategoryView)
    assert category.default_storage_location_id is None

    # Update the category to set a default storage location
    update_resp = await rest.patch(
        f"/products/categories/{category.id}",
        UpdateProductCategoryRequest(
            name=category.name,
            default_storage_location_id=storage_loc.id,
        ),
    )
    update_resp.assert_status_code(200)
    updated = update_resp.entity(ProductCategoryView)
    assert updated.default_storage_location_id == storage_loc.id

    # Verify the update persisted by fetching the category again
    get_resp = await rest.get(f"/products/categories/{category.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(ProductCategoryView)
    assert fetched.default_storage_location_id == storage_loc.id

    # Update to remove the storage location (set to None)
    clear_resp = await rest.patch(
        f"/products/categories/{category.id}",
        UpdateProductCategoryRequest(
            name=category.name,
            default_storage_location_id=None,
        ),
    )
    clear_resp.assert_status_code(200)
    cleared = clear_resp.entity(ProductCategoryView)
    assert cleared.default_storage_location_id is None

    # Verify the removal persisted
    get_cleared_resp = await rest.get(f"/products/categories/{category.id}")
    get_cleared_resp.assert_status_code(200)
    fetched_cleared = get_cleared_resp.entity(ProductCategoryView)
    assert fetched_cleared.default_storage_location_id is None

    # Cleanup
    await rest.delete(f"/products/categories/{category.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_create_category_with_storage_location(rest: ApiClient):
    """Test creating a category with a default storage location."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Test Pantry"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a category with a default storage location
    create_cat_resp = await rest.post(
        "/products/categories",
        CreateProductCategoryRequest(name="Dry Goods", default_storage_location_id=storage_loc.id),
    )
    create_cat_resp.assert_status_code(201)
    category = create_cat_resp.entity(ProductCategoryView)
    assert category.default_storage_location_id == storage_loc.id

    # Verify by fetching it again
    get_resp = await rest.get(f"/products/categories/{category.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(ProductCategoryView)
    assert fetched.default_storage_location_id == storage_loc.id

    # Cleanup
    await rest.delete(f"/products/categories/{category.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_safe_rename_preserves_location(rest: ApiClient):
    """Test that sending both name and storage location updates work correctly."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Test Pantry 3"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a category with a default storage location
    create_cat_resp = await rest.post(
        "/products/categories",
        CreateProductCategoryRequest(name="Drinks", default_storage_location_id=storage_loc.id),
    )
    create_cat_resp.assert_status_code(201)
    category = create_cat_resp.entity(ProductCategoryView)

    # Update name AND send existing storage location
    update_resp = await rest.patch(
        f"/products/categories/{category.id}",
        UpdateProductCategoryRequest(
            name="Cold Drinks",
            default_storage_location_id=category.default_storage_location_id,  # Send back what we got
        ),
    )
    update_resp.assert_status_code(200)
    updated = update_resp.entity(ProductCategoryView)

    # Verify name updated
    assert updated.name == "Cold Drinks"
    # Verify storage location PRESERVED
    assert updated.default_storage_location_id == storage_loc.id

    # Cleanup
    await rest.delete(f"/products/categories/{category.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_category_list_includes_storage_location(rest: ApiClient):
    """Test that the list endpoint returns storage location (regression test for list bug)."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Test List Storage"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a category with storage location
    create_cat_resp = await rest.post(
        "/products/categories",
        CreateProductCategoryRequest(name="List Test Category", default_storage_location_id=storage_loc.id),
    )
    create_cat_resp.assert_status_code(201)
    category = create_cat_resp.entity(ProductCategoryView)
    assert category.default_storage_location_id == storage_loc.id

    # Query via LIST endpoint
    list_resp = await rest.get("/products/categories?page=1&page_size=50&with_counts=true")
    list_resp.assert_status_code(200)
    list_data = list_resp.json()

    # Find our category in the list
    category_in_list = next((c for c in list_data["items"] if c["id"] == str(category.id)), None)
    assert category_in_list is not None, "Category should appear in list"

    # THIS WAS THE BUG: list endpoint was returning None for defaultStorageLocationId
    assert category_in_list["defaultStorageLocationId"] == str(storage_loc.id), (
        "Storage location MUST appear in list endpoint (was previously returning None)"
    )

    # Cleanup
    await rest.delete(f"/products/categories/{category.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")
