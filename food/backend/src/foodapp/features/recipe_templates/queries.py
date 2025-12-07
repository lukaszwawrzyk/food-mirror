from __future__ import annotations

from enum import Enum

from foodapp.core.base_model import BaseModel
from foodapp.core.query_models import PaginationQuery, SortingQuery
from foodapp.features.meal_slots.domain import MealSlotId
from foodapp.features.products.domain import ProductId
from pydantic import Field


class TemplateSortingField(str, Enum):
    NAME = "name"
    LAST_EATEN = "last_eaten"


class SearchRecipeTemplatesQuery(BaseModel):
    name: str | None = None
    ingredient_product_ids: list[ProductId] = Field(default_factory=list)
    allowed_slot_id: MealSlotId | None = None
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: SortingQuery[TemplateSortingField] | None = None


__all__ = ["SearchRecipeTemplatesQuery", "TemplateSortingField"]
