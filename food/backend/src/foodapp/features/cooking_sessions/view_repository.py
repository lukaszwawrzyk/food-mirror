from __future__ import annotations

from typing import Any, Optional

from foodapp.core.query_models import Pagination
from foodapp.features.cooking_sessions.domain import CookingSessionId
from foodapp.features.cooking_sessions.queries import ListCookingSessionsQuery
from foodapp.features.cooking_sessions.rows import CookingSessionRow
from foodapp.features.cooking_sessions.views import CookingSessionView, PaginatedCookingSessions
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.recipe_view_repository import RecipeViewRepository
from foodapp.features.recipes.views import RecipeView
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession


class CookingSessionsViewRepository:
    """Read-optimized queries for cooking sessions."""

    def __init__(self, session: AsyncSession, recipe_view_repo: RecipeViewRepository) -> None:
        self._session = session
        self._recipe_view_repo = recipe_view_repo

    async def get_by_id(self, session_id: CookingSessionId) -> CookingSessionView:
        stmt = select(CookingSessionRow).where(CookingSessionRow.id == session_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one()
        recipe_views = await self._recipe_view_repo.get_recipe_views([RecipeId(row.recipe_id)], with_full_image=True)
        recipe_view = recipe_views.get(RecipeId(row.recipe_id))
        return self._to_view(row, recipe_view)

    async def list(self, query: ListCookingSessionsQuery) -> PaginatedCookingSessions:
        pagination = query.pagination
        page = pagination.page if pagination else 1
        page_size = pagination.page_size if pagination else 50
        offset = (page - 1) * page_size

        cook_date_column: Any = CookingSessionRow.cook_date
        meal_slot_id_column: Any = CookingSessionRow.meal_slot_id
        recipe_template_column: Any = CookingSessionRow.recipe_template_id
        filters: list[Any] = []
        if query.recipe_template_id is not None:
            filters.append(recipe_template_column == query.recipe_template_id.uuid)
        if query.date_from is not None:
            filters.append(cook_date_column >= query.date_from)
        if query.date_to is not None:
            filters.append(cook_date_column <= query.date_to)
        if query.meal_slot_id is not None:
            filters.append(meal_slot_id_column == query.meal_slot_id.uuid)

        base_stmt = select(CookingSessionRow)
        if filters:
            base_stmt = base_stmt.where(*filters)

        count_stmt = select(func.count()).select_from(base_stmt.subquery())
        total = int((await self._session.execute(count_stmt)).scalar_one())

        stmt = (
            base_stmt.order_by(cook_date_column.asc(), meal_slot_id_column.asc())  # type: ignore[union-attr]
            .offset(offset)
            .limit(page_size)
        )
        rows = (await self._session.execute(stmt)).scalars().all()

        recipe_ids = {RecipeId(row.recipe_id) for row in rows}
        recipe_views = await self._recipe_view_repo.get_recipe_views(list(recipe_ids), with_full_image=True)

        items = [
            self._to_view(row, recipe_views.get(RecipeId(row.recipe_id)))
            for row in rows
            if RecipeId(row.recipe_id) in recipe_views
        ]

        return PaginatedCookingSessions(
            items=items,
            pagination=Pagination(page=page, page_size=page_size, total=total),
        )

    @staticmethod
    def _to_view(row: CookingSessionRow, recipe_view: Optional[RecipeView]) -> CookingSessionView:
        effective_duration = None
        if row.duration_override_sec is not None:
            effective_duration = row.duration_override_sec
        elif row.started_at is not None and row.ended_at is not None:
            delta = row.ended_at - row.started_at
            effective_duration = int(delta.total_seconds())

        return CookingSessionView(
            id=CookingSessionId(row.id),
            recipe=recipe_view,
            cook_date=row.cook_date,
            meal_slot_id=MealSlotId(row.meal_slot_id),
            portions=row.portions,
            started_at=row.started_at,
            ended_at=row.ended_at,
            duration_override_sec=row.duration_override_sec,
            effective_duration_sec=effective_duration,
            in_progress=row.started_at is not None and row.ended_at is None,
        )


__all__ = ["CookingSessionsViewRepository"]
