from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Optional
from uuid import UUID

from fastapi_users import schemas as user_schemas
from fastapi_users.db.base import BaseUserDatabase
from foodapp.features.users.domain import ApiToken, ApiTokenId, Avatar, User, UserId, UserSession, UserSessionId
from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text, delete, func, select, update
from sqlalchemy.dialects.postgresql import UUID as PostgresUUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import expression
from sqlmodel import Field, SQLModel


class UserCreateData(user_schemas.BaseUserCreate):
    display_name: str
    avatar_data_base64: Optional[str] = None
    avatar_mime_type: Optional[str] = None
    avatar_width: Optional[int] = None
    avatar_height: Optional[int] = None
    password_changed_at: datetime
    last_login_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    is_active: bool = True
    is_superuser: bool = False
    is_verified: bool = True


class UserRow(SQLModel, table=True):
    __tablename__ = "users"
    __table_args__ = (
        Index("ix_users_deleted_at", "deleted_at"),
        Index(
            "uq_users_email_norm",
            expression.text("lower(btrim(email))"),
            unique=True,
        ),
    )

    id: UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    email: str = Field(sa_column=Column(String(length=320), nullable=False))
    hashed_password: str = Field(sa_column=Column("password_hash", String(length=1024), nullable=False))
    is_active: bool = Field(default=True, nullable=False)
    is_superuser: bool = Field(default=False, nullable=False)
    is_verified: bool = Field(default=False, nullable=False)
    display_name: str = Field(sa_column=Column(String(length=120), nullable=False))
    avatar_data_base64: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    avatar_mime_type: Optional[str] = Field(default=None, sa_column=Column(String(length=255), nullable=True))
    avatar_width: Optional[int] = Field(default=None, sa_column=Column(Integer, nullable=True))
    avatar_height: Optional[int] = Field(default=None, sa_column=Column(Integer, nullable=True))
    password_changed_at: datetime = Field(
        sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    )
    last_login_at: Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True),
    )
    deleted_at: Optional[datetime] = Field(default=None, sa_column=Column(DateTime(timezone=True), nullable=True))
    created_at: datetime = Field(sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False))
    updated_at: datetime = Field(
        sa_column=Column(
            DateTime(timezone=True),
            server_default=func.now(),
            onupdate=func.now(),
            nullable=False,
        )
    )


class UserSessionRow(SQLModel, table=True):
    __tablename__ = "user_sessions"
    __table_args__ = (
        Index("ix_user_sessions_user_id", "user_id"),
        Index(
            "ix_user_sessions_user_id_active",
            "user_id",
            postgresql_where=expression.text("revoked_at IS NULL"),
        ),
    )

    id: UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: UUID = Field(
        sa_column=Column(
            PostgresUUID(as_uuid=True),
            ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        )
    )
    issued_at: datetime = Field(sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False))
    revoked_at: Optional[datetime] = Field(default=None, sa_column=Column(DateTime(timezone=True), nullable=True))
    refresh_token_hash: str = Field(sa_column=Column(String(length=1024), nullable=False))
    refresh_token_fingerprint: str = Field(sa_column=Column(String(length=128), nullable=False, unique=True))
    refresh_expires_at: datetime = Field(sa_column=Column(DateTime(timezone=True), nullable=False))
    user_agent: Optional[str] = Field(default=None, sa_column=Column(Text, nullable=True))
    last_seen_at: Optional[datetime] = Field(default=None, sa_column=Column(DateTime(timezone=True), nullable=True))
    created_at: datetime = Field(sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False))


