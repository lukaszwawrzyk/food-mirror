from __future__ import annotations

from decimal import Decimal
from typing import Optional

from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.domain import ProductId
from foodapp.features.recipe_templates.domain import (
    RecipeTemplate,
    RecipeTemplateId,
    RecipeTemplateImage,
    RecipeTemplateIngredient,
)
from foodapp.features.recipe_templates.exceptions import DuplicateRecipeTemplateNameError
from foodapp.features.recipe_templates.rows import (
    RecipeTemplateAllowedSlotRow,
    RecipeTemplateIngredientRow,
    RecipeTemplateRow,
)
from foodapp.features.units.domain import ProductAmount, ProductUnit, UnitTypeId
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession


class RecipeTemplateRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, template_id: RecipeTemplateId) -> Optional[RecipeTemplate]:
        stmt = select(RecipeTemplateRow).where(RecipeTemplateRow.id == template_id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return await self._wrap_row(row)

    async def get_by_name(self, name: str) -> Optional[RecipeTemplate]:
        normalized_name = self._normalize_name(name)
        stmt = select(RecipeTemplateRow).where(RecipeTemplateRow.normalized_name == normalized_name)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return None
        return await self._wrap_row(row)

    async def create(self, template: RecipeTemplate) -> None:
        normalized_name = self._normalize_name(template.name)
        row = RecipeTemplateRow(
            id=template.id.uuid,
            name=template.name,
            normalized_name=normalized_name,
            notes=template.notes,
            thumbnail_base64=template.image.thumbnail_base64 if template.image else None,
            thumbnail_mime_type=template.image.thumbnail_mime_type if template.image else None,
            full_base64=template.image.full_base64 if template.image else None,
            full_mime_type=template.image.full_mime_type if template.image else None,
            eat_fresh_only=template.eat_fresh_only,
            overnight_cook=template.overnight_cook,
        )
        self._session.add(row)
        try:
            await self._session.flush()
        except IntegrityError as exc:
            raise DuplicateRecipeTemplateNameError() from exc

        await self._replace_allowed_slots(template.id, template.allowed_slot_ids)
        await self._replace_ingredients(template.id, template.ingredients)

    async def update(self, template: RecipeTemplate) -> None:
        stmt = select(RecipeTemplateRow).where(RecipeTemplateRow.id == template.id.uuid)
        row = (await self._session.execute(stmt)).scalar_one_or_none()
        if row is None:
            return

        row.name = template.name
        row.normalized_name = self._normalize_name(template.name)
        row.notes = template.notes
        row.thumbnail_base64 = template.image.thumbnail_base64 if template.image else None
        row.thumbnail_mime_type = template.image.thumbnail_mime_type if template.image else None
        row.full_base64 = template.image.full_base64 if template.image else None
        row.full_mime_type = template.image.full_mime_type if template.image else None
        row.eat_fresh_only = template.eat_fresh_only
        row.overnight_cook = template.overnight_cook
        try:
            await self._session.flush()
        except IntegrityError as exc:
            raise DuplicateRecipeTemplateNameError() from exc

        await self._replace_allowed_slots(template.id, template.allowed_slot_ids)
        await self._replace_ingredients(template.id, template.ingredients)

    async def delete(self, template_id: RecipeTemplateId) -> None:
        await self._session.execute(
            delete(RecipeTemplateAllowedSlotRow).where(
                RecipeTemplateAllowedSlotRow.recipe_template_id == template_id.uuid
            )
        )
        await self._session.execute(
            delete(RecipeTemplateIngredientRow).where(
                RecipeTemplateIngredientRow.recipe_template_id == template_id.uuid
            )
        )
        await self._session.execute(delete(RecipeTemplateRow).where(RecipeTemplateRow.id == template_id.uuid))

    async def _wrap_row(self, row: RecipeTemplateRow) -> RecipeTemplate:
        allowed_stmt = select(RecipeTemplateAllowedSlotRow.slot_id).where(
            RecipeTemplateAllowedSlotRow.recipe_template_id == row.id
        )
        allowed = (await self._session.execute(allowed_stmt)).scalars().all()
        ingredients_stmt = (
            select(RecipeTemplateIngredientRow)
            .where(RecipeTemplateIngredientRow.recipe_template_id == row.id)
            .order_by(RecipeTemplateIngredientRow.position.asc())
        )
        ingredient_rows = (await self._session.execute(ingredients_stmt)).scalars().all()
        ingredients = [
            RecipeTemplateIngredient(
                product_id=ProductId(ingredient_row.product_id),
                amount=ProductAmount(
                    quantity=Decimal(ingredient_row.quantity),
                    unit=ProductUnit(
                        unit_type_id=UnitTypeId(ingredient_row.unit_type_id) if ingredient_row.unit_type_id else None,
                        grams_per_unit=Decimal(ingredient_row.grams_per_unit),
                    ),
                ),
            )
            for ingredient_row in ingredient_rows
        ]
        image = None
        if row.thumbnail_base64 and row.thumbnail_mime_type and row.full_base64 and row.full_mime_type:
            image = RecipeTemplateImage(
                thumbnail_base64=row.thumbnail_base64,
                thumbnail_mime_type=row.thumbnail_mime_type,
                full_base64=row.full_base64,
                full_mime_type=row.full_mime_type,
            )

        return RecipeTemplate(
            id=RecipeTemplateId(row.id),
            name=row.name,
            notes=row.notes,
            allowed_slot_ids=[MealSlotId(slot_id) for slot_id in allowed],
            ingredients=ingredients,
            image=image,
            eat_fresh_only=row.eat_fresh_only,
            overnight_cook=row.overnight_cook,
        )

    async def _replace_allowed_slots(self, template_id: RecipeTemplateId, slots: list[MealSlotId]) -> None:
        await self._session.execute(
            delete(RecipeTemplateAllowedSlotRow).where(
                RecipeTemplateAllowedSlotRow.recipe_template_id == template_id.uuid
            )
        )
        for slot_id in slots:
            self._session.add(
                RecipeTemplateAllowedSlotRow(
                    recipe_template_id=template_id.uuid,
                    slot_id=slot_id.uuid,
                )
            )
        if slots:
            await self._session.flush()

    async def _replace_ingredients(
        self, template_id: RecipeTemplateId, ingredients: list[RecipeTemplateIngredient]
    ) -> None:
        await self._session.execute(
            delete(RecipeTemplateIngredientRow).where(
                RecipeTemplateIngredientRow.recipe_template_id == template_id.uuid
            )
        )
        quantize_ctx = Decimal("0.01")
        for position, ingredient in enumerate(ingredients, start=1):
            amount = ingredient.amount
            unit_type = amount.unit.unit_type_id.uuid if amount.unit.unit_type_id else None
            self._session.add(
                RecipeTemplateIngredientRow(
                    recipe_template_id=template_id.uuid,
                    position=position,
                    product_id=ingredient.product_id.uuid,
                    quantity=amount.quantity.quantize(quantize_ctx),
                    unit_type_id=unit_type,
                    grams_per_unit=amount.unit.grams_per_unit.quantize(quantize_ctx),
                )
            )
        if ingredients:
            await self._session.flush()

    @staticmethod
    def _normalize_name(name: str) -> str:
        return " ".join(name.lower().strip().split())


__all__ = ["RecipeTemplateRepository"]
