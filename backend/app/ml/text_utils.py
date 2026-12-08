from __future__ import annotations

import json
import re
import unicodedata
from functools import lru_cache
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent / "data"
DICTIONARY_PATH = DATA_DIR / "keywords.json"
STOPWORDS_PATH = DATA_DIR / "stopwords_id.txt"

_TOKEN_RE = re.compile(r"[^\W_]+", re.UNICODE)


def normalize(text: str) -> str:
    """NFKC-normalize, lowercase, and collapse whitespace."""
    normalized = unicodedata.normalize("NFKC", text or "").lower()
    normalized = normalized.replace("\u00a0", " ")
    return re.sub(r"\s+", " ", normalized).strip()


def tokenize(text: str) -> list[str]:
    return _TOKEN_RE.findall(normalize(text))


@lru_cache(maxsize=1)
def load_stopwords() -> frozenset[str]:
    if not STOPWORDS_PATH.is_file():
        return frozenset()
    words = {
        line.strip().lower()
        for line in STOPWORDS_PATH.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.startswith("#")
    }
    return frozenset(words)


def remove_stopwords(tokens: list[str]) -> list[str]:
    stopwords = load_stopwords()
    return [token for token in tokens if token not in stopwords]


def bigrams(tokens: list[str]) -> list[str]:
    return [f"{first} {second}" for first, second in zip(tokens, tokens[1:])]


@lru_cache(maxsize=1)
def load_dictionary() -> dict[str, Any]:
    """Load the default course keyword dictionary."""
    return json.loads(DICTIONARY_PATH.read_text(encoding="utf-8"))
