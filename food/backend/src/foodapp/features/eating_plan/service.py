from __future__ import annotations

from datetime import date
from decimal import Decimal

from foodapp.features.eating_plan.commands import (
    AddMealsCommand,
    AdjustPortionCommand,
    CopyTileCommand,
    DeleteMealInCellCommand,
    MoveTileCommand,
    SwapTilesCommand,
)
from foodapp.features.eating_plan.domain import (
    AutoPlacement,
    CellCoord,
    EatingPlanEntry,
    EatingPlanEntryId,
    LinkInfo,
    LinkMode,
    ParticipantPortion,
    Portion,
    RecipeContent,
    RecipeSourceAdHoc,
    RecipeSourceFromTemplate,
    TileIdentifier,
)
from foodapp.features.eating_plan.exceptions import (
    CannotSplitSingleUserMealError,
    CellOccupiedError,
    EatingPlanEntryNotFoundError,
    EmptyParticipantsError,
    NoFreeSlotError,
    TileAmbiguousError,
    TileNotFoundError,
)
from foodapp.features.eating_plan.repository import EatingPlanRepository
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipe_templates.exceptions import RecipeTemplateNotFoundError
from foodapp.features.recipe_templates.repository import RecipeTemplateRepository
from foodapp.features.recipes.domain import Recipe, RecipeId, RecipeIngredient
from foodapp.features.recipes.exceptions import RecipeNotFoundError
from foodapp.features.recipes.service import RecipesService
from foodapp.features.users.domain import UserId


