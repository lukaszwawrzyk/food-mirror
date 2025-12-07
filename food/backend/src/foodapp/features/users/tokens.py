from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi_users.jwt import decode_jwt, generate_jwt
from foodapp.core.clock import Clock
from foodapp.features.users.config import UserAuthConfig
from foodapp.features.users.domain import AccessTokenPayload, UserId, UserSessionId
from foodapp.features.users.exceptions import UnauthorizedError


class AccessTokenService:
    def __init__(self, *, config: UserAuthConfig, clock: Clock):
        self._config = config
        self._clock = clock

    def create(self, user_id: UserId, user_session_id: UserSessionId) -> tuple[str, datetime]:
        issued_at = self._clock.now_utc()
        token = generate_jwt(
            {
                "sub": str(user_id.uuid),
                "jti": str(user_session_id.uuid),
                "aud": list(self._config.access_token_audience),
                "iat": int(issued_at.timestamp()),
            },
            self._config.secret_key,
            lifetime_seconds=self._config.access_token_expires_in,
        )
        expires_at = issued_at + timedelta(seconds=self._config.access_token_expires_in)
        return token, expires_at

    def decode(self, token: str) -> AccessTokenPayload:
        try:
            data = decode_jwt(token, self._config.secret_key, list(self._config.access_token_audience))
        except Exception as exc:  # pragma: no cover - handled by API layer
            raise UnauthorizedError() from exc

        sub = data.get("sub")
        jti = data.get("jti")
        issued_at_raw = data.get("iat")
        expires_at_raw = data.get("exp")

        if sub is None or jti is None or issued_at_raw is None or expires_at_raw is None:
            raise UnauthorizedError()

        issued_at = self._parse_timestamp(issued_at_raw)
        expires_at = self._parse_timestamp(expires_at_raw)

        if expires_at < self._clock.now_utc():
            raise UnauthorizedError()

        return AccessTokenPayload(
            user_id=UserId(sub),
            user_session_id=UserSessionId(jti),
            issued_at=issued_at,
            expires_at=expires_at,
        )

    def _parse_timestamp(self, value: int | float | str) -> datetime:
        if isinstance(value, int | float):
            return datetime.fromtimestamp(float(value), tz=UTC)
        try:
            return datetime.fromtimestamp(float(value), tz=UTC)
        except Exception as exc:  # pragma: no cover - invalid token data
            raise UnauthorizedError() from exc


__all__ = ["AccessTokenService"]
