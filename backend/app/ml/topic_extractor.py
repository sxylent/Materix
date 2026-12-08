from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

from app.ml.text_utils import bigrams, normalize, remove_stopwords, tokenize


@dataclass(frozen=True)
class TopicCandidate:
    term: str
    score: float


def extract_topics(text: str, limit: int = 3) -> list[str]:
    """Rank topic candidates from frequency and repeated bigrams."""
    tokens = remove_stopwords(tokenize(text))
    words = [token for token in tokens if len(token) >= 4 and not token.isdigit()]
    if not words:
        return []

    word_counts = Counter(words)
    pair_counts = Counter(
        pair
        for pair in bigrams(words)
        if all(len(part) >= 4 for part in pair.split())
    )

    scores: Counter[str] = Counter()
    for term, count in word_counts.items():
        scores[term] += float(count)
    for term, count in pair_counts.items():
        if count >= 2:
            scores[term] += count * 1.5

    ranked = sorted(
        scores.items(), key=lambda item: (-item[1], -len(item[0]), item[0])
    )

    topics: list[str] = []
    for term, _score in ranked:
        pretty = " ".join(word.capitalize() for word in term.split())
        if pretty.lower() not in {topic.lower() for topic in topics}:
            topics.append(pretty)
        if len(topics) >= limit:
            break
    return topics
