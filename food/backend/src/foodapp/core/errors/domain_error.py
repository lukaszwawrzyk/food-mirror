from typing import Any, Optional

from foodapp.core.errors.http_status import HttpStatus


class DomainError(Exception):
    """Base exception for all domain errors."""

    def __init__(
        self,
        message_key: str,
        params: Optional[dict[str, Any]] = None,
        http_status_code: int = HttpStatus.BAD_REQUEST,
        fields: Optional[list[str]] = None,
    ) -> None:
        self.message_key = message_key
        self.params = params or {}
        self.http_status_code = http_status_code
        self.fields = fields  # Fields to attach the error message to
        super().__init__(f"{message_key}: {self.params}")


__all__ = ["DomainError"]
