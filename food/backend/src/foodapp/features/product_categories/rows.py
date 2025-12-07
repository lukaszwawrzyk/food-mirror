from __future__ import annotations

from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Column, ForeignKey, String
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, SQLModel


class ProductCategoryRow(SQLModel, table=True):
    __tablename__ = "product_categories"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(140), nullable=False))
    normalized_name: str = Field(sa_column=Column(String(140), nullable=False, unique=True))
    default_storage_location_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            postgresql.UUID(as_uuid=True),
            ForeignKey("storage_locations.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )


__all__ = ["ProductCategoryRow"]
