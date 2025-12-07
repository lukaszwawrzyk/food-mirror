"""add recipe template images

Revision ID: f1a2b3c4d5e6
Revises: a8a6c6ef8ccd
Create Date: 2025-12-01 23:34:43.000000+00:00

"""
from __future__ import annotations

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "f1a2b3c4d5e6"
down_revision: str | None = "a8a6c6ef8ccd"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("recipe_templates", sa.Column("thumbnail_base64", sa.Text(), nullable=True))
    op.add_column("recipe_templates", sa.Column("thumbnail_mime_type", sa.Text(), nullable=True))
    op.add_column("recipe_templates", sa.Column("full_base64", sa.Text(), nullable=True))
    op.add_column("recipe_templates", sa.Column("full_mime_type", sa.Text(), nullable=True))
    op.add_column("recipe_templates", sa.Column("image_width", sa.Integer(), nullable=True))
    op.add_column("recipe_templates", sa.Column("image_height", sa.Integer(), nullable=True))


def downgrade() -> None:
    op.drop_column("recipe_templates", "image_height")
    op.drop_column("recipe_templates", "image_width")
    op.drop_column("recipe_templates", "full_mime_type")
    op.drop_column("recipe_templates", "full_base64")
    op.drop_column("recipe_templates", "thumbnail_mime_type")
    op.drop_column("recipe_templates", "thumbnail_base64")

