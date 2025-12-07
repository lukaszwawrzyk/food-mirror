"""Shop view service for assembling ShopView with categories."""

from __future__ import annotations

from foodapp.features.product_categories.domain import ProductCategory
from foodapp.features.product_categories.wiring import ProductCategoriesApi
from foodapp.features.shops.domain import Shop
from foodapp.features.shops.views import ShopView


class ShopViewService:
    """Service for building ShopView with enriched category data."""

    def __init__(self, product_categories_api: ProductCategoriesApi) -> None:
        self._product_categories_api = product_categories_api

    async def build_shop_view(self, shop: Shop) -> ShopView:
        """Build ShopView with category names for display."""
        categories = await self._get_categories_map(shop.category_ordering)
        return ShopView.from_domain(shop, categories)

    async def _get_categories_map(self, category_ids: list) -> dict[str, ProductCategory]:
        """Helper to get categories map for view building."""
        if not category_ids:
            return {}
        categories = await self._product_categories_api.repository.get_by_ids(category_ids)
        return {str(cat.id.uuid): cat for cat in categories}


__all__ = ["ShopViewService"]
