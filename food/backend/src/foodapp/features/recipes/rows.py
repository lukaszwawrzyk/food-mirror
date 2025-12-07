from __future__ import annotations

from decimal import Decimal
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import Boolean, CheckConstraint, Column, ForeignKey, Index, Integer, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel

NUMERIC_AMOUNT = Numeric(14, 2)


class RecipeRow(SQLModel, table=True):
    __tablename__ = "recipes"

    id: UUID = Field(default_factory=uuid4, sa_column=Column(UUIDType(as_uuid=True), primary_key=True))
    source_recipe_template_id: Optional[UUID] = Field(
        default=None,
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("recipe_templates.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )
    name: str = Field(sa_column=Column(Text, nullable=False))
    notes: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    eat_fresh_only: bool = Field(default=False, sa_column=Column(Boolean, nullable=False, default=False))
    overnight_cook: bool = Field(default=False, sa_column=Column(Boolean, nullable=False, default=False))

    __table_args__ = (Index("ix_recipes_source_recipe_template_id", "source_recipe_template_id"),)


class RecipeIngredientRow(SQLModel, table=True):
    __tablename__ = "recipe_ingredients"

    recipe_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("recipes.id", ondelete="CASCADE"),
            nullable=False,
            primary_key=True,
        ),
    )
    position: int = Field(ge=1, sa_column=Column(Integer, nullable=False, primary_key=True))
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
        CheckConstraint("quantity >= 0", name="ck_recipe_ingredients_quantity_nonnegative"),
        CheckConstraint("grams_per_unit > 0", name="ck_recipe_ingredients_gpu_positive"),
        Index("ix_recipe_ingredients_recipe_id", "recipe_id"),
        Index("ix_recipe_ingredients_product_id", "product_id"),
    )


__all__ = ["NUMERIC_AMOUNT", "RecipeIngredientRow", "RecipeRow"]
