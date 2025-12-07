from __future__ import annotations

from typing import Annotated, Optional

from fastapi import Depends, Header
from foodapp.core.clock import Clock, get_clock
from foodapp.core.db import get_session
from foodapp.core.settings import Settings, get_app_settings
from foodapp.features.users.config import UserAuthConfig
from foodapp.features.users.domain import AuthenticatedUserContext, User
from foodapp.features.users.manager import UserManager
from foodapp.features.users.repository import (
    ApiTokenRepository,
    FastapiUserDatabase,
    UserRepository,
    UserSessionRepository,
)
from foodapp.features.users.service import UserService
from foodapp.features.users.tokens import AccessTokenService
from sqlalchemy.ext.asyncio import AsyncSession


async def get_user_service(
    session: AsyncSession = Depends(get_session),
    settings: Settings = Depends(get_app_settings),
    clock: Clock = Depends(get_clock),
) -> UserService:
    user_db = FastapiUserDatabase(session)
    config = UserAuthConfig(
        secret_key=settings.AUTH_SECRET_KEY,
        access_token_expires_in=settings.ACCESS_TOKEN_EXPIRES_IN,
        refresh_token_expires_in=settings.REFRESH_TOKEN_EXPIRES_IN,
        access_token_audience=[settings.ACCESS_TOKEN_AUDIENCE],
        password_min_length=settings.MIN_PASSWORD_LENGTH,
    )
    user_manager = UserManager(user_db, config)
    token_service = AccessTokenService(config=config, clock=clock)
    return UserService(
        user_manager=user_manager,
        user_repository=UserRepository(session),
        user_session_repository=UserSessionRepository(session),
        api_token_repository=ApiTokenRepository(session),
        token_service=token_service,
        config=config,
        clock=clock,
    )


UserServiceDep = Annotated[UserService, Depends(get_user_service)]


async def get_current_user_context(
    service: UserServiceDep,
    authorization: Annotated[Optional[str], Header(alias="Authorization")] = None,
) -> AuthenticatedUserContext:
    return await service.validate_auth_header(authorization)


async def get_current_user(
    context: Annotated[AuthenticatedUserContext, Depends(get_current_user_context)],
    service: UserServiceDep,
) -> User:
    return await service.get_profile(context.user)


__all__ = [
    "UserServiceDep",
    "get_current_user",
    "get_current_user_context",
    "get_user_service",
]
