from __future__ import annotations

from datetime import date

from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.eating_plan_integration.views import RecipeUsageView
from foodapp.features.recipes.domain import RecipeId
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession


class RecipeUsageViewRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_usage_stats(
        self,
        recipe_id: RecipeId,
        from_date: date,
        to_date: date,
    ) -> RecipeUsageView:
        """Get usage statistics for a recipe within a date range."""

        # Count meals (distinct date+slot combinations)
        meal_stmt = (
            select(func.count(func.distinct(func.concat(EatingPlanEntryRow.date, "-", EatingPlanEntryRow.slot_id))))
            .where(EatingPlanEntryRow.recipe_id == recipe_id.uuid)
            .where(EatingPlanEntryRow.date >= from_date)
            .where(EatingPlanEntryRow.date <= to_date)
        )
        meal_count = (await self._session.execute(meal_stmt)).scalar_one()

        # Count unique participants
        participant_stmt = (
            select(func.count(func.distinct(EatingPlanEntryRow.user_id)))
            .where(EatingPlanEntryRow.recipe_id == recipe_id.uuid)
            .where(EatingPlanEntryRow.date >= from_date)
            .where(EatingPlanEntryRow.date <= to_date)
        )
        participant_count = (await self._session.execute(participant_stmt)).scalar_one()

        return RecipeUsageView(
            meal_count=meal_count,
            participant_count=participant_count,
            date_range_start=from_date,
            date_range_end=to_date,
        )


__all__ = ["RecipeUsageViewRepository"]
