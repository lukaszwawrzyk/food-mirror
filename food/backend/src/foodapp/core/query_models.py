from __future__ import annotations

from enum import Enum

from foodapp.core.base_model import BaseModel
from pydantic import Field


class SortingOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"


class PaginationQuery(BaseModel):
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=50, ge=1, le=1000)


class Pagination(BaseModel):
    page: int
    page_size: int
    total: int


class SortingQuery[T](BaseModel):
    by: T
    order: SortingOrder = SortingOrder.ASC


class Paginated[T](BaseModel):
    items: list[T]
    pagination: Pagination


__all__ = [
    "Paginated",
    "Pagination",
    "PaginationQuery",
    "SortingOrder",
    "SortingQuery",
]
