from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable

MAX_FILENAME_LENGTH = 120

TYPE_LABELS = {
    "lecture_material": "Materi",
    "presentation": "Presentasi",
    "assignment": "Tugas",
    "quiz": "Kuis",
    "exam": "Ujian",
    "personal_notes": "Catatan",
    "reference": "Referensi",
    "other": "Dokumen",
}

_UNSAFE = re.compile(r"[^\w\s-]", re.UNICODE)
_SEPARATORS = re.compile(r"[\s_-]+")


def _clean_part(part: str | None) -> str:
    if not part:
        return ""
    normalized = unicodedata.normalize("NFKC", part)
    cleaned = _UNSAFE.sub(" ", normalized)
    words = [word for word in _SEPARATORS.split(cleaned) if word]
    return "_".join(word[:1].upper() + word[1:] for word in words)


def suggest_filename(
    course_name: str | None,
    topic: str | None,
    document_type: str | None,
    extension: str,
    existing: Iterable[str] = (),
) -> str:
    """Build ``Course_Topic_Type.ext`` with a hard length cap and collision suffix."""
    extension_key = extension.lower().lstrip(".")
    parts = [
        _clean_part(course_name),
        _clean_part(topic),
        _clean_part(TYPE_LABELS.get(document_type or "other", "Dokumen")),
    ]
    stem = "_".join(part for part in parts if part) or "Dokumen"

    max_stem = MAX_FILENAME_LENGTH - len(extension_key) - 1
    if len(stem) > max_stem:
        stem = stem[:max_stem].rstrip("_") or "Dokumen"

    taken = {name.lower() for name in existing}

    def full_name(candidate_stem: str) -> str:
        return f"{candidate_stem}.{extension_key}"

    candidate = full_name(stem)
    counter = 2
    while candidate.lower() in taken:
        suffix = f"_{counter}"
        trimmed = stem[: max(max_stem - len(suffix), 1)].rstrip("_") or "Dokumen"
        candidate = full_name(f"{trimmed}{suffix}")
        counter += 1

    return candidate
