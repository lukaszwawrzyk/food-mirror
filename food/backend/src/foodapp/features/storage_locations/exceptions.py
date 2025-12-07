from __future__ import annotations

from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class StorageLocationNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("storage_locations.not_found", http_status_code=HttpStatus.NOT_FOUND)


class DuplicateStorageLocationNameError(DomainError):
    def __init__(self) -> None:
        super().__init__("storage_locations.duplicate_name", http_status_code=HttpStatus.CONFLICT)


class StorageLocationInUseError(DomainError):
    def __init__(self) -> None:
        super().__init__("storage_locations.in_use", http_status_code=HttpStatus.CONFLICT)


__all__ = [
    "DuplicateStorageLocationNameError",
    "StorageLocationInUseError",
    "StorageLocationNotFoundError",
]