class UserApiTokenRow(SQLModel, table=True):
    __tablename__ = "user_api_tokens"
    __table_args__ = (Index("uq_user_api_tokens_user_id", "user_id", unique=True),)

    id: UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: UUID = Field(
        sa_column=Column(PostgresUUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    )
    token_hash: str = Field(sa_column=Column(String(length=1024), nullable=False))
    token_prefix: str = Field(sa_column=Column(String(length=64), nullable=False))
    issued_at: datetime = Field(sa_column=Column(DateTime(timezone=True), server_default=func.now(), nullable=False))
    last_used_at: Optional[datetime] = Field(default=None, sa_column=Column(DateTime(timezone=True), nullable=True))


def user_row_to_domain(row: UserRow) -> User:
    avatar = None
    if row.avatar_data_base64 and row.avatar_mime_type:
        avatar = Avatar(
            data_base64=row.avatar_data_base64,
            mime_type=row.avatar_mime_type,
            width=row.avatar_width,
            height=row.avatar_height,
        )
    return User(
        id=UserId(row.id),
        email=row.email,
        display_name=row.display_name,
        hashed_password=row.hashed_password,
        avatar=avatar,
        password_changed_at=row.password_changed_at,
        last_login_at=row.last_login_at,
        deleted_at=row.deleted_at,
        created_at=row.created_at,
        updated_at=row.updated_at,
        is_active=row.is_active,
        is_superuser=row.is_superuser,
        is_verified=row.is_verified,
    )


def user_session_row_to_domain(row: UserSessionRow) -> UserSession:
    return UserSession(
        id=UserSessionId(row.id),
        user_id=UserId(row.user_id),
        refresh_token_hash=row.refresh_token_hash,
        refresh_token_fingerprint=row.refresh_token_fingerprint,
        issued_at=row.issued_at,
        refresh_expires_at=row.refresh_expires_at,
        revoked_at=row.revoked_at,
        last_seen_at=row.last_seen_at,
        user_agent=row.user_agent,
    )


def api_token_row_to_domain(row: UserApiTokenRow) -> ApiToken:
    return ApiToken(
        id=ApiTokenId(row.id),
        user_id=UserId(row.user_id),
        token_hash=row.token_hash,
        token_prefix=row.token_prefix,
        issued_at=row.issued_at,
        last_used_at=row.last_used_at,
    )


class FastapiUserDatabase(BaseUserDatabase[UserRow, UUID]):
    def __init__(self, session: AsyncSession):
        self._session = session

    async def get(self, id: UUID) -> Optional[UserRow]:
        return await self._session.get(UserRow, id)

    async def get_by_email(self, email: str) -> Optional[UserRow]:
        result = await self._session.execute(
            select(UserRow).where(func.lower(func.btrim(UserRow.email)) == func.lower(func.btrim(email)))
        )
        return result.scalar_one_or_none()

    async def get_by_oauth_account(self, oauth: str, account_id: str) -> Optional[UserRow]:
        raise NotImplementedError()

    async def create(self, create_dict: dict[str, Any]) -> UserRow:
        user = UserRow(**create_dict)
        self._session.add(user)
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def update(self, user: UserRow, update_dict: dict[str, Any]) -> UserRow:
        for field, value in update_dict.items():
            setattr(user, field, value)
        self._session.add(user)
        await self._session.flush()
        await self._session.refresh(user)
        return user

    async def delete(self, user: UserRow) -> None:
        await self._session.delete(user)
        await self._session.flush()

    async def add_oauth_account(self, user: UserRow, create_dict: dict[str, Any]) -> UserRow:
        raise NotImplementedError()

    async def update_oauth_account(self, user: UserRow, oauth_account: Any, update_dict: dict[str, Any]) -> UserRow:
        raise NotImplementedError()


class UserRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def get_by_id(self, user_id: UserId) -> Optional[User]:
        row = await self._session.get(UserRow, user_id.uuid)
        return user_row_to_domain(row) if row else None

    async def get_by_email(self, email: str) -> Optional[User]:
        result = await self._session.execute(
            select(UserRow).where(func.lower(func.btrim(UserRow.email)) == func.lower(func.btrim(email)))
        )
        row = result.scalar_one_or_none()
        return user_row_to_domain(row) if row else None

    async def list_all(self) -> list[User]:
        result = await self._session.execute(
            select(UserRow).where(UserRow.deleted_at.is_(None)).order_by(UserRow.display_name.asc())
        )
        rows = result.scalars().all()
        return [user_row_to_domain(row) for row in rows]

    async def update(self, user: User) -> User:
        row = self._to_row(user)
        merged_row = await self._session.merge(row)
        await self._session.flush()
        await self._session.refresh(merged_row)
        return user_row_to_domain(merged_row)

    @staticmethod
    def _to_row(user: User) -> UserRow:
        return UserRow(
            id=user.id.uuid,
            email=user.email,
            display_name=user.display_name,
            hashed_password=user.hashed_password,
            avatar_data_base64=user.avatar.data_base64 if user.avatar else None,
            avatar_mime_type=user.avatar.mime_type if user.avatar else None,
            avatar_width=user.avatar.width if user.avatar else None,
            avatar_height=user.avatar.height if user.avatar else None,
            password_changed_at=user.password_changed_at,
            last_login_at=user.last_login_at,
            deleted_at=user.deleted_at,
            created_at=user.created_at,
            updated_at=user.updated_at,
            is_active=user.is_active,
            is_superuser=user.is_superuser,
            is_verified=user.is_verified,
        )

    async def soft_delete(self, user_id: UserId, deleted_at: datetime) -> None:
        await self._session.execute(update(UserRow).where(UserRow.id == user_id.uuid).values(deleted_at=deleted_at))
        await self._session.flush()


class UserSessionRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(self, session: UserSession) -> UserSession:
        row = UserSessionRow(
            id=session.id.uuid,
            user_id=session.user_id.uuid,
            refresh_token_hash=session.refresh_token_hash,
            refresh_token_fingerprint=session.refresh_token_fingerprint,
            refresh_expires_at=session.refresh_expires_at,
            issued_at=session.issued_at,
            revoked_at=session.revoked_at,
            last_seen_at=session.last_seen_at,
            user_agent=session.user_agent,
        )
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return user_session_row_to_domain(row)

    async def get_by_id(self, user_session_id: UserSessionId) -> Optional[UserSession]:
        row = await self._session.get(UserSessionRow, user_session_id.uuid)
        return user_session_row_to_domain(row) if row else None

    async def get_by_fingerprint(self, fingerprint: str) -> Optional[UserSession]:
        result = await self._session.execute(
            select(UserSessionRow).where(UserSessionRow.refresh_token_fingerprint == fingerprint)
        )
        row = result.scalar_one_or_none()
        return user_session_row_to_domain(row) if row else None

    async def revoke(self, user_session_id: UserSessionId, revoked_at: datetime) -> None:
        await self._session.execute(
            update(UserSessionRow).where(UserSessionRow.id == user_session_id.uuid).values(revoked_at=revoked_at)
        )
        await self._session.flush()

    async def revoke_all_for_user(
        self, user_id: UserId, revoked_at: datetime, exclude_user_session_id: Optional[UserSessionId] = None
    ) -> None:
        query = update(UserSessionRow).where(
            UserSessionRow.user_id == user_id.uuid,
            UserSessionRow.revoked_at.is_(None),
        )
        if exclude_user_session_id:
            query = query.where(UserSessionRow.id != exclude_user_session_id.uuid)
        await self._session.execute(query.values(revoked_at=revoked_at))
        await self._session.flush()

    async def touch_last_seen(self, user_session_id: UserSessionId, timestamp: datetime) -> None:
        await self._session.execute(
            update(UserSessionRow).where(UserSessionRow.id == user_session_id.uuid).values(last_seen_at=timestamp)
        )
        await self._session.flush()

    async def get_all_for_user(self, user_id: UserId) -> list[UserSession]:
        result = await self._session.execute(
            select(UserSessionRow)
            .where(UserSessionRow.user_id == user_id.uuid, UserSessionRow.revoked_at.is_(None))
            .order_by(UserSessionRow.issued_at.desc())
        )
        rows = result.scalars().all()
        return [user_session_row_to_domain(row) for row in rows]


class ApiTokenRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def get_by_id(self, token_id: ApiTokenId) -> Optional[ApiToken]:
        row = await self._session.get(UserApiTokenRow, token_id.uuid)
        return api_token_row_to_domain(row) if row else None

    async def get_by_user_id(self, user_id: UserId) -> Optional[ApiToken]:
        result = await self._session.execute(select(UserApiTokenRow).where(UserApiTokenRow.user_id == user_id.uuid))
        row = result.scalar_one_or_none()
        return api_token_row_to_domain(row) if row else None

    async def upsert_for_user(self, token: ApiToken) -> ApiToken:
        await self._session.execute(delete(UserApiTokenRow).where(UserApiTokenRow.user_id == token.user_id.uuid))
        row = UserApiTokenRow(
            id=token.id.uuid,
            user_id=token.user_id.uuid,
            token_hash=token.token_hash,
            token_prefix=token.token_prefix,
            issued_at=token.issued_at,
            last_used_at=token.last_used_at,
        )
        self._session.add(row)
        await self._session.flush()
        await self._session.refresh(row)
        return api_token_row_to_domain(row)

    async def delete_for_user(self, user_id: UserId) -> None:
        await self._session.execute(delete(UserApiTokenRow).where(UserApiTokenRow.user_id == user_id.uuid))
        await self._session.flush()

    async def touch_last_used(self, token_id: ApiTokenId, timestamp: datetime) -> None:
        await self._session.execute(
            update(UserApiTokenRow).where(UserApiTokenRow.id == token_id.uuid).values(last_used_at=timestamp)
        )
        await self._session.flush()


__all__ = [
    "FastapiUserDatabase",
    "UserCreateData",
    "UserRepository",
    "UserRow",
    "UserSessionRepository",
    "UserSessionRow",
    "user_row_to_domain",
    "user_session_row_to_domain",
    "ApiTokenRepository",
    "UserApiTokenRow",
    "api_token_row_to_domain",
]
