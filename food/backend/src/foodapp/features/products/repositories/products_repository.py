from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import uuid4

from foodapp.features.products.domain import Nutrients, Product, ProductCategoryId, ProductId, ProductUnits
from foodapp.features.products.exceptions import (
    ProductDeleteConflictError,
)
from foodapp.features.products.repositories.rows import ProductRow
from foodapp.features.products.repositories.unit_serialization import (
    units_domain_to_json,
    units_json_to_domain,
)
from foodapp.features.storage_locations.domain import StorageLocationId
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class ProductsRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def category_product_count(self, category_id: ProductCategoryId) -> int:
        stmt = select(func.count()).select_from(ProductRow).where(ProductRow.category_id == category_id.uuid)
        return (await self._session.execute(stmt)).scalar_one()

    async def create_product(
        self,
        name: str,
        category_id: Optional[ProductCategoryId],
        nutrients: Nutrients,
        units: ProductUnits,
        storage_location_id_override: Optional[StorageLocationId] = None,
    ) -> Product:
        normalized_name = self._normalize_name(name)
        row = ProductRow(
            id=uuid4(),
            name=name,
            normalized_name=normalized_name,
            category_id=category_id.uuid if category_id else None,
            kcal=nutrients.kcal,
            protein=nutrients.protein,
            fat=nutrients.fat,
            carbs=nutrients.carbs,
            is_archived=False,
            units=units_domain_to_json(units),
            storage_location_id_override=(storage_location_id_override.uuid if storage_location_id_override else None),
        )
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return self._to_domain(row)

    async def get_product(self, product_id: ProductId) -> Optional[Product]:
        stmt = select(ProductRow).where(ProductRow.id == product_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def get_products(self, product_ids: list[ProductId]) -> list[Product]:
        if not product_ids:
            return []
        stmt = select(ProductRow).where(ProductRow.id.in_([product_id.uuid for product_id in product_ids]))
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def get_product_by_normalized_name(self, normalized_name: str) -> Optional[Product]:
        stmt = select(ProductRow).where(ProductRow.normalized_name == normalized_name)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def update_product(self, product: Product) -> Optional[Product]:
        row = self._to_row(product)
        merged_row = await self._session.merge(row)
        await self._session.flush()
        await self._session.refresh(merged_row)
        return self._to_domain(merged_row)

    async def delete_product(self, product_id: ProductId) -> bool:
        stmt = select(ProductRow).where(ProductRow.id == product_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return False
        try:
            await self._session.delete(row)
            await self._session.flush()
        except IntegrityError as error:
            if getattr(error.orig, "pgcode", None) == "23503":
                raise ProductDeleteConflictError() from error
            raise
        return True

    async def archive_product(self, product_id: ProductId) -> Optional[Product]:
        stmt = select(ProductRow).where(ProductRow.id == product_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        if not row.is_archived:
            row.is_archived = True
            await self._session.flush()
        await self._session.refresh(row)
        return self._to_domain(row)

    async def unarchive_product(self, product_id: ProductId) -> Optional[Product]:
        stmt = select(ProductRow).where(ProductRow.id == product_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        if row.is_archived:
            row.is_archived = False
            await self._session.flush()
        await self._session.refresh(row)
        return self._to_domain(row)

    @staticmethod
    def _normalize_name(name: str) -> str:
        return " ".join(name.lower().strip().split())

    def _to_row(self, product: Product) -> ProductRow:
        return ProductRow(
            id=product.id.uuid,
            name=product.name,
            normalized_name=self._normalize_name(product.name),
            category_id=product.category_id.uuid if product.category_id else None,
            kcal=product.nutrients.kcal,
            protein=product.nutrients.protein,
            fat=product.nutrients.fat,
            carbs=product.nutrients.carbs,
            is_archived=product.is_archived,
            units=units_domain_to_json(product.units),
            storage_location_id_override=(
                product.storage_location_id_override.uuid if product.storage_location_id_override else None
            ),
        )

    @staticmethod
    def _to_domain(row: ProductRow) -> Product:
        return Product(
            id=ProductId(row.id),
            name=row.name,
            category_id=ProductCategoryId(row.category_id) if row.category_id else None,
            nutrients=Nutrients(
                kcal=row.kcal,
                protein=Decimal(row.protein),
                fat=Decimal(row.fat),
                carbs=Decimal(row.carbs),
            ),
            is_archived=row.is_archived,
            units=units_json_to_domain(row.units),
            storage_location_id_override=(
                StorageLocationId(row.storage_location_id_override) if row.storage_location_id_override else None
            ),
        )


__all__ = ["ProductsRepository"]
