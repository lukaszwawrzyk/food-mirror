from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class RecipeNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("recipes.not_found", http_status_code=HttpStatus.NOT_FOUND)


__all__ = ["RecipeNotFoundError"]
