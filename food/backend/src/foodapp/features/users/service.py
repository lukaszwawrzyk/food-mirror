from __future__ import annotations

import hashlib
import secrets
from datetime import timedelta
from typing import Optional

from fastapi_users import exceptions as user_exceptions
from fastapi_users.password import PasswordHelper
from foodapp.core.clock import Clock
from foodapp.features.users.avatar import AvatarProcessor
from foodapp.features.users.commands import (
    ChangePasswordCommand,
    LoginUserCommand,
    RefreshSessionCommand,
    RegisterUserCommand,
    UpdateProfileCommand,
)
from foodapp.features.users.config import UserAuthConfig
from foodapp.features.users.domain import (
    ApiToken,
    ApiTokenId,
    AuthenticatedUserContext,
    AuthResult,
    Avatar,
    TokenPair,
    User,
    UserId,
    UserSession,
    UserSessionId,
)
from foodapp.features.users.exceptions import (
    AccountDeletedError,
    EmailAlreadyExistsError,
    InvalidCredentialsError,
    InvalidRefreshTokenError,
    RefreshTokenExpiredError,
    SameAsOldPasswordError,
    SessionRevokedError,
    UnauthorizedError,
    WeakPasswordError,
)
from foodapp.features.users.manager import UserManager
from foodapp.features.users.repository import (
    ApiTokenRepository,
    UserCreateData,
    UserRepository,
    UserSessionRepository,
    user_row_to_domain,
)
from foodapp.features.users.tokens import AccessTokenService


