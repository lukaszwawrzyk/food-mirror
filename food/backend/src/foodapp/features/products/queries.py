from __future__ import annotations

from enum import Enum
from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.query_models import PaginationQuery, SortingOrder, SortingQuery
from foodapp.features.products.domain import ProductCategoryId
from pydantic import Field


class ProductCategorySortBy(str, Enum):
    NAME = "name"


class ProductSortBy(str, Enum):
    NAME = "name"
    KCAL = "kcal"
    PROTEIN = "protein"
    FAT = "fat"
    CARBS = "carbs"


class ListProductCategoriesQuery(BaseModel):
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: SortingQuery[ProductCategorySortBy] = Field(
        default_factory=lambda: SortingQuery(by=ProductCategorySortBy.NAME, order=SortingOrder.ASC)
    )
    query: Optional[str] = None
    with_counts: bool = True


class ListProductsQuery(BaseModel):
    pagination: PaginationQuery = Field(default_factory=PaginationQuery)
    sorting: SortingQuery[ProductSortBy] = Field(
        default_factory=lambda: SortingQuery(by=ProductSortBy.NAME, order=SortingOrder.ASC)
    )
    query: Optional[str] = None
    category_ids: list[ProductCategoryId] = Field(default_factory=list)
    include_archived: bool = False


__all__ = [
    "ListProductCategoriesQuery",
    "ListProductsQuery",
    "ProductCategorySortBy",
]
