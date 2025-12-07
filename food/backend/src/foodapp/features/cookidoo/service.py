from __future__ import annotations

import os
from collections import defaultdict
from datetime import date

from foodapp.features.cookidoo.client import CookidooClient, normalize_cookidoo_name
from foodapp.features.cookidoo.domain import CookidooRecipeMapping, CookidooSyncResult
from foodapp.features.cookidoo.exceptions import CookidooRecipeNotFoundError
from foodapp.features.cookidoo.repository import CookidooMappingRepository
from foodapp.features.eating_plan.repository import EatingPlanRepository
from foodapp.features.recipe_templates.domain import RecipeTemplateId
from foodapp.features.recipes.domain import RecipeId
from foodapp.features.recipes.repository import RecipesRepository


class CookidooService:
    """Service for managing Cookidoo integrations."""

    def __init__(
        self,
        mapping_repository: CookidooMappingRepository,
        eating_plan_repository: EatingPlanRepository,
        recipes_repository: RecipesRepository,
    ) -> None:
        self._mapping_repo = mapping_repository
        self._eating_plan_repo = eating_plan_repository
        self._recipes_repo = recipes_repository

    async def sync_for_date_range(self, start_date: date, end_date: date) -> CookidooSyncResult:
        """Sync recipes to Cookidoo for the given date range.

        Idempotent - checks Cookidoo calendar directly to avoid duplicates.
        """
        email = os.getenv("COOKIDOO_EMAIL")
        password = os.getenv("COOKIDOO_PASSWORD")
        if not email or not password:
            raise ValueError("COOKIDOO_EMAIL and COOKIDOO_PASSWORD environment variables must be set")

        empty_result = CookidooSyncResult(synced_count=0, already_synced_count=0, not_found_recipes=[])

        # Get eating plan entries for date range
        entries = await self._eating_plan_repo.list_entries_in_range(start_date, end_date)
        if not entries:
            return empty_result

        # Get unique recipe IDs and map to template IDs
        recipe_ids = list({entry.recipe_id for entry in entries})
        recipes: dict[RecipeId, RecipeTemplateId] = {}
        for recipe_id in recipe_ids:
            recipe = await self._recipes_repo.get_by_id(recipe_id)
            if recipe and recipe.source_template_id:
                recipes[recipe_id] = recipe.source_template_id

        if not recipes:
            return empty_result

        # Get cookidoo mappings for these templates
        template_ids = list(recipes.values())
        mappings = await self._mapping_repo.get_by_template_ids(template_ids)
        if not mappings:
            return empty_result

        # Group entries by date and template
        entries_by_date_template: dict[date, dict[RecipeTemplateId, list[RecipeId]]] = defaultdict(
            lambda: defaultdict(list)
        )
        for entry in entries:
            template_id = recipes.get(entry.recipe_id)
            if template_id and template_id in mappings:
                entries_by_date_template[entry.date][template_id].append(entry.recipe_id)

        synced_count = 0
        already_synced_count = 0
        not_found_recipes: list[str] = []

        async with CookidooClient.create(email, password) as client:
            for sync_date, templates_dict in entries_by_date_template.items():
                # Get what's already in Cookidoo calendar for this date
                scheduled_in_cookidoo = await client.get_scheduled_recipes(sync_date)

                for template_id in templates_dict:
                    mapping = mappings[template_id]
                    cookidoo_name = mapping.cookidoo_name
                    normalized_name = normalize_cookidoo_name(cookidoo_name)

                    # Check if already in Cookidoo calendar
                    if normalized_name in scheduled_in_cookidoo:
                        already_synced_count += 1
                        continue

                    # Find recipe ID in Cookidoo
                    cookidoo_recipe_id = client.find_recipe_by_name(cookidoo_name)
                    if cookidoo_recipe_id is None:
                        not_found_recipes.append(cookidoo_name)
                        continue

                    # Add to Cookidoo calendar
                    await client.add_recipes_to_schedule([cookidoo_recipe_id], sync_date)
                    synced_count += 1

        return CookidooSyncResult(
            synced_count=synced_count,
            already_synced_count=already_synced_count,
            not_found_recipes=not_found_recipes,
        )

    async def set_mapping(self, recipe_template_id: RecipeTemplateId, cookidoo_name: str) -> None:
        """Set or update a Cookidoo mapping for a recipe template.

        Validates the recipe exists in Cookidoo if credentials are configured.
        """
        email = os.getenv("COOKIDOO_EMAIL")
        password = os.getenv("COOKIDOO_PASSWORD")
        if email and password:
            async with CookidooClient.create(email, password) as client:
                if not client.find_recipe_by_name(cookidoo_name):
                    raise CookidooRecipeNotFoundError(cookidoo_name)

        mapping = CookidooRecipeMapping(
            recipe_template_id=recipe_template_id,
            cookidoo_name=cookidoo_name,
        )
        await self._mapping_repo.upsert(mapping)

    async def remove_mapping(self, recipe_template_id: RecipeTemplateId) -> None:
        """Remove a Cookidoo mapping for a recipe template."""
        await self._mapping_repo.delete(recipe_template_id)

    async def get_mappings_for_templates(self, template_ids: list[RecipeTemplateId]) -> dict[RecipeTemplateId, str]:
        """Get Cookidoo mappings for a list of template IDs."""
        mappings = await self._mapping_repo.get_by_template_ids(template_ids)
        return {tid: mapping.cookidoo_name for tid, mapping in mappings.items()}


__all__ = ["CookidooService"]
