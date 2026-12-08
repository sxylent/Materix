from __future__ import annotations

import logging
from pathlib import Path

from docx import Document

from app.processors.base import ExtractionResult, failure, success
from app.utils.text import normalize_text

logger = logging.getLogger(__name__)


def extract_docx(path: Path) -> ExtractionResult:
    try:
        document = Document(str(path))
    except Exception:
        logger.warning("DOCX extraction failed for %s", path, exc_info=True)
        return failure(
            "Gagal mengekstrak teks DOCX. Berkas mungkin rusak atau bukan dokumen Word."
        )

    chunks: list[str] = [paragraph.text for paragraph in document.paragraphs]
    for table in document.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                chunks.append(" | ".join(cells))

    return success(normalize_text("\n".join(chunks)))
