from __future__ import annotations

from foodapp.features.cookidoo.repository import CookidooMappingRepository
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.eating_plan_integration.views import (
    EatingPlanRecipeTemplateSearchResult,
    EatingPlanRecipeTemplateView,
)
from foodapp.features.recipe_template_integration.view_repository import RecipeTemplateViewRepository
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipe_templates.queries import SearchRecipeTemplatesQuery
from foodapp.features.recipes.rows import RecipeRow
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession


class EatingPlanRecipesViewRepository:
    def __init__(
        self,
        session: AsyncSession,
        cookidoo_mapping_repo: CookidooMappingRepository,
        product_view_repo,
    ):
        self._session = session
        self._recipe_template_view_repo = RecipeTemplateViewRepository(
            session=session,
            cookidoo_mapping_repo=cookidoo_mapping_repo,
            product_view_repo=product_view_repo,
        )

    async def search(self, query: SearchRecipeTemplatesQuery) -> EatingPlanRecipeTemplateSearchResult:
        # 1. Use RecipeTemplateViewRepository to get basic template list
        search_result = await self._recipe_template_view_repo.search(query)

        template_ids = [item.template_id for item in search_result.items]
        if not template_ids:
            return EatingPlanRecipeTemplateSearchResult(items=[], pagination=search_result.pagination)

        # 2. Find last eaten date for each template
        last_eaten_map = await self._get_last_eaten_dates(template_ids)

        # 3. Build new result with extended view
        extended_items = [
            EatingPlanRecipeTemplateView(**item.dict(), last_eaten_at=last_eaten_map.get(item.template_id))
            for item in search_result.items
        ]

        return EatingPlanRecipeTemplateSearchResult(items=extended_items, pagination=search_result.pagination)

    async def _get_last_eaten_dates(self, template_ids: list[RecipeTemplateId]):
        # Subquery to get the source_template_id for each recipe
        stmt = (
            select(
                RecipeRow.source_recipe_template_id,
                func.max(EatingPlanEntryRow.date).label("last_eaten_at"),
            )
            .join(EatingPlanEntryRow, EatingPlanEntryRow.recipe_id == RecipeRow.id)
            .where(RecipeRow.source_recipe_template_id.in_([t.uuid for t in template_ids]))
            .group_by(RecipeRow.source_recipe_template_id)
        )

        result = await self._session.execute(stmt)
        return {RecipeTemplateId(row.source_recipe_template_id): row.last_eaten_at for row in result}


__all__ = ["EatingPlanRecipesViewRepository"]
