from __future__ import annotations

from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.product_categories.repository import ProductCategoryRepository
from foodapp.features.shops.commands import (
    CreateShopCommand,
    UpdateShopCommand,
)
from foodapp.features.shops.domain import Shop, ShopId
from foodapp.features.shops.exceptions import (
    DuplicateShopNameError,
    ShopNotFoundError,
)
from foodapp.features.shops.repository import ShopRepository


class ShopService:
    """Service for Shop operations."""

    def __init__(
        self,
        shop_repo: ShopRepository,
        category_repo: ProductCategoryRepository,
    ) -> None:
        self._shop_repo = shop_repo
        self._category_repo = category_repo

    async def get_all(self) -> list[Shop]:
        """Get all shops."""
        return await self._shop_repo.get_all()

    async def get_by_id(self, shop_id: ShopId) -> Shop:
        """Get shop by ID."""
        shop = await self._shop_repo.get_by_id(shop_id)
        if not shop:
            raise ShopNotFoundError(str(shop_id))
        return shop

    async def create(self, command: CreateShopCommand) -> Shop:
        """Create a new shop."""
        await self._validate_unique_name(command.name)

        if command.is_default:
            await self._shop_repo.clear_default()

        valid_ordering = await self._filter_valid_categories(command.category_ordering)

        shop = Shop(
            id=ShopId(),
            name=command.name,
            is_default=command.is_default,
            category_ordering=valid_ordering,
        )
        return await self._shop_repo.create(shop)

    async def update(self, command: UpdateShopCommand) -> Shop:
        """Update shop - full replace."""
        shop = await self._shop_repo.get_by_id(command.shop_id)
        if not shop:
            raise ShopNotFoundError(str(command.shop_id))

        if shop.name != command.name:
            await self._validate_unique_name(command.name)

        # Handle default flag change
        if command.is_default and not shop.is_default:
            await self._shop_repo.clear_default()

        valid_ordering = await self._filter_valid_categories(command.category_ordering)

        shop.name = command.name
        shop.is_default = command.is_default
        shop.category_ordering = valid_ordering

        return await self._shop_repo.update(shop)

    async def delete(self, shop_id: ShopId) -> None:
        """Delete a shop."""
        shop = await self._shop_repo.get_by_id(shop_id)
        if not shop:
            raise ShopNotFoundError(str(shop_id))

        await self._shop_repo.delete(shop_id)

    # --- Private helpers ---

    async def _validate_unique_name(self, name: str) -> None:
        existing = await self._shop_repo.get_by_name(name)
        if existing:
            raise DuplicateShopNameError(name)

    async def _filter_valid_categories(self, category_ids: list[ProductCategoryId]) -> list[ProductCategoryId]:
        """Filter to existing categories + deduplicate preserving order."""
        if not category_ids:
            return []

        existing = await self._category_repo.get_by_ids(category_ids)
        existing_set = {cat.id for cat in existing}

        # Deduplicate preserving order, keep only existing
        seen: set[ProductCategoryId] = set()
        result: list[ProductCategoryId] = []
        for cid in category_ids:
            if cid in existing_set and cid not in seen:
                seen.add(cid)
                result.append(cid)
        return result


__all__ = [
    "ShopService",
]
