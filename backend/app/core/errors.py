import logging
from typing import Any

from fastapi import Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

logger = logging.getLogger(__name__)


class AppError(Exception):
    """Application-level error that is safe to expose to the client."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Any | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


def error_payload(code: str, message: str, details: Any | None = None) -> dict[str, Any]:
    return {"error": {"code": code, "message": message, "details": details}}


def _message_for_status(status_code: int, fallback: str) -> tuple[str, str]:
    mapping = {
        401: ("unauthorized", "Sesi tidak valid. Silakan masuk kembali."),
        403: ("forbidden", "Anda tidak memiliki akses ke data ini."),
        404: ("not_found", "Data yang diminta tidak ditemukan."),
        405: ("method_not_allowed", "Metode permintaan tidak diizinkan."),
    }
    if status_code in mapping:
        return mapping[status_code]
    return "http_error", fallback


async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(exc.code, exc.message, exc.details),
    )


async def http_exception_handler(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
    fallback = exc.detail if isinstance(exc.detail, str) else "Permintaan gagal diproses."
    code, message = _message_for_status(exc.status_code, fallback)
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(code, message),
        headers=getattr(exc, "headers", None),
    )


async def validation_exception_handler(
    _request: Request, exc: RequestValidationError
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content=error_payload(
            "validation_error",
            "Data yang dikirim tidak valid.",
            jsonable_encoder(exc.errors()),
        ),
    )


async def unhandled_exception_handler(
    request: Request, exc: Exception
) -> JSONResponse:
    logger.exception(
        "Unhandled error on %s %s", request.method, request.url.path, exc_info=exc
    )
    return JSONResponse(
        status_code=500,
        content=error_payload(
            "internal_error",
            "Terjadi kesalahan pada server. Silakan coba lagi.",
        ),
    )
