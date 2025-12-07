from __future__ import annotations

from datetime import datetime
from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.users.commands import (
    ChangePasswordCommand,
    LoginUserCommand,
    RefreshSessionCommand,
    RegisterUserCommand,
    UpdateProfileCommand,
)
from foodapp.features.users.domain import (
    ApiToken,
    AuthResult,
    Avatar,
    AvatarUpdate,
    TokenPair,
    User,
    UserId,
    UserSession,
    UserSessionId,
)
from pydantic import EmailStr, Field, field_validator


class AvatarRequest(BaseModel):
    data_base64: str
    mime_type: str
    width: Optional[int] = None
    height: Optional[int] = None

    def to_domain(self) -> Avatar:
        return Avatar(
            data_base64=self.data_base64,
            mime_type=self.mime_type,
            width=self.width,
            height=self.height,
        )


class AvatarUpdateRequest(BaseModel):
    data_base64: Optional[str] = None
    mime_type: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None

    def to_domain(self) -> AvatarUpdate:
        return AvatarUpdate(
            data_base64=self.data_base64,
            mime_type=self.mime_type,
            width=self.width,
            height=self.height,
        )


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    display_name: str = Field(min_length=1, max_length=120)
    avatar: Optional[AvatarRequest] = None

    @field_validator("display_name", mode="before")
    def strip_display_name(cls, value: str) -> str:
        return value.strip()

    def to_command(self) -> RegisterUserCommand:
        return RegisterUserCommand(
            email=self.email,
            password=self.password,
            display_name=self.display_name,
            avatar=self.avatar.to_domain() if self.avatar else None,
        )


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    user_agent: Optional[str] = None

    def to_command(self) -> LoginUserCommand:
        return LoginUserCommand(email=self.email, password=self.password, user_agent=self.user_agent)


class RefreshRequest(BaseModel):
    refresh_token: str

    def to_command(self) -> RefreshSessionCommand:
        return RefreshSessionCommand(refresh_token=self.refresh_token)


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

    def to_command(self, *, user: User, current_session_id: Optional[UserSessionId]) -> ChangePasswordCommand:
        return ChangePasswordCommand(
            user=user,
            current_password=self.current_password,
            new_password=self.new_password,
            current_session_id=current_session_id,
        )


class UpdateProfileRequest(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    avatar: Optional[AvatarUpdateRequest] = None

    @field_validator("display_name", mode="before")
    def strip_display_name(cls, value: str) -> str:
        return value.strip()

    def to_command(self) -> UpdateProfileCommand:
        return UpdateProfileCommand(
            display_name=self.display_name,
            avatar=self.avatar.to_domain() if self.avatar else None,
        )


class UserSessionResponse(BaseModel):
    id: UserSessionId
    issued_at: datetime
    refresh_expires_at: datetime
    revoked_at: Optional[datetime] = None
    last_seen_at: Optional[datetime] = None
    user_agent: Optional[str] = None

    @classmethod
    def from_domain(cls, session: UserSession) -> UserSessionResponse:
        return cls(
            id=session.id,
            issued_at=session.issued_at,
            refresh_expires_at=session.refresh_expires_at,
            revoked_at=session.revoked_at,
            last_seen_at=session.last_seen_at,
            user_agent=session.user_agent,
        )


class UserProfile(BaseModel):
    id: UserId
    email: EmailStr
    display_name: str
    avatar: Optional[Avatar] = None
    password_changed_at: datetime
    last_login_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_domain(cls, user: User) -> UserProfile:
        return cls(
            id=user.id,
            email=user.email,
            display_name=user.display_name,
            avatar=user.avatar,
            password_changed_at=user.password_changed_at,
            last_login_at=user.last_login_at,
            deleted_at=user.deleted_at,
            created_at=user.created_at,
            updated_at=user.updated_at,
        )


class AuthResultResponse(BaseModel):
    tokens: TokenPair
    user: UserProfile
    user_session: UserSessionResponse

    @classmethod
    def from_domain(cls, result: AuthResult) -> AuthResultResponse:
        return cls(
            tokens=result.tokens,
            user=UserProfile.from_domain(result.user),
            user_session=UserSessionResponse.from_domain(result.user_session),
        )


class UserView(BaseModel):
    id: UserId
    name: str
    avatar: Optional[Avatar] = None

    @classmethod
    def from_domain(cls, user: User) -> UserView:
        return cls(id=user.id, name=user.display_name, avatar=user.avatar)


class ApiTokenInfo(BaseModel):
    is_enabled: bool
    token_prefix: Optional[str] = None
    issued_at: Optional[datetime] = None
    last_used_at: Optional[datetime] = None

    @classmethod
    def from_domain(cls, token: Optional[ApiToken]) -> ApiTokenInfo:
        if token is None:
            return cls(is_enabled=False)
        return cls(
            is_enabled=True,
            token_prefix=token.token_prefix,
            issued_at=token.issued_at,
            last_used_at=token.last_used_at,
        )


class ApiTokenCreateResponse(BaseModel):
    token: str
    info: ApiTokenInfo

    @classmethod
    def from_domain(cls, token_value: str, token: ApiToken) -> ApiTokenCreateResponse:
        return cls(token=token_value, info=ApiTokenInfo.from_domain(token))


__all__ = [
    "AuthResultResponse",
    "AvatarRequest",
    "AvatarUpdateRequest",
    "ChangePasswordRequest",
    "LoginRequest",
    "RefreshRequest",
    "RegisterRequest",
    "UpdateProfileRequest",
    "ApiTokenInfo",
    "ApiTokenCreateResponse",
    "UserProfile",
    "UserSessionResponse",
    "UserView",
]
