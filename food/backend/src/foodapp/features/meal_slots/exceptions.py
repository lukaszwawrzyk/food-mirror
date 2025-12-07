from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class MealSlotDeleteConflictError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "meal_slots.delete_conflict",
            http_status_code=HttpStatus.CONFLICT,
        )


class MealSlotDuplicateValueError(DomainError):
    def __init__(self) -> None:
        super().__init__("meal_slots.duplicate_value", http_status_code=HttpStatus.CONFLICT)


class MealSlotNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("meal_slots.not_found", http_status_code=HttpStatus.NOT_FOUND)


__all__ = ["MealSlotDeleteConflictError", "MealSlotDuplicateValueError", "MealSlotNotFoundError"]
