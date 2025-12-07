from __future__ import annotations

import uuid

from sqlalchemy import Column, Index, String
from sqlmodel import Field, SQLModel


class UnitTypeRow(SQLModel, table=True):
    """
    Global unit type entity (read-only in MVP).
    """

    __tablename__ = "unit_types"

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    name: str = Field(sa_column=Column(String(128), nullable=False))
    short_name: str = Field(sa_column=Column(String(32), nullable=False))

    __table_args__ = (
        Index("ix_unit_types_name", "name"),
        Index("ix_unit_types_short_name", "short_name"),
    )


__all__ = ["UnitTypeRow"]
