"""remove template image dimensions

Revision ID: remove_template_image_dimensions
Revises: add_storage_locations
Create Date: 2025-12-06 13:05:00.000000+00:00

"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "remove_template_image_dimensions"
down_revision: Union[str, None] = "add_storage_locations"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_column("recipe_templates", "image_height")
    op.drop_column("recipe_templates", "image_width")


def downgrade() -> None:
    op.add_column("recipe_templates", sa.Column("image_width", sa.Integer(), nullable=True))
    op.add_column("recipe_templates", sa.Column("image_height", sa.Integer(), nullable=True))

