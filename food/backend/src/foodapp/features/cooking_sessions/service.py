from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal
from typing import Union

from foodapp.features.cooking_sessions.commands import (
    AbortCookingSessionCommand,
    ConfirmCookingSessionCommand,
    CookingSessionCoords,
    StartCookingSessionCommand,
)
from foodapp.features.cooking_sessions.domain import CookingSession, CookingSessionId
from foodapp.features.cooking_sessions.exceptions import (
    CookingSessionAmbiguousError,
    CookingSessionConflictError,
    CookingSessionNotFoundError,
)
from foodapp.features.cooking_sessions.repository import CookingSessionsRepository
from foodapp.features.eating_plan.domain import CellCoord
from foodapp.features.eating_plan.repository import EatingPlanRepository
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.exceptions import RecipeNotFoundError
from foodapp.features.recipes.repository import RecipesRepository


class CookingSessionsService:
    """Application service orchestrating cooking session lifecycle."""

    def __init__(
        self,
        repository: CookingSessionsRepository,
        recipes_repo: RecipesRepository,
        eating_plan_repo: EatingPlanRepository,
    ) -> None:
        self._repository = repository
        self._recipes_repo = recipes_repo
        self._eating_plan_repo = eating_plan_repo

    async def start(self, cmd: StartCookingSessionCommand) -> CookingSession:
        recipe_id = await self._resolve_recipe_id(cmd.coords)

        # Ensure no active session for this triple
        existing = await self._repository.find_active_by_coords(
            CookingSessionCoords(
                cook_date=cmd.coords.cook_date,
                meal_slot_id=cmd.coords.meal_slot_id,
                recipe_id=recipe_id,
            )
        )
        if existing:
            raise CookingSessionConflictError()

        recipe = await self._recipes_repo.get_by_id(recipe_id)
        if recipe is None:
            raise RecipeNotFoundError()

        session = CookingSession(
            id=CookingSessionId(),
            recipe_id=recipe_id,
            recipe_template_id=recipe.source_template_id,
            cook_date=cmd.coords.cook_date,
            meal_slot_id=cmd.coords.meal_slot_id,
            portions=cmd.portions,
            started_at=cmd.started_at,
            ended_at=None,
            duration_override_sec=None,
        )
        return await self._repository.create(session)

    async def confirm(self, cmd: ConfirmCookingSessionCommand) -> CookingSession:
        require_active = isinstance(cmd.target, CookingSessionCoords)
        session = await self._resolve_target(cmd.target, require_active=require_active)
        portions = cmd.portions or session.portions
        if portions is None:
            portions = await self._derive_portions(session.recipe_id, session.cook_date, session.meal_slot_id)
        session.portions = portions
        session.ended_at = cmd.ended_at
        session.duration_override_sec = cmd.duration_override_sec
        return await self._repository.save(session)

    async def abort(self, cmd: AbortCookingSessionCommand) -> None:
        # Allow deleting both in-progress and finished sessions.
        session = await self._resolve_target(cmd.target, require_active=False)
        await self._repository.delete(session.id)

    async def _resolve_target(
        self, target: Union[CookingSessionId, CookingSessionCoords], require_active: bool
    ) -> CookingSession:
        if isinstance(target, CookingSessionId):
            session = await self._repository.get_by_id(target)
            if session is None:
                raise CookingSessionNotFoundError()
            if require_active and session.ended_at is not None:
                raise CookingSessionConflictError()
            return session

        # Target via coords
        coords = target
        recipe_id = await self._resolve_recipe_id(coords)
        active = await self._repository.find_active_by_coords(
            CookingSessionCoords(
                cook_date=coords.cook_date,
                meal_slot_id=coords.meal_slot_id,
                recipe_id=recipe_id,
            )
        )
        if not active:
            raise CookingSessionNotFoundError()
        if len(active) > 1:
            raise CookingSessionAmbiguousError()
        session = active[0]
        if require_active and session.ended_at is not None:
            raise CookingSessionConflictError()
        return session

    async def _derive_portions(self, recipe_id: RecipeId, cook_date: date, meal_slot_id: MealSlotId) -> Decimal:
        recipe = await self._recipes_repo.get_by_id(recipe_id)
        if recipe is None:
            raise RecipeNotFoundError()

        target_date = cook_date + timedelta(days=1) if recipe.overnight_cook else cook_date
        entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
            recipe_id, target_date, meal_slot_id
        )
        if not entries:
            raise CookingSessionNotFoundError()

        if recipe.eat_fresh_only:
            if len(entries) > 1:
                raise CookingSessionAmbiguousError()
            return entries[0].portion.value

        total = sum((entry.portion.value for entry in entries), Decimal("0"))
        return total

    async def _resolve_recipe_id(self, coords: CookingSessionCoords) -> RecipeId:
        if coords.recipe_id is not None:
            return coords.recipe_id

        # Infer from eating plan cell; fail if ambiguous or absent
        cell = CellCoord(date=coords.cook_date, slot_id=coords.meal_slot_id)
        distinct_recipes = await self._eating_plan_repo.get_distinct_recipes_in_cell(cell)
        if not distinct_recipes:
            raise CookingSessionNotFoundError()
        if len(distinct_recipes) > 1:
            raise CookingSessionAmbiguousError()
        return distinct_recipes[0]


__all__ = ["CookingSessionsService"]
