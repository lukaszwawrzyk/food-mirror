from __future__ import annotations

from datetime import date as date_type
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import Column, Date, ForeignKey, Index, Numeric, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel

NUMERIC_PORTION = Numeric(5, 2)


class EatingPlanEntryRow(SQLModel, table=True):
    __tablename__ = "eating_plan_entries"

    id: UUID = Field(default_factory=uuid4, sa_column=Column(UUIDType(as_uuid=True), primary_key=True))
    date: date_type = Field(sa_column=Column(Date, nullable=False))
    slot_id: UUID = Field(
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("meal_slots.id", ondelete="RESTRICT"), nullable=False)
    )
    user_id: UUID = Field(
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    )
    recipe_id: UUID = Field(
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("recipes.id", ondelete="RESTRICT"), nullable=False)
    )
    portion: Decimal = Field(sa_column=Column(NUMERIC_PORTION, nullable=False))

    __table_args__ = (
        UniqueConstraint("user_id", "date", "slot_id", name="uq_epe_user_date_slot"),
        Index("ix_epe_date_slot", "date", "slot_id"),
        Index("ix_epe_recipe", "recipe_id"),
        Index("ix_epe_user_date", "user_id", "date"),
    )


__all__ = ["EatingPlanEntryRow", "NUMERIC_PORTION"]
