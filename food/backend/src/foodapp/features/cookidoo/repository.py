from __future__ import annotations

from typing import Optional

from foodapp.features.cookidoo.domain import CookidooRecipeMapping
from foodapp.features.cookidoo.rows import CookidooRecipeMappingRow
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class CookidooMappingRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_template_id(self, template_id: RecipeTemplateId) -> Optional[CookidooRecipeMapping]:
        stmt = select(CookidooRecipeMappingRow).where(CookidooRecipeMappingRow.recipe_template_id == template_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def get_by_template_ids(
        self, template_ids: list[RecipeTemplateId]
    ) -> dict[RecipeTemplateId, CookidooRecipeMapping]:
        if not template_ids:
            return {}
        uuids = [tid.uuid for tid in template_ids]
        stmt = select(CookidooRecipeMappingRow).where(CookidooRecipeMappingRow.recipe_template_id.in_(uuids))
        rows = (await self._session.execute(stmt)).scalars().all()
        return {RecipeTemplateId(row.recipe_template_id): self._to_domain(row) for row in rows}

    async def upsert(self, mapping: CookidooRecipeMapping) -> None:
        """Insert or update a mapping."""
        row = CookidooRecipeMappingRow(
            recipe_template_id=mapping.recipe_template_id.uuid,
            cookidoo_name=mapping.cookidoo_name,
        )
        await self._session.merge(row)
        await self._session.flush()

    async def delete(self, template_id: RecipeTemplateId) -> None:
        stmt = select(CookidooRecipeMappingRow).where(CookidooRecipeMappingRow.recipe_template_id == template_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is not None:
            await self._session.delete(row)
            await self._session.flush()

    def _to_domain(self, row: CookidooRecipeMappingRow) -> CookidooRecipeMapping:
        return CookidooRecipeMapping(
            recipe_template_id=RecipeTemplateId(row.recipe_template_id),
            cookidoo_name=row.cookidoo_name,
        )


__all__ = ["CookidooMappingRepository"]
