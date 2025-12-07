from __future__ import annotations

from foodapp.features.meal_slots.service import MealSlotsService
from foodapp.features.recipe_templates.commands import (
    CreateRecipeTemplateCommand,
    UpdateRecipeTemplateCommand,
)
from foodapp.features.recipe_templates.domain import (
    RecipeTemplate,
    RecipeTemplateId,
)
from foodapp.features.recipe_templates.exceptions import (
    DuplicateRecipeTemplateNameError,
    RecipeTemplateNotFoundError,
)
from foodapp.features.recipe_templates.image import RecipeTemplateImageProcessor
from foodapp.features.recipe_templates.repository import RecipeTemplateRepository


class RecipeTemplatesService:
    def __init__(self, repository: RecipeTemplateRepository, meal_slots_service: MealSlotsService) -> None:
        self._repository = repository
        self._meal_slots_service = meal_slots_service
        self._image_processor = RecipeTemplateImageProcessor()

    async def get_by_id(self, template_id: RecipeTemplateId) -> RecipeTemplate | None:
        return await self._repository.get_by_id(template_id)

    async def create(self, cmd: CreateRecipeTemplateCommand) -> RecipeTemplate:
        await self._ensure_unique_name(cmd.name)

        allowed_slots = cmd.allowed_slot_ids
        if not allowed_slots:
            allowed_slots = [slot.id for slot in await self._meal_slots_service.get_all()]

        processed_image = self._image_processor.process(cmd.image) if cmd.image else None

        template = RecipeTemplate(
            id=RecipeTemplateId(),
            name=cmd.name,
            notes=cmd.notes,
            allowed_slot_ids=allowed_slots,
            ingredients=cmd.ingredients,
            image=processed_image,
            eat_fresh_only=cmd.eat_fresh_only,
            overnight_cook=cmd.overnight_cook,
        )
        await self._repository.create(template)
        created = await self._repository.get_by_id(template.id)
        return created or template

    async def update(self, cmd: UpdateRecipeTemplateCommand) -> RecipeTemplate:
        existing = await self._repository.get_by_id(cmd.template_id)
        if existing is None:
            raise RecipeTemplateNotFoundError()

        name = existing.name
        if "name" in cmd.model_fields_set and cmd.name is not None:
            if cmd.name != existing.name:
                await self._ensure_unique_name(cmd.name, exclude_template_id=existing.id)
            name = cmd.name

        notes = cmd.notes if "notes" in cmd.model_fields_set else existing.notes

        allowed_slot_ids = existing.allowed_slot_ids
        if "allowed_slot_ids" in cmd.model_fields_set and cmd.allowed_slot_ids is not None:
            allowed_slot_ids = cmd.allowed_slot_ids

        ingredients = existing.ingredients
        if "ingredients" in cmd.model_fields_set and cmd.ingredients is not None:
            ingredients = cmd.ingredients

        image = existing.image
        if "image" in cmd.model_fields_set:
            # image was explicitly set - either replace or remove
            image = self._image_processor.process(cmd.image) if cmd.image else None

        updated_template = RecipeTemplate(
            id=existing.id,
            name=name,
            notes=notes,
            allowed_slot_ids=allowed_slot_ids,
            ingredients=ingredients,
            image=image,
            eat_fresh_only=cmd.eat_fresh_only if "eat_fresh_only" in cmd.model_fields_set else existing.eat_fresh_only,
            overnight_cook=cmd.overnight_cook if "overnight_cook" in cmd.model_fields_set else existing.overnight_cook,
        )
        await self._repository.update(updated_template)
        refreshed = await self._repository.get_by_id(existing.id)
        return refreshed or updated_template

    async def delete(self, template_id: RecipeTemplateId) -> None:
        existing = await self._repository.get_by_id(template_id)
        if existing is None:
            raise RecipeTemplateNotFoundError()
        await self._repository.delete(template_id)

    async def _ensure_unique_name(
        self,
        name: str,
        *,
        exclude_template_id: RecipeTemplateId | None = None,
    ) -> None:
        existing = await self._repository.get_by_name(name)
        if existing is None:
            return
        if exclude_template_id is not None and existing.id == exclude_template_id:
            return
        raise DuplicateRecipeTemplateNameError()


__all__ = ["RecipeTemplatesService"]
