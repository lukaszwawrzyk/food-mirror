from __future__ import annotations

from uuid import UUID

from sqlalchemy import Column, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID as UUIDType
from sqlmodel import Field, SQLModel


class CookidooRecipeMappingRow(SQLModel, table=True):
    __tablename__ = "cookidoo_recipe_mappings"

    recipe_template_id: UUID = Field(
        sa_column=Column(
            UUIDType(as_uuid=True),
            ForeignKey("recipe_templates.id", ondelete="CASCADE"),
            primary_key=True,
        )
    )
    cookidoo_name: str = Field(sa_column=Column(Text, nullable=False))


__all__ = ["CookidooRecipeMappingRow"]
