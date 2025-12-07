from __future__ import annotations

from typing import Optional

from foodapp.core.base_model import BaseModel
from foodapp.features.users.domain import Avatar, AvatarUpdate, User, UserSessionId
from pydantic import EmailStr, Field


class RegisterUserCommand(BaseModel):
    email: EmailStr
    password: str
    display_name: str = Field(min_length=1, max_length=120)
    avatar: Optional[Avatar] = None


class LoginUserCommand(BaseModel):
    email: EmailStr
    password: str
    user_agent: Optional[str] = None


class RefreshSessionCommand(BaseModel):
    refresh_token: str


class ChangePasswordCommand(BaseModel):
    user: User
    current_password: str
    new_password: str
    current_session_id: Optional[UserSessionId] = None


class UpdateProfileCommand(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    avatar: Optional[AvatarUpdate] = None


__all__ = [
    "ChangePasswordCommand",
    "LoginUserCommand",
    "RefreshSessionCommand",
    "RegisterUserCommand",
    "UpdateProfileCommand",
]
