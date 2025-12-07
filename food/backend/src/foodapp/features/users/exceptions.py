from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class UserError(DomainError):
    pass


class EmailAlreadyExistsError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.email_exists", http_status_code=HttpStatus.CONFLICT)


class InvalidCredentialsError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.credentials.invalid", http_status_code=HttpStatus.BAD_REQUEST)


class AccountDeletedError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.account.deleted", http_status_code=HttpStatus.FORBIDDEN)


class InvalidRefreshTokenError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.refresh.invalid", http_status_code=HttpStatus.UNAUTHORIZED)


class RefreshTokenExpiredError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.refresh.expired", http_status_code=HttpStatus.UNAUTHORIZED)


class SessionRevokedError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.session.revoked", http_status_code=HttpStatus.UNAUTHORIZED)


class WeakPasswordError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.password.weak", http_status_code=HttpStatus.BAD_REQUEST)


class SameAsOldPasswordError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.password.same_as_old", http_status_code=HttpStatus.CONFLICT)


class InvalidAvatarTypeError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.avatar.invalid_type", http_status_code=HttpStatus.UNSUPPORTED_MEDIA_TYPE)


class AvatarTooLargeError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.avatar.too_large", http_status_code=HttpStatus.REQUEST_ENTITY_TOO_LARGE)


class InvalidImageError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.avatar.invalid_image", http_status_code=HttpStatus.BAD_REQUEST)


class UnauthorizedError(UserError):
    def __init__(self) -> None:
        super().__init__("users.error.access.unauthorized", http_status_code=HttpStatus.UNAUTHORIZED)


__all__ = [
    "AccountDeletedError",
    "AvatarTooLargeError",
    "EmailAlreadyExistsError",
    "InvalidAvatarTypeError",
    "InvalidCredentialsError",
    "InvalidImageError",
    "InvalidRefreshTokenError",
    "SameAsOldPasswordError",
    "SessionRevokedError",
    "UnauthorizedError",
    "UserError",
    "WeakPasswordError",
    "RefreshTokenExpiredError",
]
