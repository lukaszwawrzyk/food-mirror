"""add storage locations

Revision ID: add_storage_locations
Revises: 45b836f0f96f
Create Date: 2025-12-06 01:40:00.000000+00:00

"""

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "add_storage_locations"
down_revision: Union[str, None] = "45b836f0f96f"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create storage_locations table
    op.create_table(
        "storage_locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(140), nullable=False),
        sa.Column("normalized_name", sa.String(140), nullable=False, unique=True),
    )

    # Add FK to product_categories
    op.add_column(
        "product_categories",
        sa.Column(
            "default_storage_location_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("storage_locations.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )

    # Add FK to products
    op.add_column(
        "products",
        sa.Column(
            "storage_location_id_override",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("storage_locations.id", ondelete="SET NULL"),
            nullable=True,
        ),
    )


def downgrade() -> None:
    op.drop_column("products", "storage_location_id_override")
    op.drop_column("product_categories", "default_storage_location_id")
    op.drop_table("storage_locations")
