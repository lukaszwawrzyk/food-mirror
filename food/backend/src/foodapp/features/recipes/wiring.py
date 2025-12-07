from __future__ import annotations

from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipes.recipe_view_repository import RecipeViewRepository
from foodapp.features.recipes.repository import RecipesRepository
from foodapp.features.recipes.service import RecipesService
from sqlalchemy.ext.asyncio import AsyncSession


class RecipesApi:
    def __init__(self, session: AsyncSession, products_api: ProductsApi) -> None:
        repository = RecipesRepository(session)

        self.repository = repository
        self.service = RecipesService(repository)
        self.view_repository = RecipeViewRepository(
            session=session,
            product_view_repo=products_api.product_view_repository,
        )


__all__ = ["RecipesApi"]
