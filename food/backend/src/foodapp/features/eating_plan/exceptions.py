from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class EatingPlanEntryNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("eating_plan.entry_not_found", http_status_code=HttpStatus.NOT_FOUND)


class EatingPlanEntryConflictError(DomainError):
    def __init__(self) -> None:
        super().__init__("eating_plan.entry_conflict", http_status_code=HttpStatus.CONFLICT)


class TileAmbiguousError(DomainError):
    """Cell contains split meals and recipe_id was not specified."""

    def __init__(self) -> None:
        super().__init__("eating_plan.tile_ambiguous", http_status_code=HttpStatus.BAD_REQUEST)


class TileNotFoundError(DomainError):
    """Requested tile does not exist in the specified cell."""

    def __init__(self) -> None:
        super().__init__("eating_plan.tile_not_found", http_status_code=HttpStatus.NOT_FOUND)


class CellOccupiedError(DomainError):
    """Target cell is occupied (for move operation)."""

    def __init__(self) -> None:
        super().__init__("eating_plan.cell_occupied", http_status_code=HttpStatus.CONFLICT)


class NoFreeSlotError(DomainError):
    """No free compatible slot found (for auto-place)."""

    def __init__(self) -> None:
        super().__init__("eating_plan.no_free_slot", http_status_code=HttpStatus.NOT_FOUND)


class EmptyParticipantsError(DomainError):
    """Participants list cannot be empty when adding meals."""

    def __init__(self) -> None:
        super().__init__("eating_plan.empty_participants", http_status_code=HttpStatus.BAD_REQUEST)


class CannotSplitSingleUserMealError(DomainError):
    """Raised when attempting to split a meal that has only one participant."""

    def __init__(self) -> None:
        super().__init__("eating_plan.cannot_split_single_user_meal", http_status_code=HttpStatus.BAD_REQUEST)


__all__ = [
    "CannotSplitSingleUserMealError",
    "CellOccupiedError",
    "EatingPlanEntryConflictError",
    "EatingPlanEntryNotFoundError",
    "EmptyParticipantsError",
    "NoFreeSlotError",
    "TileNotFoundError",
    "TileAmbiguousError",
]
