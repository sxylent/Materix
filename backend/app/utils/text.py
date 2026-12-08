"""Shared text normalization utilities for document processing."""

import re

_SPACES = re.compile(r"[ \t\f\v\u00a0]+")
_BLANK_LINES = re.compile(r"\n{3,}")


def decode_bytes(data: bytes) -> str:
    """Decode text bytes, falling back to common Windows encodings."""
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="replace")


def normalize_text(raw: str) -> str:
    """Normalize line endings and whitespace without destroying paragraphs."""
    text = raw.replace("\r\n", "\n").replace("\r", "\n").replace("\x00", " ")
    lines = [_SPACES.sub(" ", line).strip() for line in text.split("\n")]
    normalized = "\n".join(lines)
    normalized = _BLANK_LINES.sub("\n\n", normalized)
    return normalized.strip()
