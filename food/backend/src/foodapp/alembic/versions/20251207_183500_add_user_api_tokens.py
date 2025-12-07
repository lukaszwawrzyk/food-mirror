"""add user api tokens

Revision ID: add_user_api_tokens
Revises: add_cooking_sessions
Create Date: 2025-12-07 18:35:00.000000+00:00

"""
from __future__ import annotations

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "add_user_api_tokens"
down_revision: Union[str, None] = "add_cooking_sessions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_api_tokens",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("token_hash", sa.String(length=1024), nullable=False),
        sa.Column("token_prefix", sa.String(length=64), nullable=False),
        sa.Column("issued_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("last_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("uq_user_api_tokens_user_id", "user_api_tokens", ["user_id"], unique=True)


def downgrade() -> None:
    op.drop_index("uq_user_api_tokens_user_id", table_name="user_api_tokens")
    op.drop_table("user_api_tokens")


