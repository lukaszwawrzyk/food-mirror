"""Test product storage_location_id_override functionality."""

from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.features.products.domain import Product
from foodapp.features.storage_locations.domain import StorageLocation
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_create_product_with_storage_location_override(rest: ApiClient):
    """Test creating a product with storage_location_id_override."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Test Override Fridge"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a product with storage_location_id_override
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Test Product with Override",
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
            "storageLocationIdOverride": str(storage_loc.id),
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)

    # Verify the override was set
    assert product.storage_location_id_override == storage_loc.id

    # Fetch the product again to verify persistence
    get_resp = await rest.get(f"/products/{product.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(Product)
    assert fetched.storage_location_id_override == storage_loc.id

    # Cleanup
    await rest.delete(f"/products/{product.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_create_product_without_storage_location_override(rest: ApiClient):
    """Test creating a product without storage_location_id_override (should be None)."""
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Test Product No Override",
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)

    # Verify the override is None
    assert product.storage_location_id_override is None

    # Fetch the product again to verify
    get_resp = await rest.get(f"/products/{product.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(Product)
    assert fetched.storage_location_id_override is None

    # Cleanup
    await rest.delete(f"/products/{product.id}")


@pytest.mark.asyncio
async def test_update_product_storage_location_override(rest: ApiClient):
    """Test updating a product's storage_location_id_override."""
    # Create two storage locations
    create_loc1_resp = await rest.post("/storage-locations", {"name": "Location 1"})
    create_loc1_resp.assert_status_code(201)
    storage_loc1 = create_loc1_resp.entity(StorageLocation)

    create_loc2_resp = await rest.post("/storage-locations", {"name": "Location 2"})
    create_loc2_resp.assert_status_code(201)
    storage_loc2 = create_loc2_resp.entity(StorageLocation)

    # Create a product without override
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Test Product for Update",
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)
    assert product.storage_location_id_override is None

    # Update to add storage location override
    update1_resp = await rest.patch(
        f"/products/{product.id}",
        {"storageLocationIdOverride": str(storage_loc1.id)},
    )
    update1_resp.assert_status_code(200)
    updated1 = update1_resp.entity(Product)
    assert updated1.storage_location_id_override == storage_loc1.id

    # Verify persistence
    get1_resp = await rest.get(f"/products/{product.id}")
    get1_resp.assert_status_code(200)
    fetched1 = get1_resp.entity(Product)
    assert fetched1.storage_location_id_override == storage_loc1.id

    # Update to change to a different storage location
    update2_resp = await rest.patch(
        f"/products/{product.id}",
        {"storageLocationIdOverride": str(storage_loc2.id)},
    )
    update2_resp.assert_status_code(200)
    updated2 = update2_resp.entity(Product)
    assert updated2.storage_location_id_override == storage_loc2.id

    # Verify persistence
    get2_resp = await rest.get(f"/products/{product.id}")
    get2_resp.assert_status_code(200)
    fetched2 = get2_resp.entity(Product)
    assert fetched2.storage_location_id_override == storage_loc2.id

    # Cleanup
    await rest.delete(f"/products/{product.id}")
    await rest.delete(f"/storage-locations/{storage_loc1.id}")
    await rest.delete(f"/storage-locations/{storage_loc2.id}")


