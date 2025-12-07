from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from foodapp.core.errors.domain_error import DomainError
from foodapp.core.errors.error_response import ErrorDetail, ErrorResponse
from foodapp.core.errors.http_status import HttpStatus
from foodapp.core.logging import get_logger
from pydantic import ValidationError

logger = get_logger(__name__)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    async def domain_error_handler(request: Request, exc: DomainError) -> JSONResponse:
        logger.warning("Domain error: %s with params %s", exc.message_key, exc.params)
        error_response = ErrorResponse(
            error=ErrorDetail(
                message_key=exc.message_key,
                params=exc.params or None,
                fields=exc.fields,
            )
        )
        return JSONResponse(status_code=exc.http_status_code, content=error_response.model_dump(by_alias=True))

    async def _build_validation_response(
        request: Request, exc: ValidationError | RequestValidationError
    ) -> JSONResponse:
        logger.error("Validation error on %s %s", request.method, request.url)

        try:
            body = await request.body()
            decoded = body.decode("utf-8") if body else "Empty"
            logger.error("Request body: %s", decoded)
        except Exception as error:
            logger.error("Could not read request body: %s", error)

        logger.error("Validation errors: %s", exc.errors())

        field_errors: dict[str, str] = {}
        for error in exc.errors():
            locations = [str(loc) for loc in error.get("loc", ())]
            if locations and locations[0] in {"body", "query", "path"}:
                field_path = ".".join(locations[1:])
            else:
                field_path = ".".join(locations)
            message = error.get("msg", "invalid")
            if field_path:
                field_errors[field_path] = message
            logger.error(
                "Field error: %s - %s (input: %s)",
                field_path,
                message,
                error.get("input", "N/A"),
            )

        error_response = ErrorResponse(
            error=ErrorDetail(message_key="validation.failed", params=None, field_errors=field_errors or None)
        )
        return JSONResponse(
            status_code=HttpStatus.UNPROCESSABLE_ENTITY, content=error_response.model_dump(by_alias=True)
        )

    @app.exception_handler(ValidationError)
    async def pydantic_validation_error_handler(request: Request, exc: ValidationError) -> JSONResponse:  # type: ignore[override]
        return await _build_validation_response(request, exc)

    @app.exception_handler(RequestValidationError)
    async def request_validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:  # type: ignore[override]
        return await _build_validation_response(request, exc)

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error("Unhandled error on %s %s: %s", request.method, request.url, exc, exc_info=True)

        message_key = "internal.error"
        params: dict[str, Any] | None = None

        settings = request.app.state.settings  # type: ignore[attr-defined]
        if getattr(settings, "is_dev", lambda: False)():
            params = {"exception_type": type(exc).__name__, "exception_message": str(exc)}

        error_response = ErrorResponse(error=ErrorDetail(message_key=message_key, params=params))
        return JSONResponse(
            status_code=HttpStatus.INTERNAL_SERVER_ERROR, content=error_response.model_dump(by_alias=True)
        )


__all__ = ["register_exception_handlers"]
