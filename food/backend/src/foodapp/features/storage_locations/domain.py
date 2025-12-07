from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID


class StorageLocationId(TypedUUID):
    pass


class StorageLocation(BaseModel):
    id: StorageLocationId
    name: str


__all__ = [
    "StorageLocation",
    "StorageLocationId",
]