@pytest.mark.asyncio
async def test_clear_product_storage_location_override(rest: ApiClient):
    """Test clearing (setting to None) a product's storage_location_id_override."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Temp Location"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a product with override
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Test Product for Clear",
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
            "storageLocationIdOverride": str(storage_loc.id),
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)
    assert product.storage_location_id_override == storage_loc.id

    # Clear the override by setting to None
    clear_resp = await rest.patch(
        f"/products/{product.id}",
        {"storageLocationIdOverride": None},
    )
    clear_resp.assert_status_code(200)
    cleared = clear_resp.entity(Product)
    assert cleared.storage_location_id_override is None

    # Verify persistence
    get_resp = await rest.get(f"/products/{product.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(Product)
    assert fetched.storage_location_id_override is None

    # Cleanup
    await rest.delete(f"/products/{product.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_update_other_fields_preserves_storage_location_override(rest: ApiClient):
    """Test that updating other fields doesn't accidentally clear storage_location_id_override."""
    # Create a storage location
    create_loc_resp = await rest.post("/storage-locations", {"name": "Preserve Test Location"})
    create_loc_resp.assert_status_code(201)
    storage_loc = create_loc_resp.entity(StorageLocation)

    # Create a product with override
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Test Product Preserve",
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
            "storageLocationIdOverride": str(storage_loc.id),
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)
    assert product.storage_location_id_override == storage_loc.id

    # Update name only (don't send storage_location_id_override)
    update_name_resp = await rest.patch(
        f"/products/{product.id}",
        {"name": "Updated Name"},
    )
    update_name_resp.assert_status_code(200)
    updated_name = update_name_resp.entity(Product)
    assert updated_name.name == "Updated Name"
    assert updated_name.storage_location_id_override == storage_loc.id  # Should be preserved!

    # Update nutrients only
    update_nutrients_resp = await rest.patch(
        f"/products/{product.id}",
        {"nutrients": {"kcal": 200, "protein": "20.0", "fat": "10.0", "carbs": "30.0"}},
    )
    update_nutrients_resp.assert_status_code(200)
    updated_nutrients = update_nutrients_resp.entity(Product)
    assert updated_nutrients.nutrients.kcal == 200
    assert updated_nutrients.storage_location_id_override == storage_loc.id  # Should be preserved!

    # Verify final state persisted correctly
    get_resp = await rest.get(f"/products/{product.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(Product)
    assert fetched.name == "Updated Name"
    assert fetched.nutrients.kcal == 200
    assert fetched.storage_location_id_override == storage_loc.id

    # Cleanup
    await rest.delete(f"/products/{product.id}")
    await rest.delete(f"/storage-locations/{storage_loc.id}")


@pytest.mark.asyncio
async def test_product_with_category_and_override(rest: ApiClient):
    """Test that a product can have both a category (with default storage) AND an override."""
    # Create two storage locations
    create_default_loc_resp = await rest.post("/storage-locations", {"name": "Default Pantry"})
    create_default_loc_resp.assert_status_code(201)
    default_loc = create_default_loc_resp.entity(StorageLocation)

    create_override_loc_resp = await rest.post("/storage-locations", {"name": "Override Fridge"})
    create_override_loc_resp.assert_status_code(201)
    override_loc = create_override_loc_resp.entity(StorageLocation)

    # Create a category with default storage location
    create_cat_resp = await rest.post(
        "/products/categories",
        {"name": "Test Category", "defaultStorageLocationId": str(default_loc.id)},
    )
    create_cat_resp.assert_status_code(201)
    category = create_cat_resp.json()

    # Create a product in this category with an override (override should take precedence)
    create_product_resp = await rest.post(
        "/products",
        {
            "name": "Product with Both",
            "categoryId": category["id"],
            "nutrients": {"kcal": 100, "protein": "10.0", "fat": "5.0", "carbs": "15.0"},
            "storageLocationIdOverride": str(override_loc.id),
        },
    )
    create_product_resp.assert_status_code(201)
    product = create_product_resp.entity(Product)
    assert product.category_id is not None
    assert product.storage_location_id_override == override_loc.id

    # Verify persistence
    get_resp = await rest.get(f"/products/{product.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(Product)
    assert fetched.storage_location_id_override == override_loc.id

    # Cleanup
    await rest.delete(f"/products/{product.id}")
    await rest.delete(f"/products/categories/{category['id']}")
    await rest.delete(f"/storage-locations/{default_loc.id}")
    await rest.delete(f"/storage-locations/{override_loc.id}")
