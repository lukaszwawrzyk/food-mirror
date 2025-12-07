from typing import Union

from foodapp.core.base_model import BaseModel

ErrorArg = Union[str, int, float]


class ErrorDetail(BaseModel):
    message_key: str
    params: dict[str, ErrorArg] | None = None
    field_errors: dict[str, str] | None = None  # For validation errors (field -> message)
    fields: list[str] | None = None  # Fields to attach the message_key error to


class ErrorResponse(BaseModel):
    error: ErrorDetail


__all__ = ["ErrorArg", "ErrorDetail", "ErrorResponse"]
