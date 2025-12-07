from __future__ import annotations

import os
from logging.config import fileConfig

from alembic import context
from alembic.config import Config
from foodapp.core.settings import Settings
from foodapp.features.cookidoo.rows import CookidooRecipeMappingRow  # noqa
from foodapp.features.cooking_sessions.rows import CookingSessionRow  # noqa
from foodapp.features.eating_plan.rows import EatingPlanEntryRow  # noqa
from foodapp.features.meal_slots.rows import MealSlotRow  # noqa
from foodapp.features.product_categories.rows import ProductCategoryRow  # noqa
from foodapp.features.products.repositories.rows import ProductRow  # noqa
from foodapp.features.recipe_templates.rows import (  # noqa
    RecipeTemplateAllowedSlotRow,
    RecipeTemplateIngredientRow,
    RecipeTemplateRow,
)
from foodapp.features.recipes.rows import RecipeIngredientRow, RecipeRow  # noqa
from foodapp.features.shopping.rows import ShoppingListItemChangeRow, ShoppingListRow  # noqa
from foodapp.features.shops.repository import ShopRow  # noqa
from foodapp.features.units.rows import UnitTypeRow  # noqa
from foodapp.features.users.repository import UserRow, UserSessionRow  # noqa
from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel

target_metadata = SQLModel.metadata


def get_database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if url is None:
        settings = Settings()
        url = settings.DATABASE_URL

    return url.replace("postgresql+asyncpg://", "postgresql://")


def run_migrations_offline() -> None:
    config = Config()

    if config.config_file_name is not None:
        fileConfig(config.config_file_name)

    context.configure(
        config=config,
        url=get_database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    alembic_config = context.config

    configuration = alembic_config.get_section(alembic_config.config_ini_section) or {}
    configuration["sqlalchemy.url"] = get_database_url()

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)

        with context.begin_transaction():
            context.run_migrations()


if os.environ.get("BAZEL_IMPORT_CHECK") != "1":
    if context.is_offline_mode():
        run_migrations_offline()
    else:
        run_migrations_online()
