from collections.abc import Sequence
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class UserAuthConfig:
    secret_key: str
    access_token_expires_in: int
    refresh_token_expires_in: int
    access_token_audience: Sequence[str]
    password_min_length: int
    password_required_categories: int = 2


__all__ = ["UserAuthConfig"]