class EatingPlanService:
    def __init__(
        self,
        eating_plan_repo: EatingPlanRepository,
        recipes_service: RecipesService,
        recipe_templates_repo: RecipeTemplateRepository,
    ) -> None:
        self._eating_plan_repo = eating_plan_repo
        self._recipes_service = recipes_service
        self._recipe_templates_repo = recipe_templates_repo

    async def add_meals(self, cmd: AddMealsCommand) -> list[EatingPlanEntry]:
        """
        Unified method for adding meals from template or ad-hoc recipe.
        Supports both manual cell placement and automatic placement.
        """
        if not cmd.participants:
            raise EmptyParticipantsError()

        recipe = await self._resolve_recipe_from_source(cmd.source, cmd.link_info)
        all_entries: list[EatingPlanEntry] = []
        user_ids = [p.user_id for p in cmd.participants]

        # Determine cells based on placement type
        if isinstance(cmd.placement, AutoPlacement):
            # Find first compatible free cell
            cells = await self._find_free_cells_for_auto_placement(cmd.source, cmd.link_info, user_ids)
        else:
            # Use manually specified cells
            cells = cmd.placement.cells

        for cell in cells:
            await self._eating_plan_repo.delete_by_users_and_cell(user_ids, cell)
            entries = await self._create_entries_for_participants(
                cmd.participants, cell.date, cell.slot_id, recipe.id, cmd.default_portion
            )
            all_entries.extend(entries)

        return all_entries

    async def _find_free_cells_for_auto_placement(
        self, source: RecipeSourceFromTemplate | RecipeSourceAdHoc, link_info: LinkInfo, user_ids: list[UserId]
    ) -> list[CellCoord]:
        """
        Find first free compatible cell for auto-placement.
        Returns a list with a single cell.
        Raises NoFreeSlotError if no free slot found.
        """
        allowed_slot_ids = await self._get_allowed_slot_ids_from_source(source)

        current_date = link_info.start
        while current_date <= link_info.end:
            for slot_id in allowed_slot_ids:
                cell = CellCoord(date=current_date, slot_id=slot_id)
                is_occupied = await self._is_cell_occupied_by_users(cell, user_ids)
                if not is_occupied:
                    return [cell]
            current_date = date.fromordinal(current_date.toordinal() + 1)

        raise NoFreeSlotError()

    async def split_meal_for_day(self, entry_id: EatingPlanEntryId) -> list[EatingPlanEntry]:
        entry = await self._eating_plan_repo.get_by_id(entry_id)
        if entry is None:
            raise EatingPlanEntryNotFoundError()

        # Check if there are multiple participants in this tile
        same_day_entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
            entry.recipe_id, entry.date, entry.slot_id
        )
        if len(same_day_entries) <= 1:
            raise CannotSplitSingleUserMealError()

        cloned_recipe = await self._recipes_service.clone(entry.recipe_id)
        updated: list[EatingPlanEntry] = []
        for e in same_day_entries:
            new_e = e.model_copy(update={"recipe_id": cloned_recipe.id})
            await self._eating_plan_repo.update(new_e)
            updated.append(new_e)
        return updated

    async def adjust_portion(self, cmd: AdjustPortionCommand) -> EatingPlanEntry:
        entry = await self._eating_plan_repo.get_by_id(cmd.entry_id)
        if entry is None:
            raise EatingPlanEntryNotFoundError()
        updated_entry = entry.model_copy(update={"portion": Portion(value=cmd.new_portion)})
        await self._eating_plan_repo.update(updated_entry)
        refreshed = await self._eating_plan_repo.get_by_id(entry.id)
        return refreshed or updated_entry

    async def split_meal_for_user(self, entry_id: EatingPlanEntryId) -> EatingPlanEntry:
        entry = await self._eating_plan_repo.get_by_id(entry_id)
        if entry is None:
            raise EatingPlanEntryNotFoundError()

        # Check if there are multiple participants in this tile
        same_day_entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
            entry.recipe_id, entry.date, entry.slot_id
        )
        if len(same_day_entries) <= 1:
            raise CannotSplitSingleUserMealError()

        cloned_recipe = await self._recipes_service.clone(entry.recipe_id)
        updated_entry = entry.model_copy(update={"recipe_id": cloned_recipe.id})
        await self._eating_plan_repo.update(updated_entry)
        refreshed = await self._eating_plan_repo.get_by_id(entry.id)
        return refreshed or updated_entry

    async def remove_entry(self, entry_id: EatingPlanEntryId) -> None:
        entry = await self._eating_plan_repo.get_by_id(entry_id)
        if entry is None:
            raise EatingPlanEntryNotFoundError()
        await self._eating_plan_repo.delete(entry_id)
        remaining = await self._eating_plan_repo.list_entries_for_recipe(entry.recipe_id)
        if not remaining:
            await self._recipes_service.delete(entry.recipe_id)

    async def delete_meal_in_cell(self, cmd: DeleteMealInCellCommand) -> None:
        """
        Deletes a meal group from a specific day and slot.
        1. Find all EatingPlanEntry rows matching the recipe_id at the given (date, slot_id).
        2. Delete these entries.
        3. Check if any other entries reference the same recipe_id anywhere else in the plan.
        4. If not, delete the orphaned Recipe.
        """
        entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
            cmd.recipe_id, cmd.date, cmd.slot_id
        )
        for entry in entries:
            await self._eating_plan_repo.delete(entry.id)
        remaining = await self._eating_plan_repo.list_entries_for_recipe(cmd.recipe_id)
        if not remaining:
            await self._recipes_service.delete(cmd.recipe_id)

    async def delete_all_recipe_occurrences(self, recipe_id: RecipeId) -> None:
        """
        Deletes all occurrences of a recipe across the entire plan.
        1. Delete all EatingPlanEntry rows referencing the recipe_id, regardless of date/slot.
        2. Delete the Recipe itself.
        """
        entries = await self._eating_plan_repo.list_entries_for_recipe(recipe_id)
        for entry in entries:
            await self._eating_plan_repo.delete(entry.id)
        await self._recipes_service.delete(recipe_id)

    async def move_tile(self, cmd: MoveTileCommand) -> list[EatingPlanEntry]:
        """
        Move a tile to a new empty cell.
        Resolves source tile, validates target is empty, updates date/slot for all entries.
        """
        source_entries = await self._resolve_tile_entries(cmd.source_tile)
        if not source_entries:
            raise TileNotFoundError()

        user_ids = [e.user_id for e in source_entries]
        is_target_occupied = await self._is_cell_occupied_by_users(cmd.target_cell, user_ids)
        if is_target_occupied:
            raise CellOccupiedError()

        return await self._move_entries_to_cell(source_entries, cmd.target_cell)

    async def swap_tiles(self, cmd: SwapTilesCommand) -> tuple[list[EatingPlanEntry], list[EatingPlanEntry]]:
        """
        Swap source tile with target cell content.
        By default swaps everything, but if that would create conflicts (duplicate users),
        only swaps entries for matching users.

        Examples:
        1. Cell A: U1/R1, Cell B: U2/R3.
           → Full swap: U1/R1 ↔ U2/R3 (no conflicts).
        2. Cell A: U1/R1, Cell B: U1/R3 + U2/R4.
           → Partial swap: U1/R1 ↔ U1/R3 (U2/R4 stays in B to avoid U1 conflict in A).
        3. Cell A: U1/R1 + U2/R2, Cell B: U1/R3 + U2/R4.
           → Full swap: (U1/R1 + U2/R2) ↔ (U1/R3 + U2/R4) (no conflicts).
        """
        source_entries = await self._resolve_tile_entries(cmd.source_tile)
        if not source_entries:
            raise TileNotFoundError()

        source_user_ids = {e.user_id for e in source_entries}

        # Get ALL entries in target cell
        all_target_entries = await self._eating_plan_repo.list_entries_by_cell(cmd.target_cell)
        if not all_target_entries:
            raise TileNotFoundError()

        target_user_ids = {e.user_id for e in all_target_entries}

        # Check if full swap would create conflicts
        would_conflict = bool(source_user_ids & target_user_ids)

        if would_conflict:
            # Partial swap: only swap matching users to avoid conflicts
            matching_user_ids = source_user_ids & target_user_ids
            target_entries_to_swap = [e for e in all_target_entries if e.user_id in matching_user_ids]
        else:
            # Full swap: no conflicts, swap everything
            target_entries_to_swap = all_target_entries

        source_cell = cmd.source_tile.cell

        # Perform swap
        updated_source_entries = [
            entry.model_copy(update={"date": cmd.target_cell.date, "slot_id": cmd.target_cell.slot_id})
            for entry in source_entries
        ]
        updated_target_entries = [
            entry.model_copy(update={"date": source_cell.date, "slot_id": source_cell.slot_id})
            for entry in target_entries_to_swap
        ]

        await self._eating_plan_repo.replace_entries(updated_source_entries + updated_target_entries)

        # Return: entries now at source_cell (from target), entries now at target_cell (from source)
        return updated_target_entries, updated_source_entries

    async def copy_tile(self, cmd: CopyTileCommand) -> list[EatingPlanEntry]:
        """
        Copy a tile to another cell.
        Uses link_info.mode to determine recipe handling.
        Replaces existing entries in target cell.
        """
        source_entries = await self._resolve_tile_entries(cmd.source_tile)
        if not source_entries:
            raise TileNotFoundError()

        source_recipe_id = source_entries[0].recipe_id
        user_ids = [e.user_id for e in source_entries]

        recipe_id_for_copy = source_recipe_id
        original_recipe = await self._recipes_service.get_by_id(source_recipe_id)

        if cmd.link_info.mode == LinkMode.INDEPENDENT:
            cloned_recipe = await self._recipes_service.clone(source_recipe_id)
            recipe_id_for_copy = cloned_recipe.id
        elif cmd.link_info.mode == LinkMode.LINKED:
            if original_recipe and original_recipe.source_template_id:
                recipe = await self._find_or_create_recipe_for_template(
                    original_recipe.source_template_id, cmd.link_info
                )
                recipe_id_for_copy = recipe.id
            else:
                recipe_id_for_copy = source_recipe_id
        elif cmd.link_info.mode == LinkMode.AUTO:
            if original_recipe and original_recipe.source_template_id:
                try:
                    recipe = await self._find_or_create_recipe_for_template(
                        original_recipe.source_template_id, cmd.link_info
                    )
                    recipe_id_for_copy = recipe.id
                except RecipeTemplateNotFoundError:
                    cloned_recipe = await self._recipes_service.clone(source_recipe_id)
                    recipe_id_for_copy = cloned_recipe.id
            else:
                cloned_recipe = await self._recipes_service.clone(source_recipe_id)
                recipe_id_for_copy = cloned_recipe.id

        await self._eating_plan_repo.delete_by_users_and_cell(user_ids, cmd.target_cell)

        new_entries: list[EatingPlanEntry] = []
        for source_entry in source_entries:
            entry = EatingPlanEntry(
                id=EatingPlanEntryId(),
                date=cmd.target_cell.date,
                slot_id=cmd.target_cell.slot_id,
                user_id=source_entry.user_id,
                recipe_id=recipe_id_for_copy,
                portion=source_entry.portion,
            )
            await self._eating_plan_repo.create(entry)
            new_entries.append(entry)
        return new_entries

    async def _resolve_tile_entries(self, tile: TileIdentifier) -> list[EatingPlanEntry]:
        """
        Get all entries for a tile.
        Raises TileAmbiguousError if recipe_id is None and multiple recipes exist.
        """
        if tile.recipe_id is not None:
            entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
                tile.recipe_id, tile.cell.date, tile.cell.slot_id
            )
            return entries

        distinct_recipes = await self._eating_plan_repo.get_distinct_recipes_in_cell(tile.cell)
        if len(distinct_recipes) > 1:
            raise TileAmbiguousError()
        if len(distinct_recipes) == 0:
            return []

        entries = await self._eating_plan_repo.list_entries_for_recipe_on_date_slot(
            distinct_recipes[0], tile.cell.date, tile.cell.slot_id
        )
        return entries

    async def _is_cell_occupied_by_users(self, cell: CellCoord, user_ids: list[UserId]) -> bool:
        """Check if any user already has an entry in the cell."""
        entries = await self._eating_plan_repo.list_entries_by_cell_and_users(cell, user_ids)
        return len(entries) > 0

    async def _find_or_create_recipe_for_template(self, template_id: RecipeTemplateId, link_info: LinkInfo) -> Recipe:
        """
        Based on link_info.mode:
        - AUTO: search in [start, end] for existing recipe from template, create if not found
        - LINKED: must find existing recipe in scope (error if not found)
        - INDEPENDENT: always create new
        """
        if link_info.mode == LinkMode.INDEPENDENT:
            return await self._create_recipe_from_template(template_id)

        entries_in_scope = await self._eating_plan_repo.list_entries_in_date_range(link_info.start, link_info.end)
        matching_recipe_id: RecipeId | None = None
        for entry in entries_in_scope:
            recipe = await self._recipes_service.get_by_id(entry.recipe_id)
            if recipe and recipe.source_template_id == template_id:
                matching_recipe_id = recipe.id
                break

        if matching_recipe_id is not None:
            recipe = await self._recipes_service.get_by_id(matching_recipe_id)
            if recipe is None:
                raise RecipeNotFoundError()
            return recipe

        if link_info.mode == LinkMode.LINKED:
            raise RecipeNotFoundError()

        return await self._create_recipe_from_template(template_id)

    async def _create_recipe_from_template(self, template_id: RecipeTemplateId) -> Recipe:
        """Create a new recipe from a template."""
        template = await self._recipe_templates_repo.get_by_id(template_id)
        if template is None:
            raise RecipeTemplateNotFoundError()

        recipe = Recipe(
            id=RecipeId(),
            source_template_id=template.id,
            name=template.name,
            notes=template.notes,
            ingredients=[
                RecipeIngredient(product_id=ingredient.product_id, amount=ingredient.amount)
                for ingredient in template.ingredients
            ],
            eat_fresh_only=template.eat_fresh_only,
            overnight_cook=template.overnight_cook,
        )
        return await self._recipes_service.create_recipe(recipe)

    async def _move_entries_to_cell(self, entries: list[EatingPlanEntry], cell: CellCoord) -> list[EatingPlanEntry]:
        """Helper to update date/slot for a list of entries."""
        updated_entries = [entry.model_copy(update={"date": cell.date, "slot_id": cell.slot_id}) for entry in entries]
        await self._eating_plan_repo.replace_entries(updated_entries)
        return updated_entries

    async def _create_entries_for_participants(
        self,
        participants: list[ParticipantPortion],
        meal_date: date,
        slot_id: MealSlotId,
        recipe_id: RecipeId,
        default_portion: Decimal,
    ) -> list[EatingPlanEntry]:
        """Create entries for participants with custom or default portions."""
        entries: list[EatingPlanEntry] = []
        for participant in participants:
            portion = participant.portion if participant.portion is not None else default_portion
            entry = EatingPlanEntry(
                id=EatingPlanEntryId(),
                date=meal_date,
                slot_id=slot_id,
                user_id=participant.user_id,
                recipe_id=recipe_id,
                portion=Portion(value=portion),
            )
            await self._eating_plan_repo.create(entry)
            entries.append(entry)
        return entries

    async def _resolve_recipe_from_source(
        self, source: RecipeSourceFromTemplate | RecipeSourceAdHoc, link_info: LinkInfo
    ) -> Recipe:
        """
        Resolve recipe from source based on LinkInfo strategy.
        - FROM_TEMPLATE: Use existing template logic (_find_or_create_recipe_for_template)
        - FROM_TEMPLATE with override: Create new independent recipe with overridden content
        - AD_HOC: Always create new recipe (ad-hoc recipes don't link)
        """
        if isinstance(source, RecipeSourceFromTemplate):
            # If override provided, create a new independent recipe with overridden content
            if source.recipe_content_override:
                return await self._create_recipe_from_content_override(
                    source.template_id, source.recipe_content_override
                )

            # No override - use standard template logic
            return await self._find_or_create_recipe_for_template(source.template_id, link_info)
        else:
            return await self._create_recipe_from_ad_hoc(source)

    async def _create_recipe_from_content_override(
        self, template_id: RecipeTemplateId, content: RecipeContent
    ) -> Recipe:
        """Create a new recipe from overridden template content."""
        recipe = Recipe(
            id=RecipeId(),
            source_template_id=template_id,  # Keep reference to source template
            name=content.name,
            notes=content.notes,
            ingredients=[RecipeIngredient(product_id=ing.product_id, amount=ing.amount) for ing in content.ingredients],
            eat_fresh_only=content.eat_fresh_only,
            overnight_cook=content.overnight_cook,
        )
        return await self._recipes_service.create_recipe(recipe)

    async def _create_recipe_from_ad_hoc(self, source: RecipeSourceAdHoc) -> Recipe:
        """Create a new recipe from ad-hoc source data."""
        recipe = Recipe(
            id=RecipeId(),
            source_template_id=None,
            name=source.recipe_content.name,
            notes=source.recipe_content.notes,
            ingredients=[
                RecipeIngredient(product_id=ing.product_id, amount=ing.amount)
                for ing in source.recipe_content.ingredients
            ],
            eat_fresh_only=source.recipe_content.eat_fresh_only,
            overnight_cook=source.recipe_content.overnight_cook,
        )
        return await self._recipes_service.create_recipe(recipe)

    async def _get_allowed_slot_ids_from_source(
        self, source: RecipeSourceFromTemplate | RecipeSourceAdHoc
    ) -> list[MealSlotId]:
        """Extract allowed_slot_ids from source."""
        if isinstance(source, RecipeSourceFromTemplate):
            # Use override if provided
            if source.recipe_content_override:
                return source.recipe_content_override.allowed_slot_ids

            template = await self._recipe_templates_repo.get_by_id(source.template_id)
            if template is None:
                raise RecipeTemplateNotFoundError()
            return template.allowed_slot_ids
        else:
            return source.recipe_content.allowed_slot_ids


__all__ = ["EatingPlanService"]
