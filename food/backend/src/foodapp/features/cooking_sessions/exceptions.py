from __future__ import annotations

from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class CookingSessionNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("cooking_sessions.not_found", http_status_code=HttpStatus.NOT_FOUND)


class CookingSessionConflictError(DomainError):
    def __init__(self) -> None:
        super().__init__("cooking_sessions.conflict", http_status_code=HttpStatus.CONFLICT)


class CookingSessionAmbiguousError(DomainError):
    def __init__(self) -> None:
        super().__init__("cooking_sessions.ambiguous", http_status_code=HttpStatus.CONFLICT)


__all__ = ["CookingSessionAmbiguousError", "CookingSessionConflictError", "CookingSessionNotFoundError"]
