from __future__ import annotations

from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class CookidooMappingNotFoundError(DomainError):
    """Raised when a Cookidoo mapping is not found."""

    def __init__(self) -> None:
        super().__init__("cookidoo.mapping.not_found", http_status_code=HttpStatus.NOT_FOUND)


class CookidooRecipeNotFoundError(DomainError):
    """Raised when a Cookidoo recipe name is not found in user's collections."""

    def __init__(self, recipe_name: str) -> None:
        super().__init__(
            "cookidoo.recipe.not_found",
            params={"name": recipe_name},
            http_status_code=HttpStatus.BAD_REQUEST,
            fields=["cookidooName"],  # camelCase to match frontend form field
        )


__all__ = ["CookidooMappingNotFoundError", "CookidooRecipeNotFoundError"]
