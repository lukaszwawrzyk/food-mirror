from __future__ import annotations

from foodapp.core.base_model import BaseModel
from foodapp.core.image_models import ImageView
from foodapp.core.query_models import Paginated
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.domain import Nutrients
from foodapp.features.products.views import ProductView
from foodapp.features.recipe_templates.domain import (
    RecipeTemplateId,
)
from foodapp.features.units.domain import ProductAmount


class RecipeTemplateListItemView(BaseModel):
    template_id: RecipeTemplateId
    name: str
    notes: str | None = None
    nutrients_per_portion: Nutrients
    allowed_slot_ids: list[MealSlotId]
    thumbnail: ImageView | None = None
    cookidoo_name: str | None = None
    overnight_cook: bool = False
    average_cook_duration_sec: int | None = None


class RecipeTemplateIngredientView(BaseModel):
    product: ProductView
    amount: ProductAmount


class RecipeTemplateDetailView(BaseModel):
    template_id: RecipeTemplateId
    name: str
    notes: str | None = None
    allowed_slot_ids: list[MealSlotId]
    ingredients: list[RecipeTemplateIngredientView]
    thumbnail: ImageView | None = None
    full: ImageView | None = None
    cookidoo_name: str | None = None
    eat_fresh_only: bool
    overnight_cook: bool
    average_cook_duration_sec: int | None = None


class RecipeTemplateSearchResult(Paginated[RecipeTemplateListItemView]):
    pass


__all__ = [
    "RecipeTemplateDetailView",
    "RecipeTemplateIngredientView",
    "RecipeTemplateListItemView",
    "RecipeTemplateSearchResult",
]
