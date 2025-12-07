from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.core.query_models import Paginated
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import CreateProductRequest
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_products_archiving_flow(rest: ApiClient):
    create_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Peanut Butter",
            category_id=None,
            nutrients=Nutrients(kcal=588, protein=25.0, fat=50.0, carbs=20.0),
        ),
    )
    create_resp.assert_status_code(201)
    created = create_resp.entity(Product)

    # Archive
    archive_resp = await rest.post(f"/products/{created.id}/archive")
    archive_resp.assert_status_code(200)
    archived = archive_resp.entity(Product)
    assert archived.is_archived is True

    # Listing without include_archived should hide it
    list_resp = await rest.get("/products")
    list_resp.assert_status_code(200)
    non_archived = list_resp.entity(Paginated[Product])
    assert all(item.id != created.id for item in non_archived.items)

    # Listing with include_archived should show it
    list_with_archived = await rest.get("/products?include_archived=true")
    list_with_archived.assert_status_code(200)
    with_archived = list_with_archived.entity(Paginated[Product])
    assert any(item.id == created.id for item in with_archived.items)

    # Unarchive
    unarchive_resp = await rest.post(f"/products/{created.id}/unarchive")
    unarchive_resp.assert_status_code(200)
    unarchived = unarchive_resp.entity(Product)
    assert unarchived.is_archived is False

    # Verify present in default listing now
    list_after_unarchive = await rest.get("/products")
    list_after_unarchive.assert_status_code(200)
    visible = list_after_unarchive.entity(Paginated[Product])
    assert any(item.id == created.id for item in visible.items)