class UserService:
    API_TOKEN_PREFIX = "pat_"

    def __init__(
        self,
        *,
        user_manager: UserManager,
        user_repository: UserRepository,
        user_session_repository: UserSessionRepository,
        api_token_repository: ApiTokenRepository,
        token_service: AccessTokenService,
        config: UserAuthConfig,
        clock: Clock,
    ) -> None:
        self._user_manager = user_manager
        self._user_repository = user_repository
        self._user_session_repository = user_session_repository
        self._api_token_repository = api_token_repository
        self._token_service = token_service
        self._config = config
        self._clock = clock
        self._refresh_helper = PasswordHelper()
        self._api_token_helper = PasswordHelper()
        self._avatar_processor = AvatarProcessor()

    async def list_all_users(self) -> list[User]:
        return await self._user_repository.list_all()

    async def register(self, command: RegisterUserCommand) -> AuthResult:
        normalized_email = self._normalize_email(command.email)
        display_name = command.display_name.strip()

        avatar = self._process_avatar(command.avatar)
        now = self._clock.now_utc()

        user_create = UserCreateData(
            email=normalized_email,
            password=command.password,
            display_name=display_name,
            avatar_data_base64=avatar.data_base64 if avatar else None,
            avatar_mime_type=avatar.mime_type if avatar else None,
            avatar_width=avatar.width if avatar else None,
            avatar_height=avatar.height if avatar else None,
            password_changed_at=now,
            last_login_at=now,
            created_at=now,
            updated_at=now,
        )

        try:
            user_row = await self._user_manager.create(user_create, safe=True)
        except user_exceptions.UserAlreadyExists as exc:
            raise EmailAlreadyExistsError() from exc
        except user_exceptions.InvalidPasswordException as exc:
            raise WeakPasswordError() from exc

        user = user_row_to_domain(user_row)
        user_session, tokens = await self._create_session_and_tokens(user, None)
        return AuthResult(
            tokens=tokens,
            user=user,
            user_session=user_session,
        )

    async def login(self, command: LoginUserCommand) -> AuthResult:
        normalized_email = self._normalize_email(command.email)
        user = await self._user_repository.get_by_email(normalized_email)
        if user is None:
            raise InvalidCredentialsError()

        if user.deleted_at is not None:
            raise AccountDeletedError()

        verified, updated_hash = self._user_manager.password_helper.verify_and_update(
            command.password, user.hashed_password
        )
        if not verified:
            raise InvalidCredentialsError()

        if updated_hash:
            user = user.model_copy(update={"hashed_password": updated_hash, "updated_at": self._clock.now_utc()})
            user = await self._user_repository.update(user)

        now = self._clock.now_utc()
        user = user.model_copy(update={"last_login_at": now, "updated_at": now})
        user = await self._user_repository.update(user)

        user_session, tokens = await self._create_session_and_tokens(user, command.user_agent)
        return AuthResult(
            tokens=tokens,
            user=user,
            user_session=user_session,
        )

    async def refresh(self, command: RefreshSessionCommand) -> AuthResult:
        fingerprint = self._fingerprint_token(command.refresh_token)
        user_session = await self._user_session_repository.get_by_fingerprint(fingerprint)
        if user_session is None:
            raise InvalidRefreshTokenError()

        user = await self._user_repository.get_by_id(user_session.user_id)
        if user is None:
            raise InvalidRefreshTokenError()

        if user_session.revoked_at is not None:
            raise SessionRevokedError()

        now = self._clock.now_utc()
        if user_session.refresh_expires_at <= now:
            raise RefreshTokenExpiredError()

        verified, _ = self._refresh_helper.verify_and_update(command.refresh_token, user_session.refresh_token_hash)
        if not verified:
            raise InvalidRefreshTokenError()

        await self._user_session_repository.revoke(user_session.id, now)
        await self._user_session_repository.touch_last_seen(user_session.id, now)

        new_session, tokens = await self._create_session_and_tokens(user, user_session.user_agent)
        return AuthResult(
            tokens=tokens,
            user=user,
            user_session=new_session,
        )

    async def logout(self, user_session_id: UserSessionId) -> None:
        user_session = await self._user_session_repository.get_by_id(user_session_id)
        if user_session and user_session.revoked_at is None:
            await self._user_session_repository.revoke(user_session.id, self._clock.now_utc())

    async def logout_all(self, user_id: UserId, exclude_user_session_id: Optional[UserSessionId] = None) -> None:
        await self._user_session_repository.revoke_all_for_user(
            user_id, self._clock.now_utc(), exclude_user_session_id=exclude_user_session_id
        )

    async def change_password(
        self,
        command: ChangePasswordCommand,
    ) -> None:
        user = command.user
        verified, _ = self._user_manager.password_helper.verify_and_update(
            command.current_password, user.hashed_password
        )
        if not verified:
            raise InvalidCredentialsError()

        if self._user_manager.password_helper.verify_and_update(command.new_password, user.hashed_password)[0]:
            raise SameAsOldPasswordError()

        try:
            await self._user_manager.validate_password(command.new_password, None)
        except user_exceptions.InvalidPasswordException as exc:
            raise WeakPasswordError() from exc

        new_hash = self._user_manager.password_helper.hash(command.new_password)
        now = self._clock.now_utc()
        updated_user = user.model_copy(
            update={"hashed_password": new_hash, "password_changed_at": now, "updated_at": now}
        )
        await self._user_repository.update(updated_user)
        await self.logout_all(user.id, exclude_user_session_id=command.current_session_id)

    async def get_profile(self, user: User) -> User:
        refreshed = await self._user_repository.get_by_id(user.id)
        return refreshed or user

    async def update_profile(self, user: User, command: UpdateProfileCommand) -> User:
        has_changes = False
        updated_user = user
        if command.display_name is not None:
            display_name = command.display_name.strip()
            if display_name != user.display_name:
                updated_user = updated_user.model_copy(update={"display_name": display_name})
                has_changes = True

        if command.avatar is not None:
            if command.avatar.data_base64 is None or command.avatar.mime_type is None:
                if user.avatar is not None:
                    updated_user = updated_user.model_copy(update={"avatar": None})
                    has_changes = True
            else:
                processed = self._process_avatar(
                    Avatar(
                        data_base64=command.avatar.data_base64,
                        mime_type=command.avatar.mime_type,
                        width=command.avatar.width,
                        height=command.avatar.height,
                    )
                )
                if user.avatar != processed:
                    updated_user = updated_user.model_copy(update={"avatar": processed})
                    has_changes = True

        if has_changes:
            updated_user = updated_user.model_copy(update={"updated_at": self._clock.now_utc()})
            updated_user = await self._user_repository.update(updated_user)
            return updated_user

        return user

    async def soft_delete(self, user: User) -> None:
        now = self._clock.now_utc()
        await self._user_repository.soft_delete(user.id, now)
        await self.logout_all(user.id)

    async def get_user_sessions(self, user_id: UserId) -> list[UserSession]:
        return await self._user_session_repository.get_all_for_user(user_id)

    async def delete_user_session(
        self, user_id: UserId, session_id: UserSessionId, current_session_id: UserSessionId
    ) -> None:
        user_session = await self._user_session_repository.get_by_id(session_id)
        if user_session is None:
            return
        if user_session.user_id != user_id:
            raise UnauthorizedError()
        if user_session.revoked_at is None:
            await self._user_session_repository.revoke(session_id, self._clock.now_utc())

    async def issue_api_token(self, user: User) -> tuple[str, ApiToken]:
        secret = self._generate_api_token_secret()
        token_id = ApiTokenId()
        token_value = self._format_api_token(token_id, secret)
        now = self._clock.now_utc()
        api_token = ApiToken(
            id=token_id,
            user_id=user.id,
            token_hash=self._api_token_helper.hash(secret),
            token_prefix=self._token_preview(token_value),
            issued_at=now,
            last_used_at=None,
        )
        stored = await self._api_token_repository.upsert_for_user(api_token)
        return token_value, stored

    async def get_api_token(self, user_id: UserId) -> Optional[ApiToken]:
        return await self._api_token_repository.get_by_user_id(user_id)

    async def revoke_api_token(self, user_id: UserId) -> None:
        await self._api_token_repository.delete_for_user(user_id)

    async def validate_access_token(self, token: str) -> AuthenticatedUserContext:
        payload = self._token_service.decode(token)
        user = await self._user_repository.get_by_id(payload.user_id)
        if user is None:
            raise UnauthorizedError()
        if user.deleted_at is not None:
            raise AccountDeletedError()

        user_session = await self._user_session_repository.get_by_id(payload.user_session_id)
        if user_session is None or user_session.revoked_at is not None:
            raise SessionRevokedError()
        now = self._clock.now_utc()
        if user_session.refresh_expires_at <= now:
            raise RefreshTokenExpiredError()

        await self._user_session_repository.touch_last_seen(user_session.id, now)
        user_session = user_session.model_copy(update={"last_seen_at": now})
        return AuthenticatedUserContext(
            token_kind="session",
            payload=payload,
            user=user,
            user_session=user_session,
        )

    async def validate_api_token(self, token: str) -> AuthenticatedUserContext:
        token_id, secret = self._parse_api_token(token)
        api_token = await self._api_token_repository.get_by_id(token_id)
        if api_token is None:
            raise UnauthorizedError()

        verified, updated_hash = self._api_token_helper.verify_and_update(secret, api_token.token_hash)
        if not verified:
            raise UnauthorizedError()

        if updated_hash:
            api_token = api_token.model_copy(update={"token_hash": updated_hash})
            api_token = await self._api_token_repository.upsert_for_user(api_token)

        user = await self._user_repository.get_by_id(api_token.user_id)
        if user is None:
            raise UnauthorizedError()
        if user.deleted_at is not None:
            raise AccountDeletedError()

        now = self._clock.now_utc()
        await self._api_token_repository.touch_last_used(api_token.id, now)
        api_token = api_token.model_copy(update={"last_used_at": now})

        return AuthenticatedUserContext(
            token_kind="api_token",
            payload=None,
            user=user,
            user_session=None,
            api_token=api_token,
        )

    async def validate_auth_header(self, authorization: Optional[str]) -> AuthenticatedUserContext:
        token = self._extract_bearer_token(authorization)
        if token.startswith(self.API_TOKEN_PREFIX):
            return await self.validate_api_token(token)
        return await self.validate_access_token(token)

    async def _create_session_and_tokens(self, user: User, user_agent: Optional[str]) -> tuple[UserSession, TokenPair]:
        refresh_token = self._generate_refresh_token()
        refresh_hash = self._refresh_helper.hash(refresh_token)
        refresh_fingerprint = self._fingerprint_token(refresh_token)
        issued_at = self._clock.now_utc()
        refresh_expires_at = issued_at + timedelta(seconds=self._config.refresh_token_expires_in)

        user_session = UserSession(
            id=UserSessionId(),
            user_id=user.id,
            refresh_token_hash=refresh_hash,
            refresh_token_fingerprint=refresh_fingerprint,
            issued_at=issued_at,
            refresh_expires_at=refresh_expires_at,
            revoked_at=None,
            last_seen_at=None,
            user_agent=user_agent,
        )
        user_session = await self._user_session_repository.create(user_session)

        access_token, _ = self._token_service.create(user.id, user_session.id)
        tokens = TokenPair(
            access_token=access_token,
            access_expires_in=self._config.access_token_expires_in,
            refresh_token=refresh_token,
            refresh_expires_at=refresh_expires_at,
        )
        return user_session, tokens

    def _normalize_email(self, email: str) -> str:
        return email.strip().lower()

    def _process_avatar(self, avatar: Optional[Avatar]) -> Optional[Avatar]:
        if avatar is None:
            return None
        return self._avatar_processor.process(avatar)

    def _extract_bearer_token(self, authorization: Optional[str]) -> str:
        if not authorization or not authorization.startswith("Bearer "):
            raise UnauthorizedError()
        return authorization.split(" ", 1)[1].strip()

    def _format_api_token(self, token_id: ApiTokenId, secret: str) -> str:
        return f"{self.API_TOKEN_PREFIX}{token_id.uuid}.{secret}"

    def _parse_api_token(self, token: str) -> tuple[ApiTokenId, str]:
        if not token.startswith(self.API_TOKEN_PREFIX):
            raise UnauthorizedError()
        raw = token[len(self.API_TOKEN_PREFIX) :]
        try:
            token_id_raw, secret = raw.split(".", 1)
        except ValueError as exc:
            raise UnauthorizedError() from exc
        if not secret:
            raise UnauthorizedError()
        try:
            token_id = ApiTokenId(token_id_raw)
        except Exception as exc:  # pragma: no cover - invalid UUID input
            raise UnauthorizedError() from exc
        return token_id, secret

    def _generate_api_token_secret(self) -> str:
        return secrets.token_urlsafe(48)

    def _token_preview(self, token_value: str, length: int = 12) -> str:
        return token_value[:length]

    def _generate_refresh_token(self) -> str:
        return secrets.token_urlsafe(48)

    def _fingerprint_token(self, token: str) -> str:
        return hashlib.sha256(token.encode("utf-8")).hexdigest()


__all__ = ["UserService"]
