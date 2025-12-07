from datetime import date

from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class InvalidDateRangeError(DomainError):
    def __init__(self, start_date: date, end_date: date) -> None:
        super().__init__(
            "shopping.date_range.invalid",
            http_status_code=HttpStatus.BAD_REQUEST,
            params={"start_date": start_date.isoformat(), "end_date": end_date.isoformat()},
        )


class ShoppingListExistsError(DomainError):
    def __init__(self, start_date: date, end_date: date) -> None:
        super().__init__(
            "shopping.list.exists",
            http_status_code=HttpStatus.CONFLICT,
            params={"from_date": start_date.isoformat(), "to_date": end_date.isoformat()},
        )


class MoreRecentShoppingListExistsError(DomainError):
    def __init__(self, start_date: date, end_date: date) -> None:
        super().__init__(
            "shopping.list.more_recent_exists",
            http_status_code=HttpStatus.CONFLICT,
            params={"from_date": start_date.isoformat(), "to_date": end_date.isoformat()},
        )


class ShoppingListNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "shopping.list.not_found",
            http_status_code=HttpStatus.NOT_FOUND,
        )


class ShoppingListItemNotFoundError(DomainError):
    def __init__(self, item_id: str) -> None:
        super().__init__(
            "shopping.item.not_found",
            http_status_code=HttpStatus.NOT_FOUND,
            params={"item_id": item_id},
        )


class ProductNotFoundError(DomainError):
    def __init__(self, product_id: str) -> None:
        super().__init__(
            "shopping.product.not_found",
            http_status_code=HttpStatus.NOT_FOUND,
            params={"product_id": product_id},
        )


class ShoppingListItemInvalidError(DomainError):
    def __init__(self) -> None:
        super().__init__("shopping.item.raw_text_empty", http_status_code=HttpStatus.BAD_REQUEST, params={})


class ShoppingListItemQuantityRequiredError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "shopping.item.quantity_required",
            http_status_code=HttpStatus.BAD_REQUEST,
            params={},
        )


class CannotRestoreAmountForUncataloguedItemError(DomainError):
    def __init__(self, raw_text: str) -> None:
        super().__init__(
            "shopping.cannot_restore_uncatalogued",
            http_status_code=HttpStatus.BAD_REQUEST,
            params={"raw_text": raw_text},
        )


class ShoppingListItemNotInEatingPlanError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "shopping.item.not_in_eating_plan",
            http_status_code=HttpStatus.NOT_FOUND,
        )


class DuplicateShoppingListItemError(DomainError):
    def __init__(self, item_id: str) -> None:
        super().__init__(
            "shopping.item.duplicate",
            http_status_code=HttpStatus.CONFLICT,
            params={"item_id": item_id},
        )


class DuplicateUncataloguedShoppingItemError(DomainError):
    def __init__(self, attempted_raw_text: str, existing_raw_text: str) -> None:
        super().__init__(
            "shopping.item.uncatalogued_duplicate",
            http_status_code=HttpStatus.CONFLICT,
            params={
                "attempted_raw_text": attempted_raw_text,
                "existing_raw_text": existing_raw_text,
            },
        )


__all__ = [
    "ShoppingListExistsError",
    "CannotRestoreAmountForUncataloguedItemError",
    "DuplicateUncataloguedShoppingItemError",
    "DuplicateShoppingListItemError",
    "InvalidDateRangeError",
    "MoreRecentShoppingListExistsError",
    "ShoppingListItemInvalidError",
    "ShoppingListItemNotFoundError",
    "ShoppingListItemQuantityRequiredError",
    "ShoppingListItemNotInEatingPlanError",
    "ShoppingListNotFoundError",
    "ProductNotFoundError",
]
