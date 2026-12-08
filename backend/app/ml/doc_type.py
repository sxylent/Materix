from __future__ import annotations

import re
from dataclasses import dataclass

from app.ml.text_utils import normalize

DOCUMENT_TYPES = (
    "lecture_material",
    "presentation",
    "assignment",
    "quiz",
    "exam",
    "personal_notes",
    "reference",
    "other",
)

FILENAME_RULES: tuple[tuple[str, str, float], ...] = (
    ("exam", r"\b(uts|uas|ujian|exam|midterm|final)\b", 3.0),
    ("quiz", r"\b(kuis|quiz)\b", 3.0),
    ("assignment", r"\b(tugas|assignment|homework|pr)\b", 3.0),
    ("personal_notes", r"\b(catatan|notes|notulen)\b", 3.0),
    ("presentation", r"\b(slide|presentasi|presentation|ppt)\b", 3.0),
    ("lecture_material", r"\b(materi|lecture|kuliah|pertemuan|modul|handout)\b", 3.0),
    ("reference", r"\b(referensi|reference|jurnal|journal|buku|book|paper|artikel)\b", 3.0),
)

CONTENT_RULES: tuple[tuple[str, tuple[str, ...], float], ...] = (
    ("exam", ("uts", "uas", "ujian", "soal ujian"), 1.0),
    ("quiz", ("kuis", "quiz"), 1.0),
    ("assignment", ("tugas", "jawablah", "kerjakan"), 0.75),
    ("personal_notes", ("catatan", "rangkuman pribadi"), 0.75),
    ("lecture_material", ("materi", "pertemuan", "modul"), 0.5),
)

EXTENSION_RULES: dict[str, tuple[str, float]] = {
    "pptx": ("presentation", 4.0),
}

TIE_PRIORITY = {
    "exam": 0,
    "quiz": 1,
    "assignment": 2,
    "presentation": 3,
    "personal_notes": 4,
    "lecture_material": 5,
    "reference": 6,
    "other": 7,
}

SIGNAL_LABELS = {
    "exam": "ujian",
    "quiz": "kuis",
    "assignment": "tugas",
    "personal_notes": "catatan",
    "presentation": "presentasi",
    "lecture_material": "materi kuliah",
    "reference": "referensi",
}

_SEPARATORS = re.compile(r"[_\-\.]+")
_LETTER_DIGIT_BREAK = re.compile(r"(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])")


def _normalize_filename(filename: str) -> str:
    """Turn ``Materi_14.pdf`` / ``materi14`` into space-separated words."""
    spaced = _SEPARATORS.sub(" ", normalize(filename))
    spaced = _LETTER_DIGIT_BREAK.sub(" ", spaced)
    return re.sub(r"\s+", " ", spaced).strip()


@dataclass(frozen=True)
class DocTypePrediction:
    value: str
    score: float
    signals: list[str]


def classify_document_type(
    filename: str, extension: str, text: str = ""
) -> DocTypePrediction:
    normalized_filename = _normalize_filename(filename)
    normalized_text = normalize(text)
    scores: dict[str, float] = {}
    signals: dict[str, list[str]] = {}

    def add(value: str, weight: float, signal: str) -> None:
        scores[value] = scores.get(value, 0.0) + weight
        signals.setdefault(value, []).append(signal)

    for value, pattern, weight in FILENAME_RULES:
        if re.search(pattern, normalized_filename):
            add(
                value,
                weight,
                f"nama berkas memuat penanda {SIGNAL_LABELS.get(value, value)}",
            )

    for value, keywords, weight in CONTENT_RULES:
        for keyword in keywords:
            if re.search(rf"(?<!\w){re.escape(keyword)}(?!\w)", normalized_text):
                add(value, weight, f"isi dokumen memuat '{keyword}'")
                break

    extension_key = extension.lower().lstrip(".")
    extension_rule = EXTENSION_RULES.get(extension_key)
    if extension_rule:
        value, weight = extension_rule
        add(value, weight, f"ekstensi .{extension_key}")

    if not scores:
        return DocTypePrediction(value="other", score=0.0, signals=[])

    best_value, best_score = max(
        scores.items(),
        key=lambda item: (item[1], -TIE_PRIORITY.get(item[0], 99)),
    )
    return DocTypePrediction(
        value=best_value,
        score=round(best_score, 2),
        signals=signals.get(best_value, []),
    )
