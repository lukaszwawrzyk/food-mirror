from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class ProductCategoryNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("products.categories.not_found", http_status_code=HttpStatus.NOT_FOUND)


class DuplicateProductCategoryNameError(DomainError):
    def __init__(self) -> None:
        super().__init__("products.categories.duplicate_name", http_status_code=HttpStatus.CONFLICT)


__all__ = [
    "DuplicateProductCategoryNameError",
    "ProductCategoryNotFoundError",
]
