from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from foodapp.core.db import get_session
from foodapp.features.storage_locations.domain import (
    StorageLocation,
    StorageLocationId,
)
from foodapp.features.storage_locations.service import StorageLocationService
from foodapp.features.storage_locations.wiring import StorageLocationsApi, get_storage_location_service
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

router = APIRouter(tags=["storage-locations"])


async def get_storage_locations_api(session: AsyncSession = Depends(get_session)) -> StorageLocationsApi:
    """Dependency provider for StorageLocationsApi."""
    return StorageLocationsApi(session)


class CreateStorageLocationRequest(BaseModel):
    name: str


class UpdateStorageLocationRequest(BaseModel):
    name: str


@router.post("", response_model=StorageLocation, status_code=status.HTTP_201_CREATED)
async def create_storage_location(
    body: CreateStorageLocationRequest,
    service: Annotated[StorageLocationService, Depends(get_storage_location_service)],
) -> StorageLocation:
    return await service.create(body.name)


@router.get("", response_model=list[StorageLocation])
async def list_storage_locations(
    service: Annotated[StorageLocationService, Depends(get_storage_location_service)],
) -> list[StorageLocation]:
    return await service.get_all()


@router.get("/{location_id}", response_model=StorageLocation)
async def get_storage_location(
    location_id: StorageLocationId,
    service: Annotated[StorageLocationService, Depends(get_storage_location_service)],
) -> StorageLocation:
    return await service.get_by_id(location_id)


@router.patch("/{location_id}", response_model=StorageLocation)
async def update_storage_location(
    location_id: StorageLocationId,
    body: UpdateStorageLocationRequest,
    service: Annotated[StorageLocationService, Depends(get_storage_location_service)],
) -> StorageLocation:
    return await service.update(location_id, body.name)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_storage_location(
    location_id: StorageLocationId,
    service: Annotated[StorageLocationService, Depends(get_storage_location_service)],
) -> Response:
    await service.delete(location_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router", "get_storage_locations_api"]
