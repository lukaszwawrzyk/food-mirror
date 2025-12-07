from __future__ import annotations

from foodapp.features.cookidoo.wiring import CookidooApi
from foodapp.features.products.wiring import ProductsApi
from foodapp.features.recipe_template_integration.service import RecipeTemplateIntegrationService
from foodapp.features.recipe_template_integration.view_repository import RecipeTemplateViewRepository
from foodapp.features.recipe_templates.wiring import RecipeTemplatesApi
from sqlalchemy.ext.asyncio import AsyncSession


class RecipeTemplateIntegrationApi:
    def __init__(
        self,
        session: AsyncSession,
        recipe_templates_api: RecipeTemplatesApi,
        cookidoo_api: CookidooApi,
        products_api: ProductsApi,
    ) -> None:
        self.service = RecipeTemplateIntegrationService(recipe_templates_api.service, cookidoo_api.service)
        self.view_repository = RecipeTemplateViewRepository(
            session=session,
            cookidoo_mapping_repo=cookidoo_api.mapping_repository,
            product_view_repo=products_api.product_view_repository,
        )


__all__ = ["RecipeTemplateIntegrationApi"]
