import asyncio
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from foodapp.alembic.workspace import alembic_workspace, derive_sync_url, override_database_url
from foodapp.core.clock import Clock
from foodapp.core.db import get_session_maker
from foodapp.core.errors.exception_handler import register_exception_handlers
from foodapp.core.logging import get_logger, setup_logging
from foodapp.core.settings import Settings
from foodapp.features.cookidoo.api import router as cookidoo_router
from foodapp.features.cooking_plan.api import router as cooking_plan_router
from foodapp.features.cooking_sessions.api import router as cooking_sessions_router
from foodapp.features.eating_plan_integration.api import router as eating_plan_router
from foodapp.features.meal_slots.api import router as meal_slots_router
from foodapp.features.products.api import router as products_router
from foodapp.features.recipe_template_integration.api import router as recipe_templates_router
from foodapp.features.recipes.api import router as recipes_router
from foodapp.features.shopping.api import router as shopping_router
from foodapp.features.shops.api import router as shops_router
from foodapp.features.storage_locations.api import router as storage_locations_router
from foodapp.features.units.api import router as units_router
from foodapp.features.users.api import router as users_router


def create_app(settings: Settings) -> FastAPI:
    script_dir = Path(__file__).resolve().parent.parent / "alembic"

    async def upgrade_database() -> None:
        sync_url = derive_sync_url(settings.DATABASE_URL)

        def run_upgrade() -> None:
            with alembic_workspace(script_dir) as workspace, override_database_url(sync_url):
                command.upgrade(workspace.config, "head")

        await asyncio.to_thread(run_upgrade)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        session_maker = get_session_maker(settings)

        max_retries = 10
        base_delay = 0.5

        for attempt in range(max_retries):
            try:
                await upgrade_database()
                break
            except Exception:
                if attempt == max_retries - 1:
                    raise
                delay = base_delay * (2**attempt)
                await asyncio.sleep(delay)

        app.state.session_maker = session_maker
        app.state.clock = Clock()
        yield

    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description=settings.DESCRIPTION,
        lifespan=lifespan if not settings.OPENAPI_MODE else None,
        redirect_slashes=True,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(users_router, prefix="/api")
    app.include_router(products_router, prefix="/api/products", tags=["products"])
    app.include_router(meal_slots_router, prefix="/api/meal-slots", tags=["meal_slots"])
    app.include_router(recipe_templates_router, prefix="/api/recipe-templates", tags=["recipe_templates"])
    app.include_router(recipes_router, prefix="/api/recipes", tags=["recipes"])
    app.include_router(eating_plan_router, prefix="/api/eating-plan", tags=["eating_plan"])
    app.include_router(cooking_plan_router, prefix="/api/cooking-plan", tags=["cooking_plan"])
    app.include_router(cooking_sessions_router, prefix="/api/cooking-sessions", tags=["cooking_sessions"])
    app.include_router(shopping_router, prefix="/api/shopping", tags=["shopping"])
    app.include_router(shops_router, prefix="/api/shops", tags=["shops"])
    app.include_router(storage_locations_router, prefix="/api/storage-locations", tags=["storage_locations"])
    app.include_router(units_router, prefix="/api/units", tags=["units"])
    app.include_router(cookidoo_router, prefix="/api/cookidoo", tags=["cookidoo"])

    @app.get("/api/health")
    async def health_check():
        return {"status": "healthy"}

    register_exception_handlers(app)
    app.state.settings = settings

    setup_logging(settings)
    logger = get_logger(__name__)
    logger.info(f"Started app in mode: {settings.ENV}")

    return app
