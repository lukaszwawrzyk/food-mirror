"""Pure domain service for cooking plan logic."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal

from foodapp.features.cooking_plan.domain import CookingPlan, CookingTask
from foodapp.features.eating_plan.domain import EatingPlanEntry
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import Recipe, RecipeId


class CookingPlanDomainService:
    def create_plan(
        self,
        start_date: date,
        end_date: date,
        eating_plan_entries: list[EatingPlanEntry],
        recipes: dict[RecipeId, Recipe],
    ) -> CookingPlan:
        grouped_tasks: dict[tuple[RecipeId, MealSlotId, date], list[EatingPlanEntry]] = defaultdict(list)
        tasks: list[CookingTask] = []

        for entry in eating_plan_entries:
            recipe = recipes.get(entry.recipe_id)
            if recipe is None:
                continue

            # Determine cook date based on overnight_cook flag
            cook_date = entry.date - timedelta(days=1) if recipe.overnight_cook else entry.date

            # Filter to only sessions within the requested date range
            if not (start_date <= cook_date <= end_date):
                continue

            if recipe.eat_fresh_only:
                # eat_fresh_only: each entry becomes its own session
                tasks.append(
                    CookingTask(
                        cook_date=cook_date,
                        slot_id=entry.slot_id,
                        recipe=recipe,
                        portions=entry.portion.value,
                    )
                )
            else:
                # Normal: group by recipe/slot/date for aggregation
                key = (entry.recipe_id, entry.slot_id, cook_date)
                grouped_tasks[key].append(entry)

        # Process grouped sessions (non-eat_fresh recipes)
        for (recipe_id, slot_id, cook_date), entries in grouped_tasks.items():
            recipe = recipes.get(recipe_id)
            if recipe is None:
                continue

            # Sum portions for this session
            total_portions = sum((e.portion.value for e in entries), Decimal("0"))

            tasks.append(
                CookingTask(
                    cook_date=cook_date,
                    slot_id=slot_id,
                    recipe=recipe,
                    portions=total_portions,
                )
            )

        # Sort by date
        tasks.sort(key=lambda s: s.cook_date)

        return CookingPlan(
            start_date=start_date,
            end_date=end_date,
            tasks=tasks,
        )


__all__ = ["CookingPlanDomainService"]
