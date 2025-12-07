from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Boolean, CheckConstraint, Column, ForeignKey, Index, Integer, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel

NUMERIC_AMOUNT = Numeric(14, 2)


class RecipeTemplateRow(SQLModel, table=True):
    __tablename__ = "recipe_templates"

    id: UUID = Field(default_factory=uuid4, sa_column=Column(UUIDType(as_uuid=True), primary_key=True))
    name: str = Field(sa_column=Column(Text, nullable=False))
    normalized_name: str = Field(sa_column=Column(Text, nullable=False, unique=True))
    notes: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    thumbnail_base64: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    thumbnail_mime_type: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    full_base64: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    full_mime_type: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    eat_fresh_only: bool = Field(default=False, sa_column=Column(Boolean, nullable=False, default=False))
    overnight_cook: bool = Field(default=False, sa_column=Column(Boolean, nullable=False, default=False))

    __table_args__ = (Index("ix_recipe_templates_norm_name_id", "normalized_name", "id"),)


class RecipeTemplateAllowedSlotRow(SQLModel, table=True):
    __tablename__ = "recipe_template_allowed_slots"

    recipe_template_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("recipe_templates.id", ondelete="RESTRICT"),
            primary_key=True,
            nullable=False,
        ),
    )
    slot_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("meal_slots.id", ondelete="RESTRICT"),
            primary_key=True,
            nullable=False,
        ),
    )


class RecipeTemplateIngredientRow(SQLModel, table=True):
    __tablename__ = "recipe_template_ingredients"

    recipe_template_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("recipe_templates.id", ondelete="RESTRICT"),
            primary_key=True,
            nullable=False,
        ),
    )
    position: int = Field(ge=1, sa_column=Column(Integer, primary_key=True))
    product_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("products.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    quantity: Decimal = Field(sa_column=Column(NUMERIC_AMOUNT, nullable=False))
    unit_type_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("unit_types.id", ondelete="RESTRICT"),
            nullable=True,
        ),
    )
    grams_per_unit: Decimal = Field(sa_column=Column(NUMERIC_AMOUNT, nullable=False))

    __table_args__ = (
        CheckConstraint("quantity >= 0", name="ck_recipe_template_ingredients_quantity_nonnegative"),
        CheckConstraint("grams_per_unit > 0", name="ck_recipe_template_ingredients_gpu_positive"),
        Index("ix_rti_recipe_template_position", "recipe_template_id", "position"),
        Index("ix_rti_product_recipe_template", "product_id", "recipe_template_id"),
    )


__all__ = [
    "NUMERIC_AMOUNT",
    "RecipeTemplateAllowedSlotRow",
    "RecipeTemplateIngredientRow",
    "RecipeTemplateRow",
]
