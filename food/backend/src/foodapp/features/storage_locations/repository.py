from __future__ import annotations

from typing import Optional
from uuid import uuid4

from foodapp.features.storage_locations.domain import StorageLocation, StorageLocationId
from foodapp.features.storage_locations.exceptions import DuplicateStorageLocationNameError
from foodapp.features.storage_locations.rows import StorageLocationRow
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class StorageLocationRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(self, name: str) -> StorageLocation:
        normalized_name = self._normalize_name(name)
        row = StorageLocationRow(id=uuid4(), name=name, normalized_name=normalized_name)
        self._session.add(row)
        try:
            await self._session.flush()
        except IntegrityError as error:
            self._raise_if_duplicate(error)
        await self._session.refresh(row)
        return self._to_domain(row)

    async def get_by_id(self, location_id: StorageLocationId) -> Optional[StorageLocation]:
        stmt = select(StorageLocationRow).where(StorageLocationRow.id == location_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def get_by_ids(self, location_ids: list[StorageLocationId]) -> list[StorageLocation]:
        if not location_ids:
            return []
        uuids = [lid.uuid for lid in location_ids]
        stmt = select(StorageLocationRow).where(StorageLocationRow.id.in_(uuids))
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def get_all(self) -> list[StorageLocation]:
        stmt = select(StorageLocationRow).order_by(StorageLocationRow.name)
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def update(self, *, location_id: StorageLocationId, name: str) -> Optional[StorageLocation]:
        normalized_name = self._normalize_name(name)
        stmt = select(StorageLocationRow).where(StorageLocationRow.id == location_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        row.name = name
        row.normalized_name = normalized_name
        try:
            await self._session.flush()
        except IntegrityError as error:
            self._raise_if_duplicate(error)
        await self._session.refresh(row)
        return self._to_domain(row)

    async def delete(self, location_id: StorageLocationId) -> bool:
        stmt = select(StorageLocationRow).where(StorageLocationRow.id == location_id.uuid)  # type: ignore[arg-type]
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
            raise DuplicateStorageLocationNameError() from error
        raise error

    @staticmethod
    def _to_domain(row: StorageLocationRow) -> StorageLocation:
        return StorageLocation(
            id=StorageLocationId(row.id),
            name=row.name,
        )


__all__ = ["StorageLocationRepository"]
