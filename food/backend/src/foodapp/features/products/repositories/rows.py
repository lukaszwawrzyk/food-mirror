from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Boolean, Column, ForeignKey, Integer, Numeric, String
from sqlalchemy.dialects import postgresql
from sqlmodel import Field, SQLModel


class ProductRow(SQLModel, table=True):
    __tablename__ = "products"

    id: UUID = Field(default_factory=uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(140), nullable=False))
    normalized_name: str = Field(sa_column=Column(String(140), nullable=False, unique=True))
    category_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            postgresql.UUID(as_uuid=True), ForeignKey("product_categories.id", ondelete="SET NULL"), nullable=True
        ),
    )
    kcal: int = Field(sa_column=Column(Integer, nullable=False))
    protein: Decimal = Field(sa_column=Column(Numeric(5, 1), nullable=False))
    fat: Decimal = Field(sa_column=Column(Numeric(5, 1), nullable=False))
    carbs: Decimal = Field(sa_column=Column(Numeric(5, 1), nullable=False))
    is_archived: bool = Field(
        default=False,
        sa_column=Column(Boolean, nullable=False, default=False, server_default="false"),
    )
    units: Optional[dict] = Field(
        default=None,
        sa_column=Column(postgresql.JSONB, nullable=True),
    )
    storage_location_id_override: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            postgresql.UUID(as_uuid=True),
            ForeignKey("storage_locations.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )


__all__ = ["ProductRow"]
