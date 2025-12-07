from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends
from foodapp.core.db import get_session
from foodapp.features.storage_locations.repository import StorageLocationRepository
from foodapp.features.storage_locations.service import StorageLocationService
from sqlalchemy.ext.asyncio import AsyncSession


class StorageLocationsApi:
    def __init__(self, session: AsyncSession) -> None:
        self.repository = StorageLocationRepository(session)
        self.service = StorageLocationService(self.repository)


async def get_storage_location_repository(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> AsyncIterator[StorageLocationRepository]:
    yield StorageLocationRepository(session)


async def get_storage_location_service(
    repository: Annotated[StorageLocationRepository, Depends(get_storage_location_repository)],
) -> AsyncIterator[StorageLocationService]:
    yield StorageLocationService(repository)


__all__ = [
    "StorageLocationsApi",
    "get_storage_location_repository",
    "get_storage_location_service",
]
