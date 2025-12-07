from __future__ import annotations

from datetime import time as time_type
from uuid import UUID, uuid4

from sqlalchemy import Column, Index, Text, Time
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel


class MealSlotRow(SQLModel, table=True):
    """SQLModel row representing a meal slot."""

    __tablename__ = "meal_slots"

    id: UUID = Field(default_factory=uuid4, sa_column=Column(UUIDType(as_uuid=True), primary_key=True))
    name: str = Field(sa_column=Column(Text, nullable=False, unique=True))
    time_of_day: time_type = Field(sa_column=Column(Time, nullable=False, unique=True))

    __table_args__ = (Index("ix_meal_slots_time_of_day", "time_of_day"),)


__all__ = ["MealSlotRow"]
