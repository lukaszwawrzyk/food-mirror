from __future__ import annotations

from collections import defaultdict
from typing import Optional

from foodapp.features.product_categories.domain import ProductCategory, ProductCategoryId
from foodapp.features.product_categories.repository import ProductCategoryRepository
from foodapp.features.products.repositories.products_repository import ProductsRepository
from foodapp.features.shopping.domain import ProductShoppingListItem, ShoppingList
from foodapp.features.shopping.repository import ShoppingListModificationsRepository
from foodapp.features.shopping.service_calculator import ShoppingListCalculator
from foodapp.features.shopping.sources_repository import ShoppingItemSourcesRepository
from foodapp.features.shopping.view_mapper import ShoppingItemViewMapper
from foodapp.features.shopping.views import ShoppingListCategoryView, ShoppingListItemView, ShoppingListView
from foodapp.features.shops.domain import Shop, ShopId
from foodapp.features.shops.repository import ShopRepository


class ShoppingListViewRepository:
    """
    Responsible for assembling the frontend-optimized ShoppingListView.

    This repository orchestrates data fetching from multiple sources and
    transforms domain models into view models optimized for frontend display.
    """

    def __init__(
        self,
        modifications_repo: ShoppingListModificationsRepository,
        calculator: ShoppingListCalculator,
        shop_repo: ShopRepository,
        products_repo: ProductsRepository,
        categories_repo: ProductCategoryRepository,
        sources_repo: ShoppingItemSourcesRepository,
    ) -> None:
        self._modifications_repo = modifications_repo
        self._calculator = calculator
        self._shop_repo = shop_repo
        self._products_repo = products_repo
        self._categories_repo = categories_repo
        self._sources_repo = sources_repo
        self._mapper = ShoppingItemViewMapper()

    async def get_shopping_list(self, shop_id: Optional[ShopId] = None) -> Optional[ShoppingListView]:
        """
        Assemble shopping list view from multiple data sources.

        Steps:
        1. Fetch shopping list modifications and calculate items
        2. Fetch related data (products, categories, sources)
        3. Transform items to view models using mapper
        4. Group and sort by category
        """
        # 1. Fetch shopping list data
        modifications = await self._modifications_repo.get_latest()
        if modifications is None:
            return None

        date_range = modifications.date_range
        eating_plan_ingredients = await self._calculator.calculate(date_range)
        shopping_list = ShoppingList(
            eating_plan_ingredients=eating_plan_ingredients,
            modifications=modifications,
        )
        items = shopping_list.get_all_items()

        # 2. Fetch related data
        product_ids = list({item.id.product_id for item in items if isinstance(item.id, ProductShoppingListItem)})

        products_list = await self._products_repo.get_products(product_ids)
        products = {product.id: product for product in products_list}

        category_ids = {product.category_id for product in products.values() if product.category_id is not None}
        categories_list = await self._categories_repo.get_by_ids(list(category_ids))
        category_data = {cat.id: cat for cat in categories_list}

        sources_map = await self._sources_repo.get_sources_for_date_range(date_range)

        # 3. Transform items to views (pure transformation, no business logic)
        modifications_map = {item.id: item for item in modifications.items}
        items_by_category: dict[Optional[ProductCategoryId], list[ShoppingListItemView]] = defaultdict(list)

        for item in items:
            modification = modifications_map.get(item.id)
            item_view, category_id = self._mapper.to_view(
                item, products, sources_map, modification, eating_plan_ingredients
            )
            items_by_category[category_id].append(item_view)

        # 4. Group and sort by category
        shop = await self._resolve_shop(shop_id)
        categories = self._group_items_by_category(items_by_category, category_data, shop)

        return ShoppingListView(date_range=date_range, categories=categories)

    async def _resolve_shop(self, shop_id: Optional[ShopId]) -> Optional[Shop]:
        """Resolve shop by ID or return default shop."""
        if shop_id:
            shop = await self._shop_repo.get_by_id(shop_id)
            if shop:
                return shop
        return await self._shop_repo.get_default()

    def _group_items_by_category(
        self,
        items_by_category: dict[Optional[ProductCategoryId], list[ShoppingListItemView]],
        category_data: dict[ProductCategoryId, ProductCategory],
        shop: Optional[Shop] = None,
    ) -> list[ShoppingListCategoryView]:
        """
        Group items by category with shop-aware ordering.

        Sort order:
        1. Categories in shop.category_ordering (by position)
        2. Other categories (alphabetically by name)
        3. Uncategorized items (None) at the end
        """

        def sort_key(cat_id: Optional[ProductCategoryId]) -> tuple[int, int, str]:
            if cat_id is None:
                return (2, 0, "")  # Uncategorized at end

            if shop:
                position = shop.get_category_position(cat_id)
                if position is not None:
                    return (0, position, "")  # Ordered by shop position

            # Alphabetically for unordered
            name = category_data.get(cat_id, ProductCategory(id=cat_id, name="")).name
            return (1, 0, name.lower())

        sorted_category_ids = sorted(items_by_category.keys(), key=sort_key)

        categories: list[ShoppingListCategoryView] = []
        for category_id in sorted_category_ids:
            category = category_data.get(category_id) if category_id else None
            categories.append(ShoppingListCategoryView(category=category, items=items_by_category[category_id]))

        return categories


__all__ = ["ShoppingListViewRepository"]
