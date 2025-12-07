from __future__ import annotations

from uuid import UUID, uuid4

from sqlalchemy import Column, String
from sqlmodel import Field, SQLModel


class StorageLocationRow(SQLModel, table=True):
    __tablename__ = "storage_locations"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(140), nullable=False))
    normalized_name: str = Field(sa_column=Column(String(140), nullable=False, unique=True))


__all__ = ["StorageLocationRow"]
