"""Application service for cooking plan."""

from __future__ import annotations

from datetime import date, timedelta

from foodapp.features.cooking_plan.domain import CookingPlan
from foodapp.features.cooking_plan.domain_service import CookingPlanDomainService
from foodapp.features.eating_plan.repository import EatingPlanRepository
from foodapp.features.recipes.repository import RecipesRepository


class CookingPlanService:
    def __init__(
        self,
        eating_plan_repo: EatingPlanRepository,
        recipe_repo: RecipesRepository,
        domain_service: CookingPlanDomainService,
    ) -> None:
        self._eating_plan_repo = eating_plan_repo
        self._recipe_repo = recipe_repo
        self._domain_service = domain_service

    async def get_plan(self, start_date: date, end_date: date) -> CookingPlan:
        """
        Get cooking plan for date range using two-pass fetch strategy.

        Pass 1: Fetch entries in [start_date, end_date + 1 day] to capture:
          - Recipes eaten in the range
          - Overnight cook recipes that need prep on end_date for end_date+1 eating

        Pass 2: For each recipe found, fetch ALL entries for that recipe to
        ensure correct portion aggregation across the full recipe lifespan,
        regardless of query boundaries.
        """
        # Pass 1: Initial range fetch (+1 day for overnight prep visibility)
        fetch_start = start_date
        fetch_end = end_date + timedelta(days=1)

        initial_entries = await self._eating_plan_repo.list_entries_in_range(fetch_start, fetch_end)
        if not initial_entries:
            return CookingPlan(start_date=start_date, end_date=end_date, tasks=[])

        # Get unique recipe IDs from initial fetch
        recipe_ids = list({e.recipe_id for e in initial_entries})

        # Pass 2: Fetch ALL entries for discovered recipes (full recipe lifespan)
        all_entries_for_recipes = await self._eating_plan_repo.list_entries_for_recipes(recipe_ids)

        # Deduplicate entries (initial_entries might overlap with recipe-based fetch)
        seen_ids = set()
        entries = []
        for entry in all_entries_for_recipes:
            if entry.id not in seen_ids:
                seen_ids.add(entry.id)
                entries.append(entry)

        recipes_dict = await self._recipe_repo.get_by_ids(recipe_ids)

        return self._domain_service.create_plan(
            start_date=start_date,
            end_date=end_date,
            eating_plan_entries=entries,
            recipes=recipes_dict,
        )


__all__ = ["CookingPlanService"]
