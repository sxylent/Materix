from __future__ import annotations

from dataclasses import dataclass


@dataclass(slots=True)
class ExtractionResult:
    """Outcome of a single document text extraction attempt.

    ``status`` is one of: ``success``, ``empty``, ``unsupported``, ``failed``.
    """

    status: str
    text: str = ""
    page_count: int | None = None
    error: str | None = None


def success(text: str, page_count: int | None = None) -> ExtractionResult:
    if not text.strip():
        return ExtractionResult(
            status="empty",
            text="",
            page_count=page_count,
            error="Dokumen tidak berisi teks yang dapat diekstrak.",
        )
    return ExtractionResult(status="success", text=text, page_count=page_count)


def failure(message: str, page_count: int | None = None) -> ExtractionResult:
    return ExtractionResult(
        status="failed",
        text="",
        page_count=page_count,
        error=message,
    )


def unsupported(extension: str) -> ExtractionResult:
    label = extension.lstrip(".").upper() or "TIDAK DIKENALI"
    return ExtractionResult(
        status="unsupported",
        text="",
        error=f"Format {label} belum mendukung ekstraksi teks.",
    )
