import asyncio
import json

from starlette.requests import Request

from app.core.errors import unhandled_exception_handler


def _request() -> Request:
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/api/boom",
            "headers": [],
            "query_string": b"",
        }
    )


def test_unhandled_exception_returns_structured_safe_error():
    response = asyncio.run(
        unhandled_exception_handler(_request(), RuntimeError("detail internal rahasia"))
    )

    assert response.status_code == 500
    body = json.loads(response.body)
    assert body["error"]["code"] == "internal_error"
    assert body["error"]["message"] == (
        "Terjadi kesalahan pada server. Silakan coba lagi."
    )
    assert "rahasia" not in body["error"]["message"]
