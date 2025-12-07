import os
from collections.abc import AsyncGenerator
from functools import lru_cache

from fastapi import Depends
from foodapp.core.settings import Settings, get_app_settings
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


def get_engine(database_url: str):
    if os.environ.get("PYTEST_CURRENT_TEST"):
        # In tests: always create a new engine to avoid event loop issues
        return create_async_engine(database_url, future=True)
    else:
        # In production: cache engine per database_url
        return _get_engine_cached(database_url)


@lru_cache
def _get_engine_cached(database_url: str):
    return create_async_engine(database_url, future=True)


def get_session_maker(settings: Settings) -> async_sessionmaker[AsyncSession]:
    """Create a session maker with standard configuration."""
    engine = get_engine(settings.DATABASE_URL)
    return async_sessionmaker(
        engine,
        expire_on_commit=False,
        class_=AsyncSession,
    )


async def get_session(settings=Depends(get_app_settings)) -> AsyncGenerator[AsyncSession, None]:
    """Dependency that yields a database session using application settings."""
    sessionmaker = get_session_maker(settings)
    async with sessionmaker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
