from __future__ import annotations

from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class ShopNotFoundError(DomainError):
    """Raised when shop with given ID does not exist."""

    def __init__(self, shop_id: str) -> None:
        super().__init__(
            "shops.not_found",
            params={"shop_id": shop_id},
            http_status_code=HttpStatus.NOT_FOUND,
        )


class DuplicateShopNameError(DomainError):
    """Raised when attempting to create/update shop with duplicate name."""

    def __init__(self, name: str) -> None:
        super().__init__(
            "shops.duplicate_name",
            params={"name": name},
            http_status_code=HttpStatus.CONFLICT,
        )


__all__ = [
    "DuplicateShopNameError",
    "ShopNotFoundError",
]
