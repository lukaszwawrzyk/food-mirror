from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.recipe_templates.commands import (
    CreateRecipeTemplateCommand,
    UpdateRecipeTemplateCommand,
)
from foodapp.features.recipe_templates.domain import (
    RawImageInput,
    RecipeTemplateIngredient,
)
from pydantic import Field, field_validator


def _normalize_name(value: str) -> str:
    return " ".join(value.strip().split())


class RecipeTemplateImageRequest(BaseModel):
    data_base64: str
    mime_type: str

    def to_raw_input(self) -> RawImageInput:
        return RawImageInput(
            data_base64=self.data_base64,
            mime_type=self.mime_type,
        )


class CreateRecipeTemplateRequest(BaseModel):
    name: str = Field(min_length=1)
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId] = Field(default_factory=list)
    ingredients: list[RecipeTemplateIngredient] = Field(default_factory=list)
    image: RecipeTemplateImageRequest | None = None
    cookidoo_name: str | None = None
    eat_fresh_only: bool = False
    overnight_cook: bool = False

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _normalize_name(value)

    def to_command(self) -> CreateRecipeTemplateCommand:
        raw_image = self.image.to_raw_input() if self.image else None
        return CreateRecipeTemplateCommand(
            name=self.name,
            notes=self.notes,
            allowed_slot_ids=self.allowed_slot_ids,
            ingredients=self.ingredients,
            image=raw_image,
            cookidoo_name=self.cookidoo_name,
            eat_fresh_only=self.eat_fresh_only,
            overnight_cook=self.overnight_cook,
        )


class UpdateRecipeTemplateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    notes: Optional[str] = None
    allowed_slot_ids: Optional[list[MealSlotId]] = None
    ingredients: Optional[list[RecipeTemplateIngredient]] = None
    image: Optional[RecipeTemplateImageRequest] = None
    cookidoo_name: Optional[str] = None
    eat_fresh_only: Optional[bool] = None
    overnight_cook: Optional[bool] = None

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return _normalize_name(value)

    def to_command(self, template_id) -> UpdateRecipeTemplateCommand:
        fields: dict[str, object] = {"template_id": template_id}
        if "name" in self.model_fields_set:
            fields["name"] = self.name
        if "notes" in self.model_fields_set:
            fields["notes"] = self.notes
        if "allowed_slot_ids" in self.model_fields_set:
            fields["allowed_slot_ids"] = self.allowed_slot_ids
        if "ingredients" in self.model_fields_set:
            fields["ingredients"] = self.ingredients
        if "image" in self.model_fields_set:
            fields["image"] = self.image.to_raw_input() if self.image else None
        if "cookidoo_name" in self.model_fields_set:
            fields["cookidoo_name"] = self.cookidoo_name
        if "eat_fresh_only" in self.model_fields_set:
            fields["eat_fresh_only"] = self.eat_fresh_only
        if "overnight_cook" in self.model_fields_set:
            fields["overnight_cook"] = self.overnight_cook
        return UpdateRecipeTemplateCommand(**fields)


__all__ = [
    "CreateRecipeTemplateRequest",
    "UpdateRecipeTemplateRequest",
]
