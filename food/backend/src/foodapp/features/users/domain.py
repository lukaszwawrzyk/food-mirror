from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Literal, Optional

from foodapp.core.base_model import BaseModel
from foodapp.core.typed_uuid import TypedUUID
from pydantic import EmailStr


class UserId(TypedUUID):
    pass


class UserSessionId(TypedUUID):
    pass


class ApiTokenId(TypedUUID):
    pass


class Avatar(BaseModel):
    data_base64: str
    mime_type: str
    width: Optional[int] = None
    height: Optional[int] = None


class AvatarUpdate(BaseModel):
    data_base64: Optional[str] = None
    mime_type: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None


class User(BaseModel):
    id: UserId
    email: EmailStr
    display_name: str
    hashed_password: str
    avatar: Optional[Avatar] = None
    password_changed_at: datetime
    last_login_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    is_active: bool
    is_superuser: bool
    is_verified: bool


class UserSession(BaseModel):
    id: UserSessionId
    user_id: UserId
    refresh_token_hash: str
    refresh_token_fingerprint: str
    issued_at: datetime
    refresh_expires_at: datetime
    revoked_at: Optional[datetime] = None
    last_seen_at: Optional[datetime] = None
    user_agent: Optional[str] = None


class ApiToken(BaseModel):
    id: ApiTokenId
    user_id: UserId
    token_hash: str
    token_prefix: str
    issued_at: datetime
    last_used_at: Optional[datetime] = None


class TokenPair(BaseModel):
    access_token: str
    access_expires_in: int
    refresh_token: str
    refresh_expires_at: datetime


class AuthResult(BaseModel):
    tokens: TokenPair
    user: User
    user_session: UserSession


@dataclass(slots=True)
class AccessTokenPayload:
    user_id: UserId
    user_session_id: UserSessionId
    issued_at: datetime
    expires_at: datetime


AuthTokenKind = Literal["session", "api_token"]


@dataclass(slots=True)
class AuthenticatedUserContext:
    token_kind: AuthTokenKind
    payload: Optional[AccessTokenPayload]
    user: User
    user_session: Optional[UserSession]
    api_token: Optional[ApiToken] = None


__all__ = [
    "AccessTokenPayload",
    "ApiToken",
    "ApiTokenId",
    "AuthTokenKind",
    "AuthResult",
    "AuthenticatedUserContext",
    "Avatar",
    "AvatarUpdate",
    "TokenPair",
    "User",
    "UserId",
    "UserSession",
    "UserSessionId",
]
