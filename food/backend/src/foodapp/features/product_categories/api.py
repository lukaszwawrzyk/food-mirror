"""ProductCategories API endpoints and dependency providers."""

from __future__ import annotations

from fastapi import Depends
from foodapp.core.db import get_session
from foodapp.features.product_categories.wiring import ProductCategoriesApi
from sqlalchemy.ext.asyncio import AsyncSession


async def get_product_categories_api(session: AsyncSession = Depends(get_session)) -> ProductCategoriesApi:
    """Dependency provider for ProductCategoriesApi."""
    return ProductCategoriesApi(session)


__all__ = ["get_product_categories_api"]
