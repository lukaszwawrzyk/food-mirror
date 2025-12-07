from __future__ import annotations

from foodapp.features.storage_locations.domain import StorageLocation, StorageLocationId
from foodapp.features.storage_locations.exceptions import StorageLocationNotFoundError
from foodapp.features.storage_locations.repository import StorageLocationRepository


class StorageLocationService:
    def __init__(self, repository: StorageLocationRepository) -> None:
        self._repository = repository

    async def create(self, name: str) -> StorageLocation:
        return await self._repository.create(name)

    async def get_by_id(self, location_id: StorageLocationId) -> StorageLocation:
        location = await self._repository.get_by_id(location_id)
        if location is None:
            raise StorageLocationNotFoundError()
        return location

    async def get_all(self) -> list[StorageLocation]:
        return await self._repository.get_all()

    async def update(self, location_id: StorageLocationId, name: str) -> StorageLocation:
        location = await self._repository.update(location_id=location_id, name=name)
        if location is None:
            raise StorageLocationNotFoundError()
        return location

    async def delete(self, location_id: StorageLocationId) -> None:
        deleted = await self._repository.delete(location_id)
        if not deleted:
            raise StorageLocationNotFoundError()


__all__ = ["StorageLocationService"]
