from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus
from foodapp.features.product_categories.exceptions import (
    DuplicateProductCategoryNameError,
    ProductCategoryNotFoundError,
)


class ProductNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("products.not_found", http_status_code=HttpStatus.NOT_FOUND)


class InvalidProductCategoryReferenceError(DomainError):
    def __init__(self) -> None:
        super().__init__("products.categories.invalid_reference", http_status_code=HttpStatus.BAD_REQUEST)


class DuplicateProductNameError(DomainError):
    def __init__(self, product_id: str | None = None) -> None:
        params = {"product_id": product_id} if product_id else None
        super().__init__("products.duplicate_name", params=params, http_status_code=HttpStatus.CONFLICT)


class ProductDeleteConflictError(DomainError):
    def __init__(self) -> None:
        super().__init__("products.delete_conflict", http_status_code=HttpStatus.CONFLICT)


class InvalidProductNameError(DomainError):
    def __init__(self, reason: str, max_length: int) -> None:
        super().__init__(
            "products.invalid_name",
            params={"reason": reason, "max_length": max_length},
            http_status_code=HttpStatus.BAD_REQUEST,
        )


__all__ = [
    "DuplicateProductCategoryNameError",
    "DuplicateProductNameError",
    "InvalidProductNameError",
    "InvalidProductCategoryReferenceError",
    "ProductCategoryNotFoundError",
    "ProductDeleteConflictError",
    "ProductNotFoundError",
]
