import re
from typing import Any
from uuid import UUID

from fastapi_users import exceptions
from fastapi_users.manager import BaseUserManager, UUIDIDMixin
from foodapp.features.users.config import UserAuthConfig
from foodapp.features.users.repository import FastapiUserDatabase, UserRow


class UserManager(UUIDIDMixin, BaseUserManager[UserRow, UUID]):
    reset_password_token_secret: str
    verification_token_secret: str

    def __init__(self, user_db: FastapiUserDatabase, config: UserAuthConfig):
        super().__init__(user_db)
        self.reset_password_token_secret = config.secret_key
        self.verification_token_secret = config.secret_key
        self._config = config

    async def validate_password(self, password: str, user: Any) -> None:  # type: ignore[override]
        if len(password) < self._config.password_min_length:
            raise exceptions.InvalidPasswordException(reason="weak_password")

        categories = sum(
            [
                bool(re.search(r"[a-z]", password)),
                bool(re.search(r"[A-Z]", password)),
                bool(re.search(r"[0-9]", password)),
                bool(re.search(r"[^\w\s]", password)),
            ]
        )
        if categories < self._config.password_required_categories:
            raise exceptions.InvalidPasswordException(reason="weak_password")


__all__ = ["UserManager"]
