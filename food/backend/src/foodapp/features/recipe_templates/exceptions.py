from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.http_status import HttpStatus


class RecipeTemplateNotFoundError(DomainError):
    def __init__(self) -> None:
        super().__init__("recipe_templates.not_found", http_status_code=HttpStatus.NOT_FOUND)


class DuplicateRecipeTemplateNameError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "recipe_templates.duplicate_name",
            http_status_code=HttpStatus.CONFLICT,
        )


class InvalidRecipeTemplateImageTypeError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "recipe_templates.image.invalid_type",
            http_status_code=HttpStatus.UNSUPPORTED_MEDIA_TYPE,
        )


class RecipeTemplateImageTooLargeError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "recipe_templates.image.too_large",
            http_status_code=HttpStatus.REQUEST_ENTITY_TOO_LARGE,
        )


class InvalidRecipeTemplateImageError(DomainError):
    def __init__(self) -> None:
        super().__init__(
            "recipe_templates.image.invalid_image",
            http_status_code=HttpStatus.BAD_REQUEST,
        )


__all__ = [
    "DuplicateRecipeTemplateNameError",
    "InvalidRecipeTemplateImageError",
    "InvalidRecipeTemplateImageTypeError",
    "RecipeTemplateImageTooLargeError",
    "RecipeTemplateNotFoundError",
]
