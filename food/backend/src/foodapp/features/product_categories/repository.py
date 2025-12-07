from __future__ import annotations

from typing import Optional
from uuid import uuid4

from foodapp.features.product_categories.domain import ProductCategory, ProductCategoryId
from foodapp.features.product_categories.exceptions import DuplicateProductCategoryNameError
from foodapp.features.product_categories.rows import ProductCategoryRow
from foodapp.features.storage_locations.domain import StorageLocationId
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class ProductCategoryRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_category(
        self,
        name: str,
        default_storage_location_id: Optional[StorageLocationId] = None,
    ) -> ProductCategory:
        normalized_name = self._normalize_name(name)
        row = ProductCategoryRow(
            id=uuid4(),
            name=name,
            normalized_name=normalized_name,
            default_storage_location_id=(default_storage_location_id.uuid if default_storage_location_id else None),
        )
        self._session.add(row)
        try:
            await self._session.flush()
        except IntegrityError as error:
            self._raise_if_duplicate(error)
        await self._session.refresh(row)
        return self._to_domain(row)

    async def get_category(self, category_id: ProductCategoryId) -> Optional[ProductCategory]:
        stmt = select(ProductCategoryRow).where(ProductCategoryRow.id == category_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def get_by_ids(self, category_ids: list[ProductCategoryId]) -> list[ProductCategory]:
        if not category_ids:
            return []
        uuids = [cid.uuid for cid in category_ids]
        stmt = select(ProductCategoryRow).where(ProductCategoryRow.id.in_(uuids))
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def update_category(
        self,
        *,
        category_id: ProductCategoryId,
        name: str,
        default_storage_location_id: Optional[StorageLocationId] = None,
    ) -> Optional[ProductCategory]:
        stmt = select(ProductCategoryRow).where(ProductCategoryRow.id == category_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None

        # Always update both fields
        normalized_name = self._normalize_name(name)
        row.name = name
        row.normalized_name = normalized_name
        row.default_storage_location_id = default_storage_location_id.uuid if default_storage_location_id else None

        try:
            await self._session.flush()
        except IntegrityError as error:
            self._raise_if_duplicate(error)
        await self._session.refresh(row)
        return self._to_domain(row)

    async def delete_category(self, category_id: ProductCategoryId) -> bool:
        stmt = select(ProductCategoryRow).where(ProductCategoryRow.id == category_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return False
        await self._session.delete(row)
        await self._session.flush()
        return True

    @staticmethod
    def _normalize_name(name: str) -> str:
        return " ".join(name.lower().strip().split())

    @staticmethod
    def _raise_if_duplicate(error: IntegrityError) -> None:
        if getattr(error.orig, "pgcode", None) == "23505":
            raise DuplicateProductCategoryNameError() from error
        raise error

    @staticmethod
    def _to_domain(row: ProductCategoryRow) -> ProductCategory:
        return ProductCategory(
            id=ProductCategoryId(row.id),
            name=row.name,
            default_storage_location_id=(
                StorageLocationId(row.default_storage_location_id) if row.default_storage_location_id else None
            ),
        )


__all__ = ["ProductCategoryRepository"]
