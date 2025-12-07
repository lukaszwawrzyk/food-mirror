from __future__ import annotations

from typing import Optional
from uuid import UUID, uuid4

from foodapp.features.product_categories.domain import ProductCategoryId
from foodapp.features.shops.domain import Shop, ShopId
from sqlalchemy import Boolean, Column, String, select
from sqlalchemy.dialects import postgresql
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import Field, SQLModel


class ShopRow(SQLModel, table=True):
    """Database representation of Shop."""

    __tablename__ = "shops"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(100), nullable=False, unique=True))
    is_default: bool = Field(
        default=False,
        sa_column=Column(Boolean, nullable=False, default=False, server_default="false"),
    )
    category_ordering: Optional[list] = Field(
        default=None,
        sa_column=Column(postgresql.JSONB, nullable=True),
    )


class ShopRepository:
    """Repository for Shop aggregate."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # --- Mapping ---

    def _to_domain(self, row: ShopRow) -> Shop:
        ordering = row.category_ordering or []
        return Shop(
            id=ShopId(row.id),
            name=row.name,
            is_default=row.is_default,
            category_ordering=[ProductCategoryId(UUID(cid)) for cid in ordering],
        )

    def _to_row(self, shop: Shop) -> ShopRow:
        return ShopRow(
            id=shop.id.uuid,
            name=shop.name,
            is_default=shop.is_default,
            category_ordering=[str(cid.uuid) for cid in shop.category_ordering],
        )

    # --- CRUD ---

    async def get_by_id(self, shop_id: ShopId) -> Optional[Shop]:
        stmt = select(ShopRow).where(ShopRow.id == shop_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._to_domain(row) if row else None

    async def get_by_name(self, name: str) -> Optional[Shop]:
        stmt = select(ShopRow).where(ShopRow.name == name)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._to_domain(row) if row else None

    async def get_default(self) -> Optional[Shop]:
        stmt = select(ShopRow).where(ShopRow.is_default == True)  # noqa: E712
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._to_domain(row) if row else None

    async def get_all(self) -> list[Shop]:
        stmt = select(ShopRow).order_by(ShopRow.name)
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def create(self, shop: Shop) -> Shop:
        row = self._to_row(shop)
        self._session.add(row)
        await self._session.flush()
        return self._to_domain(row)

    async def update(self, shop: Shop) -> Shop:
        stmt = select(ShopRow).where(ShopRow.id == shop.id.uuid)
        row = (await self._session.execute(stmt)).scalar_one()
        row.name = shop.name
        row.is_default = shop.is_default
        row.category_ordering = [str(cid.uuid) for cid in shop.category_ordering]
        await self._session.flush()
        return self._to_domain(row)

    async def delete(self, shop_id: ShopId) -> None:
        stmt = select(ShopRow).where(ShopRow.id == shop_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row:
            await self._session.delete(row)
            await self._session.flush()

    async def clear_default(self) -> None:
        """Clears is_default flag from all shops."""
        stmt = select(ShopRow).where(ShopRow.is_default == True)  # noqa: E712
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row:
            row.is_default = False
            await self._session.flush()


__all__ = [
    "ShopRepository",
    "ShopRow",
]
