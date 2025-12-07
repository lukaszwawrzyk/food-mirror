from __future__ import annotations

from foodapp.features.product_categories.repository import ProductCategoryRepository
from foodapp.features.product_categories.service import ProductCategoriesService
from sqlalchemy.ext.asyncio import AsyncSession


class ProductCategoriesApi:
    def __init__(self, session: AsyncSession) -> None:
        self.repository = ProductCategoryRepository(session)
        self.service = ProductCategoriesService(self.repository)


__all__ = ["ProductCategoriesApi"]
