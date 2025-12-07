from __future__ import annotations

from datetime import date
from typing import Any, Optional

from foodapp.features.cooking_sessions.commands import CookingSessionCoords
from foodapp.features.cooking_sessions.domain import CookingSession, CookingSessionId
from foodapp.features.cooking_sessions.rows import CookingSessionRow
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipes.domain import RecipeId
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession


class CookingSessionsRepository:
    """Repository for CRUD on cooking sessions."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, session_id: CookingSessionId) -> Optional[CookingSession]:
        stmt = select(CookingSessionRow).where(CookingSessionRow.id == session_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def find_active_by_coords(self, coords: CookingSessionCoords) -> list[CookingSession]:
        cook_date_column: Any = CookingSessionRow.cook_date
        meal_slot_id_column: Any = CookingSessionRow.meal_slot_id
        ended_at_column: Any = CookingSessionRow.ended_at

        stmt = select(CookingSessionRow).where(
            cook_date_column == coords.cook_date,
            meal_slot_id_column == coords.meal_slot_id.uuid,
            ended_at_column.is_(None),  # type: ignore[union-attr]
        )
        if coords.recipe_id is not None:
            stmt = stmt.where(CookingSessionRow.recipe_id == coords.recipe_id.uuid)  # type: ignore[arg-type]
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def create(self, session: CookingSession) -> CookingSession:
        row = self._to_row(session)
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return self._to_domain(row)

    async def save(self, session: CookingSession) -> CookingSession:
        merged = await self._session.merge(self._to_row(session))
        await self._session.flush()
        await self._session.refresh(merged)
        return self._to_domain(merged)

    async def delete(self, session_id: CookingSessionId) -> None:
        stmt = select(CookingSessionRow).where(CookingSessionRow.id == session_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return
        await self._session.delete(row)
        await self._session.flush()

    async def list_by_filters(
        self,
        recipe_template_id: RecipeTemplateId | None,
        date_from: Optional[date],
        date_to: Optional[date],
        meal_slot_id: Optional[MealSlotId],
        limit: Optional[int],
        offset: Optional[int],
    ) -> tuple[list[CookingSession], int]:
        cook_date_column: Any = CookingSessionRow.cook_date
        meal_slot_id_column: Any = CookingSessionRow.meal_slot_id
        recipe_template_column: Any = CookingSessionRow.recipe_template_id
        base_stmt = select(CookingSessionRow)

        filters: list[Any] = []
        if recipe_template_id is not None:
            filters.append(recipe_template_column == recipe_template_id.uuid)
        if date_from is not None:
            filters.append(cook_date_column >= date_from)
        if date_to is not None:
            filters.append(cook_date_column <= date_to)
        if meal_slot_id is not None:
            filters.append(meal_slot_id_column == meal_slot_id.uuid)

        if filters:
            base_stmt = base_stmt.where(and_(*filters))
        count_stmt = select(func.count()).select_from(base_stmt.subquery())
        total = (await self._session.execute(count_stmt)).scalar_one()

        stmt = base_stmt.order_by(cook_date_column.asc(), meal_slot_id_column.asc())  # type: ignore[union-attr]
        if offset is not None:
            stmt = stmt.offset(offset)
        if limit is not None:
            stmt = stmt.limit(limit)

        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows], total

    @staticmethod
    def _to_row(session: CookingSession) -> CookingSessionRow:
        return CookingSessionRow(
            id=session.id.uuid,
            recipe_id=session.recipe_id.uuid,
            recipe_template_id=session.recipe_template_id.uuid if session.recipe_template_id else None,
            cook_date=session.cook_date,
            meal_slot_id=session.meal_slot_id.uuid,
            portions=session.portions,
            started_at=session.started_at,
            ended_at=session.ended_at,
            duration_override_sec=session.duration_override_sec,
        )

    @staticmethod
    def _to_domain(row: CookingSessionRow) -> CookingSession:
        return CookingSession(
            id=CookingSessionId(row.id),
            recipe_id=RecipeId(row.recipe_id),
            recipe_template_id=RecipeTemplateId(row.recipe_template_id) if row.recipe_template_id else None,
            cook_date=row.cook_date,
            meal_slot_id=MealSlotId(row.meal_slot_id),
            portions=row.portions,
            started_at=row.started_at,
            ended_at=row.ended_at,
            duration_override_sec=row.duration_override_sec,
        )


__all__ = ["CookingSessionsRepository"]
