from __future__ import annotations

import logging
from pathlib import Path

import pymupdf

from app.processors.base import ExtractionResult, failure, success
from app.utils.text import normalize_text

logger = logging.getLogger(__name__)


def extract_pdf(path: Path) -> ExtractionResult:
    document = None
    try:
        document = pymupdf.open(path)
        page_count = document.page_count
        chunks: list[str] = []
        for page in document:
            chunks.append(page.get_text("text"))
        return success(normalize_text("\n\n".join(chunks)), page_count=page_count)
    except Exception:
        logger.warning("PDF extraction failed for %s", path, exc_info=True)
        return failure(
            "Gagal mengekstrak teks PDF. Berkas mungkin rusak atau dilindungi."
        )
    finally:
        if document is not None:
            document.close()
