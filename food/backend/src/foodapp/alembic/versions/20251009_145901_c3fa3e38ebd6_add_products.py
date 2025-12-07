"""create products and categories tables"""

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "c3fa3e38ebd6"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS unaccent")
    op.execute("CREATE EXTENSION IF NOT EXISTS pg_trgm")

    op.create_table(
        "product_categories",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("normalized_name", sa.String(length=140), nullable=False, unique=True),
    )

    op.create_table(
        "products",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False, primary_key=True),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("normalized_name", sa.String(length=140), nullable=False, unique=True),
        sa.Column("category_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("product_categories.id", ondelete="SET NULL"), nullable=True),
        sa.Column("kcal", sa.Integer(), nullable=False),
        sa.Column("protein", sa.Numeric(5, 1), nullable=False),
        sa.Column("fat", sa.Numeric(5, 1), nullable=False),
        sa.Column("carbs", sa.Numeric(5, 1), nullable=False),
        sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )



def downgrade() -> None:
    op.drop_table("products")
    op.drop_table("product_categories")
