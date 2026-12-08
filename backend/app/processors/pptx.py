from __future__ import annotations

import logging
from pathlib import Path

from pptx import Presentation

from app.processors.base import ExtractionResult, failure, success
from app.utils.text import normalize_text

logger = logging.getLogger(__name__)


def _slide_text(slide) -> str:
    chunks: list[str] = []
    for shape in slide.shapes:
        if shape.has_text_frame:
            text = shape.text_frame.text.strip()
            if text:
                chunks.append(text)
        if getattr(shape, "has_table", False):
            for row in shape.table.rows:
                cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                if cells:
                    chunks.append(" | ".join(cells))
    return "\n".join(chunks)


def extract_pptx(path: Path) -> ExtractionResult:
    try:
        presentation = Presentation(str(path))
    except Exception:
        logger.warning("PPTX extraction failed for %s", path, exc_info=True)
        return failure(
            "Gagal mengekstrak teks PPTX. Berkas mungkin rusak atau bukan presentasi PowerPoint."
        )

    slides = list(presentation.slides)
    chunks = [_slide_text(slide) for slide in slides]
    return success(
        normalize_text("\n\n".join(chunks)), page_count=len(slides)
    )
