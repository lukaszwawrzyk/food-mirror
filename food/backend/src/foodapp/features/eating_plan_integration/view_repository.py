from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from datetime import date, timedelta
from decimal import Decimal

from foodapp.features.cookidoo.rows import CookidooRecipeMappingRow
from foodapp.features.eating_plan.queries import GetEatingPlanViewQuery
from foodapp.features.eating_plan.rows import EatingPlanEntryRow
from foodapp.features.eating_plan_integration.views import (
    DayView,
    EatingPlanView,
    GroupedMealView,
    ParticipantView,
    SlotView,
)
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.meal_slots.repository import MealSlotRepository
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.recipe_view_repository import RecipeViewRepository
from foodapp.features.recipes.rows import RecipeRow
from foodapp.features.users.domain import UserId
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession


class EatingPlanViewRepository:
    def __init__(
        self,
        session: AsyncSession,
        meal_slots_repo: MealSlotRepository,
        recipe_view_repo: RecipeViewRepository,
    ) -> None:
        self._session = session
        self._meal_slots_repo = meal_slots_repo
        self._recipe_view_repo = recipe_view_repo

    async def get_planner_view(self, q: GetEatingPlanViewQuery) -> EatingPlanView:
        slots = await self._meal_slots_repo.list_all_ordered()

        # Fetch eating plan entries
        stmt = (
            select(
                EatingPlanEntryRow.id,
                EatingPlanEntryRow.date,
                EatingPlanEntryRow.slot_id,
                EatingPlanEntryRow.user_id,
                EatingPlanEntryRow.portion,
                EatingPlanEntryRow.recipe_id,
            )
            .where(EatingPlanEntryRow.date >= q.from_date, EatingPlanEntryRow.date <= q.to_date)
            .order_by(EatingPlanEntryRow.date.asc())
        )
        rows = (await self._session.execute(stmt)).all()

        # Group entries by date, slot, and recipe
        grouped: dict[date, dict[MealSlotId, dict[RecipeId, list[dict[str, object]]]]] = defaultdict(
            lambda: defaultdict(lambda: defaultdict(list))
        )
        recipe_ids: set[RecipeId] = set()

        for row in rows:
            entry_id, entry_date, slot_id, user_id, portion, recipe_id = row
            slot_key = MealSlotId(slot_id)
            recipe_key = RecipeId(recipe_id)
            recipe_ids.add(recipe_key)

            grouped[entry_date][slot_key][recipe_key].append(
                {
                    "entry_id": entry_id,
                    "user_id": user_id,
                    "portion": Decimal(portion),
                }
            )

        # Fetch all recipe views in one batch
        recipe_views = await self._recipe_view_repo.get_recipe_views(list(recipe_ids))

        # Fetch cookidoo names
        cookidoo_map = await self._get_recipe_cookidoo_names(recipe_ids)

        # Build the view structure
        days: list[DayView] = []
        current_date = q.from_date
        while current_date <= q.to_date:
            slot_views: list[SlotView] = []
            slot_groups = grouped.get(current_date, {})
            for slot in slots:
                meals: list[GroupedMealView] = []
                recipe_groups = slot_groups.get(slot.id, {})
                for recipe_id, participants_data in recipe_groups.items():
                    # Get recipe view
                    recipe_view = recipe_views.get(recipe_id)
                    if recipe_view is None:
                        continue  # Skip if recipe not found

                    # Build participant views
                    participant_views: list[ParticipantView] = []
                    for participant in participants_data:
                        participant_views.append(
                            ParticipantView(
                                entry_id=participant["entry_id"],
                                user_id=UserId(participant["user_id"]),
                                portion=participant["portion"],
                            )
                        )

                    # Build grouped meal view
                    meals.append(
                        GroupedMealView(
                            recipe=recipe_view,
                            participants=participant_views,
                            cookidoo_name=cookidoo_map.get(recipe_id),
                        )
                    )

                slot_views.append(
                    SlotView(
                        slot_id=slot.id,
                        slot_name=slot.name,
                        time_of_day=slot.time_of_day,
                        meals=meals,
                    )
                )
            days.append(DayView(date=current_date, slots=slot_views))
            current_date += timedelta(days=1)

        return EatingPlanView(days=days)

    async def _get_recipe_cookidoo_names(self, recipe_ids: Iterable[RecipeId]) -> dict[RecipeId, str]:
        """Get Cookidoo names for recipes by looking up their source template's mapping."""
        ids = [recipe_id.uuid for recipe_id in recipe_ids]
        if not ids:
            return {}

        # Get recipes with their source template IDs
        recipe_stmt = select(RecipeRow.id, RecipeRow.source_recipe_template_id).where(RecipeRow.id.in_(ids))
        recipe_rows = (await self._session.execute(recipe_stmt)).all()
        template_ids = [row.source_recipe_template_id for row in recipe_rows if row.source_recipe_template_id]

        if not template_ids:
            return {}

        # Get cookidoo mappings for templates
        mapping_stmt = select(CookidooRecipeMappingRow).where(
            CookidooRecipeMappingRow.recipe_template_id.in_(template_ids)
        )
        mapping_rows = {
            row.recipe_template_id: row.cookidoo_name
            for row in (await self._session.execute(mapping_stmt)).scalars().all()
        }

        # Map recipe_id -> cookidoo_name
        result: dict[RecipeId, str] = {}
        for row in recipe_rows:
            if row.source_recipe_template_id:
                cookidoo_name = mapping_rows.get(row.source_recipe_template_id)
                if cookidoo_name:
                    result[RecipeId(row.id)] = cookidoo_name
        return result


__all__ = ["EatingPlanViewRepository"]
