from __future__ import annotations

from datetime import date as date_type
from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import Column, Date, DateTime, ForeignKey, Index, Integer, Numeric, text
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel

NUMERIC_COOKING_PORTION = Numeric(3, 1)


class CookingSessionRow(SQLModel, table=True):
    __tablename__ = "cooking_sessions"  # type: ignore[assignment]

    id: UUID = Field(default_factory=uuid4, sa_column=Column(UUIDType(as_uuid=True), primary_key=True))
    recipe_id: UUID = Field(
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("recipes.id", ondelete="RESTRICT"), nullable=False)
    )
    recipe_template_id: UUID | None = Field(
        default=None,
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("recipe_templates.id", ondelete="SET NULL"), nullable=True),
    )
    cook_date: date_type = Field(sa_column=Column(Date, nullable=False))
    meal_slot_id: UUID = Field(
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("meal_slots.id", ondelete="RESTRICT"), nullable=False)
    )
    portions: Decimal | None = Field(sa_column=Column(NUMERIC_COOKING_PORTION, nullable=True))
    started_at: datetime | None = Field(sa_column=Column(DateTime(timezone=True), nullable=True))
    ended_at: datetime | None = Field(sa_column=Column(DateTime(timezone=True), nullable=True))
    duration_override_sec: int | None = Field(sa_column=Column(Integer, nullable=True))

    __table_args__ = (
        Index("ix_cooking_sessions_recipe_template", "recipe_template_id"),
        Index("ix_cooking_sessions_date_slot", "cook_date", "meal_slot_id"),
        Index("ix_cooking_sessions_recipe", "recipe_id"),
        Index(
            "uq_cooking_sessions_active",
            "cook_date",
            "meal_slot_id",
            "recipe_id",
            unique=True,
            postgresql_where=text("ended_at IS NULL"),
        ),
    )


__all__ = ["CookingSessionRow", "NUMERIC_COOKING_PORTION"]
