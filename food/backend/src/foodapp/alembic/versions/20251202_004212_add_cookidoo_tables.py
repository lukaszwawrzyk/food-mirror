"""add_cookidoo_tables

Revision ID: add_cookidoo_tables
Revises: a8a6c6ef8ccd
Create Date: 2025-12-02 00:42:12.000000+00:00

"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "add_cookidoo_tables"
down_revision: str | None = "f1a2b3c4d5e6"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    # Create cookidoo_recipe_mappings table
    # Primary key is recipe_template_id (1:1 relationship)
    op.create_table(
        "cookidoo_recipe_mappings",
        sa.Column("recipe_template_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("cookidoo_name", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(
            ["recipe_template_id"],
            ["recipe_templates.id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("recipe_template_id"),
    )


def downgrade() -> None:
    op.drop_table("cookidoo_recipe_mappings")

