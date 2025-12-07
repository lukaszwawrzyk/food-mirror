from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.features.storage_locations.domain import StorageLocation
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_storage_locations_crud(rest: ApiClient):
    """Test CRUD operations for storage locations."""
    # Create a storage location
    create_resp = await rest.post("/storage-locations", {"name": "Fridge"})
    create_resp.assert_status_code(201)
    fridge = create_resp.entity(StorageLocation)
    assert fridge.name == "Fridge"
    assert fridge.id is not None

    # List all storage locations
    list_resp = await rest.get("/storage-locations")
    list_resp.assert_status_code(200)
    locations = [StorageLocation.model_validate(item) for item in list_resp.json()]
    assert len(locations) >= 1
    assert any(loc.id == fridge.id for loc in locations)

    # Get a single storage location
    get_resp = await rest.get(f"/storage-locations/{fridge.id}")
    get_resp.assert_status_code(200)
    fetched = get_resp.entity(StorageLocation)
    assert fetched.id == fridge.id
    assert fetched.name == "Fridge"

    # Update the storage location
    update_resp = await rest.patch(f"/storage-locations/{fridge.id}", {"name": "Main Fridge"})
    update_resp.assert_status_code(200)
    updated = update_resp.entity(StorageLocation)
    assert updated.name == "Main Fridge"

    # Delete the storage location
    delete_resp = await rest.delete(f"/storage-locations/{fridge.id}")
    delete_resp.assert_status_code(204)

    # Verify deletion
    get_deleted_resp = await rest.get(f"/storage-locations/{fridge.id}")
    get_deleted_resp.assert_status_code(404)


@pytest.mark.asyncio
async def test_storage_locations_duplicate_name(rest: ApiClient):
    """Test duplicate name validation for storage locations."""
    # Create first location
    create1_resp = await rest.post("/storage-locations", {"name": "Pantry"})
    create1_resp.assert_status_code(201)
    location1 = create1_resp.entity(StorageLocation)

    # Try to create with duplicate name
    create2_resp = await rest.post("/storage-locations", {"name": "Pantry"})
    create2_resp.assert_status_code(409)

    # Cleanup
    await rest.delete(f"/storage-locations/{location1.id}")
