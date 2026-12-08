from __future__ import annotations

import logging
from pathlib import Path

from app.processors.base import ExtractionResult, success
from app.utils.text import decode_bytes, normalize_text

logger = logging.getLogger(__name__)


def extract_text_file(path: Path) -> ExtractionResult:
    data = path.read_bytes()
    return success(normalize_text(decode_bytes(data)))


def extract_markdown(path: Path) -> ExtractionResult:
    data = path.read_bytes()
    return success(normalize_text(decode_bytes(data)))
