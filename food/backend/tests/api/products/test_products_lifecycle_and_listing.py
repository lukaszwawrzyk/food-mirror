from __future__ import annotations

# gazelle:include_dep //food/backend/tests:conftest
import pytest
from foodapp.core.query_models import Paginated
from foodapp.features.products.domain import Nutrients, Product
from foodapp.features.products.dtos import (
    CreateProductCategoryRequest,
    CreateProductRequest,
    UpdateProductRequest,
)
from foodapp.features.products.queries import ProductSortBy
from foodapp.features.products.views import ProductCategoryView
from framework.api_client import ApiClient


@pytest.mark.asyncio
async def test_products_lifecycle_and_listing(rest: ApiClient):
    # Create two categories
    cat_a_resp = await rest.post("/products/categories", CreateProductCategoryRequest(name="Dairy"))
    cat_a_resp.assert_status_code(201)
    cat_a = cat_a_resp.entity(ProductCategoryView)

    cat_b_resp = await rest.post("/products/categories", CreateProductCategoryRequest(name="Bakery"))
    cat_b_resp.assert_status_code(201)
    cat_b = cat_b_resp.entity(ProductCategoryView)

    # Create several products across categories (and one without category)
    p1_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Smoked Gouda",
            category_id=cat_a.id.uuid,
            nutrients=Nutrients(kcal=356, protein=25.0, fat=27.0, carbs=2.0),
        ),
    )
    p1_resp.assert_status_code(201)
    p1 = p1_resp.entity(Product)

    p2_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Sourdough Bread",
            category_id=cat_b.id.uuid,
            nutrients=Nutrients(kcal=230, protein=8.0, fat=2.0, carbs=46.0),
        ),
    )
    p2_resp.assert_status_code(201)
    p2 = p2_resp.entity(Product)

    p3_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Greek Yogurt",
            category_id=cat_a.id.uuid,
            nutrients=Nutrients(kcal=59, protein=10.0, fat=0.4, carbs=3.6),
        ),
    )
    p3_resp.assert_status_code(201)
    p3_resp.entity(Product)

    p4_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Olive Oil",
            category_id=None,
            nutrients=Nutrients(kcal=884, protein=0.0, fat=100.0, carbs=0.0),
        ),
    )
    p4_resp.assert_status_code(201)
    p4_resp.entity(Product)

    # Update a product name and nutrients
    upd_resp = await rest.patch(
        f"/products/{p1.id}",
        UpdateProductRequest(
            name="Aged Smoked Gouda", nutrients=Nutrients(kcal=360, protein=25.0, fat=28.0, carbs=2.0)
        ),
    )
    upd_resp.assert_status_code(200)
    updated = upd_resp.entity(Product)
    assert updated.name == "Aged Smoked Gouda"
    assert updated.nutrients.kcal == 360

    # Basic list (non-archived default): should include all created
    list_resp = await rest.get("/products")
    list_resp.assert_status_code(200)
    products = list_resp.entity(Paginated[Product])
    names = [p.name for p in products.items]
    assert all(name in names for name in ["Aged Smoked Gouda", "Sourdough Bread", "Greek Yogurt", "Olive Oil"])  # noqa: E501

    # Filter by category_id (cat_a -> Dairy)
    list_cat_a = await rest.get(f"/products?category_id={cat_a.id}")
    list_cat_a.assert_status_code(200)
    cat_a_products = list_cat_a.entity(Paginated[Product])
    assert {p.category_id for p in cat_a_products.items} == {cat_a.id}

    # Query: fuzzy/exact ranking – search for "gouda" should put Gouda first
    search_resp = await rest.get("/products?query=gouda")
    search_resp.assert_status_code(200)
    search_results = search_resp.entity(Paginated[Product])
    assert len(search_results.items) >= 1
    assert search_results.items[0].name in {"Aged Smoked Gouda", "Smoked Gouda"}

    # Create products with Polish characters to test accent-insensitive search
    polish1_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Łosoś atlantycki",
            category_id=None,
            nutrients=Nutrients(kcal=142, protein=20.0, fat=6.0, carbs=0.0),
        ),
    )
    polish1_resp.assert_status_code(201)
    polish1_resp.entity(Product)

    polish2_resp = await rest.post(
        "/products",
        CreateProductRequest(
            name="Śledź w oleju",
            category_id=None,
            nutrients=Nutrients(kcal=200, protein=18.0, fat=13.0, carbs=0.0),
        ),
    )
    polish2_resp.assert_status_code(201)

    # Test Polish character search: searching with Polish characters should work
    search_polish_full = await rest.get("/products?query=łosoś")
    search_polish_full.assert_status_code(200)
    polish_full_results = search_polish_full.entity(Paginated[Product])
    polish_full_names = [p.name for p in polish_full_results.items]
    assert "Łosoś atlantycki" in polish_full_names

    # Test partial search with Polish character
    search_polish_partial = await rest.get("/products?query=ł")
    search_polish_partial.assert_status_code(200)
    polish_partial_results = search_polish_partial.entity(Paginated[Product])
    polish_partial_names = [p.name for p in polish_partial_results.items]
    assert "Łosoś atlantycki" in polish_partial_names

    # Test accent-insensitive search: searching without Polish characters should also work
    search_unaccented_full = await rest.get("/products?query=losos")
    search_unaccented_full.assert_status_code(200)
    unaccented_full_results = search_unaccented_full.entity(Paginated[Product])
    unaccented_full_names = [p.name for p in unaccented_full_results.items]
    assert "Łosoś atlantycki" in unaccented_full_names

    # Test partial search without accent
    search_unaccented_partial = await rest.get("/products?query=l")
    search_unaccented_partial.assert_status_code(200)
    unaccented_partial_results = search_unaccented_partial.entity(Paginated[Product])
    unaccented_partial_names = [p.name for p in unaccented_partial_results.items]
    assert "Łosoś atlantycki" in unaccented_partial_names

    # Test other Polish character (Ś)
    search_sledz_polish = await rest.get("/products?query=śledź")
    search_sledz_polish.assert_status_code(200)
    sledz_polish_results = search_sledz_polish.entity(Paginated[Product])
    sledz_polish_names = [p.name for p in sledz_polish_results.items]
    assert "Śledź w oleju" in sledz_polish_names

    # Test accent-insensitive for Ś
    search_sledz_unaccented = await rest.get("/products?query=sledz")
    search_sledz_unaccented.assert_status_code(200)
    sledz_unaccented_results = search_sledz_unaccented.entity(Paginated[Product])
    sledz_unaccented_names = [p.name for p in sledz_unaccented_results.items]
    assert "Śledź w oleju" in sledz_unaccented_names

    # Test fuzzy matching with typos: "łosos" (missing ś) should still find "Łosoś atlantycki"
    search_typo_losos = await rest.get("/products?query=łosos")
    search_typo_losos.assert_status_code(200)
    typo_losos_results = search_typo_losos.entity(Paginated[Product])
    typo_losos_names = [p.name for p in typo_losos_results.items]
    assert "Łosoś atlantycki" in typo_losos_names

    # Test fuzzy matching without accents: "losos" should find "Łosoś atlantycki"
    search_typo_unaccented = await rest.get("/products?query=losos")
    search_typo_unaccented.assert_status_code(200)
    typo_unaccented_results = search_typo_unaccented.entity(Paginated[Product])
    typo_unaccented_names = [p.name for p in typo_unaccented_results.items]
    assert "Łosoś atlantycki" in typo_unaccented_names

    # Sorting by KCAL desc should place Olive Oil before others
    sort_resp = await rest.get(f"/products?sort_by={ProductSortBy.KCAL.value}&sort_order=desc")
    sort_resp.assert_status_code(200)
    sorted_list = sort_resp.entity(Paginated[Product])
    assert len(sorted_list.items) >= 2
    assert sorted_list.items[0].name == "Olive Oil"

    # Pagination: request page_size=2 and ensure totals and stable ordering by id tie-breaker
    page1_resp = await rest.get("/products?page=1&page_size=2")
    page1_resp.assert_status_code(200)
    page1 = page1_resp.entity(Paginated[Product])
    assert page1.pagination.total == 6  # 4 original + 2 Polish products
    assert len(page1.items) == 2

    page2_resp = await rest.get("/products?page=2&page_size=2")
    page2_resp.assert_status_code(200)
    page2 = page2_resp.entity(Paginated[Product])
    assert page2.pagination.total == 6  # 4 original + 2 Polish products
    assert len(page2.items) == 2

    # Delete one product and verify it disappears
    del_resp = await rest.delete(f"/products/{p2.id}")
    del_resp.assert_status_code(204)
    after_delete = await rest.get("/products")
    after_delete.assert_status_code(200)
    remaining = after_delete.entity(Paginated[Product])
    remaining_names = [p.name for p in remaining.items]
    assert "Sourdough Bread" not in remaining_names
