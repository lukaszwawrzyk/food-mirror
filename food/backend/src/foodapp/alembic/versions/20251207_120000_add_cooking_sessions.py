"""add cooking sessions

Revision ID: add_cooking_sessions
Revises: remove_template_image_dimensions
Create Date: 2025-12-07 12:00:00.000000+00:00

"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "add_cooking_sessions"
down_revision: Union[str, None] = "remove_template_image_dimensions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "cooking_sessions",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("recipe_id", sa.UUID(), nullable=False),
        sa.Column("recipe_template_id", sa.UUID(), nullable=True),
        sa.Column("cook_date", sa.Date(), nullable=False),
        sa.Column("meal_slot_id", sa.UUID(), nullable=False),
        sa.Column("portions", sa.Numeric(precision=3, scale=1), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("duration_override_sec", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(["meal_slot_id"], ["meal_slots.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["recipe_id"], ["recipes.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["recipe_template_id"], ["recipe_templates.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "uq_cooking_sessions_active",
        "cooking_sessions",
        ["cook_date", "meal_slot_id", "recipe_id"],
        unique=True,
        postgresql_where=sa.text("ended_at IS NULL"),
    )
    op.create_index(
        "ix_cooking_sessions_recipe_template", "cooking_sessions", ["recipe_template_id"], unique=False
    )
    op.create_index("ix_cooking_sessions_date_slot", "cooking_sessions", ["cook_date", "meal_slot_id"], unique=False)
    op.create_index("ix_cooking_sessions_recipe", "cooking_sessions", ["recipe_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_cooking_sessions_recipe", table_name="cooking_sessions")
    op.drop_index("ix_cooking_sessions_date_slot", table_name="cooking_sessions")
    op.drop_index("ix_cooking_sessions_recipe_template", table_name="cooking_sessions")
    op.drop_index("uq_cooking_sessions_active", table_name="cooking_sessions")
    op.drop_table("cooking_sessions")

