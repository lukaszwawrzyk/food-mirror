from __future__ import annotations

from foodapp.features.cookidoo.service import CookidooService
from foodapp.features.recipe_templates.commands import (
    CreateRecipeTemplateCommand,
    UpdateRecipeTemplateCommand,
)
from foodapp.features.recipe_templates.domain import RecipeTemplate, RecipeTemplateId
from foodapp.features.recipe_templates.service import RecipeTemplatesService


class RecipeTemplateIntegrationService:
    """Service that wraps recipe template operations with Cookidoo integration."""

    def __init__(
        self,
        base_service: RecipeTemplatesService,
        cookidoo_service: CookidooService,
    ) -> None:
        self._base_service = base_service
        self._cookidoo_service = cookidoo_service

    async def get_by_id(self, template_id: RecipeTemplateId) -> RecipeTemplate | None:
        """Get a recipe template by ID."""
        return await self._base_service.get_by_id(template_id)

    async def create(self, cmd: CreateRecipeTemplateCommand) -> RecipeTemplate:
        """Create a recipe template, optionally with Cookidoo mapping."""
        template = await self._base_service.create(cmd)

        if cmd.cookidoo_name:
            await self._cookidoo_service.set_mapping(template.id, cmd.cookidoo_name)

        return template

    async def update(self, cmd: UpdateRecipeTemplateCommand) -> RecipeTemplate:
        """Update a recipe template, optionally updating Cookidoo mapping."""
        template = await self._base_service.update(cmd)

        if "cookidoo_name" in cmd.model_fields_set:
            if cmd.cookidoo_name:
                await self._cookidoo_service.set_mapping(template.id, cmd.cookidoo_name)
            else:
                await self._cookidoo_service.remove_mapping(template.id)

        return template

    async def delete(self, template_id: RecipeTemplateId) -> None:
        """Delete a recipe template and its Cookidoo mapping."""
        await self._cookidoo_service.remove_mapping(template_id)
        await self._base_service.delete(template_id)


__all__ = ["RecipeTemplateIntegrationService"]
