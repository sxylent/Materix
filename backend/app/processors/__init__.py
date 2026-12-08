"""Local document text extraction registry.

Each processor takes a path and returns an :class:`ExtractionResult` without
raising for expected document problems (empty, corrupted, unsupported).
"""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path

from app.processors.base import ExtractionResult, unsupported
from app.processors.docx import extract_docx
from app.processors.pdf import extract_pdf
from app.processors.plain_text import extract_markdown, extract_text_file
from app.processors.pptx import extract_pptx
from app.processors.xlsx import extract_xlsx

Processor = Callable[[Path], ExtractionResult]

PROCESSORS: dict[str, Processor] = {
    "txt": extract_text_file,
    "text": extract_text_file,
    "md": extract_markdown,
    "markdown": extract_markdown,
    "pdf": extract_pdf,
    "docx": extract_docx,
    "pptx": extract_pptx,
    "xlsx": extract_xlsx,
}

SUPPORTED_EXTENSIONS = tuple(PROCESSORS)


def extract_document(path: Path | str, extension: str) -> ExtractionResult:
    """Extract text from ``path`` using the processor for ``extension``."""
    normalized = extension.lower().lstrip(".")
    processor = PROCESSORS.get(normalized)
    if processor is None:
        return unsupported(normalized)
    return processor(Path(path))
