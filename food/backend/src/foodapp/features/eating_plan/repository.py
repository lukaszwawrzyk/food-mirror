from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Optional

from foodapp.features.eating_plan.domain import CellCoord, EatingPlanEntry, EatingPlanEntryId, Portion
from foodapp.features.eating_plan.exceptions import EatingPlanEntryConflictError
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.repository import RecipesRepository
from foodapp.features.users.domain import UserId
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class EatingPlanRepository:
    def __init__(self, session: AsyncSession, recipes_repo: RecipesRepository) -> None:
        self._session = session
        self._recipes_repo = recipes_repo

    async def get_by_id(self, entry_id: EatingPlanEntryId) -> Optional[EatingPlanEntry]:
        stmt = select(EatingPlanEntryRow).where(EatingPlanEntryRow.id == entry_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return self._to_domain(row)

    async def create(self, entry: EatingPlanEntry) -> None:
        row = self._to_row(entry)
        self._session.add(row)
        try:
            await self._session.flush()
        except IntegrityError as exc:
            raise EatingPlanEntryConflictError() from exc

    async def update(self, entry: EatingPlanEntry) -> None:
        row = self._to_row(entry)
        await self._session.merge(row)
        await self._session.flush()

    async def delete(self, entry_id: EatingPlanEntryId) -> None:
        stmt = select(EatingPlanEntryRow).where(EatingPlanEntryRow.id == entry_id.uuid)  # type: ignore[arg-type]
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return
        await self._session.delete(row)
        await self._session.flush()

    async def list_entries_in_range(self, from_date: date, to_date: date) -> list[EatingPlanEntry]:
        stmt = select(EatingPlanEntryRow).where(
            EatingPlanEntryRow.date >= from_date,  # type: ignore[arg-type]
            EatingPlanEntryRow.date <= to_date,  # type: ignore[arg-type]
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def list_entries_for_recipe(self, recipe_id: RecipeId) -> list[EatingPlanEntry]:
        stmt = select(EatingPlanEntryRow).where(EatingPlanEntryRow.recipe_id == recipe_id.uuid)  # type: ignore[arg-type]
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def list_entries_for_recipes(self, recipe_ids: list[RecipeId]) -> list[EatingPlanEntry]:
        """Fetch all entries for a list of recipes in a single query."""
        if not recipe_ids:
            return []
        stmt = select(EatingPlanEntryRow).where(EatingPlanEntryRow.recipe_id.in_([rid.uuid for rid in recipe_ids]))  # type: ignore[arg-type]
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def list_entries_for_recipe_on_date_slot(
        self, recipe_id: RecipeId, target_date: date, slot_id: MealSlotId
    ) -> list[EatingPlanEntry]:
        stmt = select(EatingPlanEntryRow).where(
            EatingPlanEntryRow.recipe_id == recipe_id.uuid,  # type: ignore[arg-type]
            EatingPlanEntryRow.date == target_date,  # type: ignore[arg-type]
            EatingPlanEntryRow.slot_id == slot_id.uuid,  # type: ignore[arg-type]
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def list_entries_by_cell(self, cell: CellCoord) -> list[EatingPlanEntry]:
        """Get all entries in a specific cell (all users, all recipes)."""
        stmt = select(EatingPlanEntryRow).where(
            EatingPlanEntryRow.date == cell.date,  # type: ignore[arg-type]
            EatingPlanEntryRow.slot_id == cell.slot_id.uuid,  # type: ignore[arg-type]
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def list_entries_by_cell_and_users(self, cell: CellCoord, user_ids: list[UserId]) -> list[EatingPlanEntry]:
        """Get entries for specific users in a cell."""
        if not user_ids:
            return []
        stmt = select(EatingPlanEntryRow).where(
            EatingPlanEntryRow.date == cell.date,  # type: ignore[arg-type]
            EatingPlanEntryRow.slot_id == cell.slot_id.uuid,  # type: ignore[arg-type]
            EatingPlanEntryRow.user_id.in_([uid.uuid for uid in user_ids]),  # type: ignore[arg-type]
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def get_distinct_recipes_in_cell(self, cell: CellCoord) -> list[RecipeId]:
        """Get distinct recipe_ids in a cell."""
        stmt = (
            select(EatingPlanEntryRow.recipe_id)  # type: ignore[arg-type]
            .where(
                EatingPlanEntryRow.date == cell.date,  # type: ignore[arg-type]
                EatingPlanEntryRow.slot_id == cell.slot_id.uuid,  # type: ignore[arg-type]
            )
            .distinct()
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [RecipeId(row) for row in rows]

    async def delete_by_users_and_cell(self, user_ids: list[UserId], cell: CellCoord) -> None:
        """Delete entries for specific users in a cell."""
        if not user_ids:
            return
        stmt = delete(EatingPlanEntryRow).where(
            EatingPlanEntryRow.date == cell.date,  # type: ignore[arg-type]
            EatingPlanEntryRow.slot_id == cell.slot_id.uuid,  # type: ignore[arg-type]
            EatingPlanEntryRow.user_id.in_([uid.uuid for uid in user_ids]),  # type: ignore[arg-type]
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def list_entries_in_date_range(self, start: date, end: date) -> list[EatingPlanEntry]:
        """Get all entries within a date range (for link discovery)."""
        stmt = select(EatingPlanEntryRow).where(
            EatingPlanEntryRow.date >= start,  # type: ignore[arg-type]
            EatingPlanEntryRow.date <= end,  # type: ignore[arg-type]
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_domain(row) for row in rows]

    async def replace_entries(self, entries: list[EatingPlanEntry]) -> list[EatingPlanEntry]:
        """
        Replace existing entries (matched by id) with provided versions.
        Rows are deleted and reinserted with updated values to avoid transient unique
        constraint violations when moving entries between occupied cells.
        """
        if not entries:
            return []

        ids = [entry.id.uuid for entry in entries]
        await self._session.execute(delete(EatingPlanEntryRow).where(EatingPlanEntryRow.id.in_(ids)))
        await self._session.flush()

        for entry in entries:
            self._session.add(self._to_row(entry))
        await self._session.flush()

        return entries

    @staticmethod
    def _to_row(entry: EatingPlanEntry) -> EatingPlanEntryRow:
        return EatingPlanEntryRow(
            id=entry.id.uuid,
            date=entry.date,
            slot_id=entry.slot_id.uuid,
            user_id=entry.user_id.uuid,
            recipe_id=entry.recipe_id.uuid,
            portion=entry.portion.value,
        )

    @staticmethod
    def _to_domain(row: EatingPlanEntryRow) -> EatingPlanEntry:
        return EatingPlanEntry(
            id=EatingPlanEntryId(row.id),
            date=row.date,
            slot_id=MealSlotId(row.slot_id),
            user_id=UserId(row.user_id),
            recipe_id=RecipeId(row.recipe_id),
            portion=Portion(value=Decimal(row.portion)),
        )


__all__ = ["EatingPlanRepository"]
