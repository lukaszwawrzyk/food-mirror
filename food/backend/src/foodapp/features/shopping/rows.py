from datetime import date
from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import (
    DECIMAL,
    TEXT,
    CheckConstraint,
    Column,
    Date,
    ForeignKey,
    Index,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel


class ShoppingListRow(SQLModel, table=True):
    """
    Represents the existence of a shopping list for a specific date range.
    Acts as the parent entity for all modifications.
    """

    __tablename__ = "shopping_lists"

    id: UUID = Field(default_factory=uuid4, primary_key=True)

    # --- DateRange Value Object Mapping ---
    start_date: date = Field(sa_column=Column(Date, nullable=False))
    end_date: date = Field(sa_column=Column(Date, nullable=False))

    __table_args__ = (
        UniqueConstraint("start_date", "end_date", name="uq_shopping_list_date_range"),
        Index("ix_shopping_lists_end_date", "end_date"),
    )


class ShoppingListItemChangeRow(SQLModel, table=True):
    __tablename__ = "shopping_list_item_changes"

    id: UUID = Field(default_factory=uuid4, primary_key=True)

    shopping_list_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True), ForeignKey("shopping_lists.id", ondelete="RESTRICT"), nullable=False, index=True
        )
    )

    product_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("products.id", ondelete="SET NULL"), nullable=True),
    )
    raw_text: Optional[str] = Field(sa_column=Column(TEXT, nullable=True))

    user_quantity: Optional[Decimal] = Field(
        default=None, sa_column=Column(DECIMAL(precision=14, scale=2), nullable=True)
    )
    unit_type_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(UUIDType(as_uuid=True), ForeignKey("unit_types.id", ondelete="RESTRICT"), nullable=True),
    )
    grams_per_unit: Optional[Decimal] = Field(
        default=None, sa_column=Column(DECIMAL(precision=14, scale=2), nullable=True)
    )

    is_bought: bool = Field(default=False, nullable=False)
    is_removed: bool = Field(default=False, nullable=False)

    __table_args__ = (
        UniqueConstraint(
            "shopping_list_id",
            "product_id",
            name="uq_shopping_list_item_product",
        ),
        UniqueConstraint(
            "shopping_list_id",
            "raw_text",
            name="uq_shopping_list_item_raw_text",
        ),
        CheckConstraint(
            "(product_id IS NULL) != (raw_text IS NULL)",
            name="ck_shopping_list_item_changes_identifier_type",
        ),
    )


__all__ = [
    "ShoppingListItemChangeRow",
    "ShoppingListRow",
]
