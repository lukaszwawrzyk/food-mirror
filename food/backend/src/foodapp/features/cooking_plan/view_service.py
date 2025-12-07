"""View service for assembling CookingTaskViews."""

from __future__ import annotations

from datetime import date

from foodapp.features.cooking_plan.service import CookingPlanService
from foodapp.features.cooking_plan.views import CookingTaskView
from foodapp.features.recipes.recipe_view_repository import RecipeViewRepository


class CookingPlanViewService:
    def __init__(
        self,
        service: CookingPlanService,
        recipe_view_repo: RecipeViewRepository,
    ) -> None:
        self._service = service
        self._recipe_view_repo = recipe_view_repo

    async def get_cooking_plan_view(
        self,
        start_date: date,
        end_date: date,
    ) -> list[CookingTaskView]:
        plan = await self._service.get_plan(start_date, end_date)
        if not plan.tasks:
            return []

        recipe_ids = {task.recipe.id for task in plan.tasks}
        recipe_views_map = await self._recipe_view_repo.get_recipe_views(list(recipe_ids), with_full_image=True)

        views: list[CookingTaskView] = []
        for task in plan.tasks:
            recipe_view = recipe_views_map.get(task.recipe.id)
            if recipe_view is None:
                continue

            views.append(
                CookingTaskView(
                    cook_date=task.cook_date,
                    slot_id=task.slot_id,
                    portions=task.portions,
                    recipe=recipe_view,
                )
            )

        return views


__all__ = ["CookingPlanViewService"]
