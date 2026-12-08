from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Any

from app.ml.text_utils import load_dictionary, normalize, tokenize

DEFAULT_THRESHOLDS = {
    "clear_min": 0.25,
    "ambiguous_min": 0.12,
    "dominance": 1.5,
    "ambiguous_ratio": 0.6,
}


@dataclass(frozen=True)
class CourseLike:
    id: int
    course_name: str
    course_code: str = ""


@dataclass
class Candidate:
    course_id: int
    course_name: str
    score: float
    matched_weight: float
    hits: int
    keywords: list[dict[str, Any]] = field(default_factory=list)


@dataclass
class CoursePrediction:
    label: str
    course_id: int | None
    course_name: str | None
    score: float
    candidates: list[Candidate]
    explanation: dict[str, Any]


def _matches_alias(haystack_tokens: set[str], alias: str) -> bool:
    alias_tokens = tokenize(alias)
    return bool(alias_tokens) and set(alias_tokens).issubset(haystack_tokens)


def _profile_for_course(
    course: CourseLike, dictionary: dict[str, Any]
) -> dict[str, Any] | None:
    haystack = set(
        tokenize(f"{course.course_name} {course.course_code}")
    )
    for profile in dictionary.get("courses", []):
        aliases = profile.get("aliases") or [profile["name"]]
        if any(_matches_alias(haystack, alias) for alias in aliases):
            return profile
    return None


def _count_keyword(normalized_text: str, keyword: str) -> int:
    pattern = rf"(?<!\w){re.escape(normalize(keyword))}(?!\w)"
    return len(re.findall(pattern, normalized_text))


def _score_course(
    course: CourseLike, profile: dict[str, Any], normalized_text: str
) -> Candidate:
    keywords = profile.get("keywords", {})
    total_weight = sum(float(weight) for weight in keywords.values())
    matched_weight = 0.0
    hits = 0
    matched: list[dict[str, Any]] = []

    for keyword, weight in keywords.items():
        count = _count_keyword(normalized_text, keyword)
        if count == 0:
            continue
        hits += 1
        matched_weight += float(weight)
        matched.append(
            {
                "keyword": keyword,
                "weight": float(weight),
                "count": count,
            }
        )

    if total_weight == 0:
        score = 0.0
    else:
        coverage = matched_weight / total_weight
        bonus = 1 + 0.15 * max(hits - 1, 0)
        score = min(1.0, coverage * bonus)

    matched.sort(key=lambda item: (-item["weight"], -item["count"], item["keyword"]))
    return Candidate(
        course_id=course.id,
        course_name=course.course_name,
        score=round(score, 4),
        matched_weight=matched_weight,
        hits=hits,
        keywords=matched,
    )


def classify_course(
    text: str,
    courses: list[CourseLike],
    dictionary: dict[str, Any] | None = None,
    thresholds: dict[str, float] | None = None,
) -> CoursePrediction:
    """Score user courses against weighted keyword profiles.

    The returned ``score`` is a signal strength (0-1 coverage of the matched
    profile with a small repeat bonus), never a calibrated probability.
    """
    dictionary = dictionary or load_dictionary()
    limits = {**DEFAULT_THRESHOLDS, **(thresholds or {})}
    normalized_text = normalize(text)

    candidates: list[Candidate] = []
    for course in courses:
        profile = _profile_for_course(course, dictionary)
        if profile is None:
            continue
        candidate = _score_course(course, profile, normalized_text)
        if candidate.score > 0:
            candidates.append(candidate)

    candidates.sort(key=lambda item: (-item.score, -item.matched_weight, item.course_id))
    top = candidates[0] if candidates else None
    runner_up = candidates[1] if len(candidates) > 1 else None

    if top is None or top.score < limits["ambiguous_min"]:
        label = "uncertain"
        chosen = None
        reason = (
            "Tidak cukup sinyal kata kunci untuk menentukan mata kuliah. "
            "Pilih mata kuliah secara manual."
        )
    elif top.score < limits["clear_min"]:
        if runner_up and runner_up.score >= top.score * limits["ambiguous_ratio"]:
            label = "ambiguous"
            chosen = top
            reason = (
                f"Sinyal untuk {top.course_name} dan {runner_up.course_name} "
                "terlalu berdekatan. Tinjau manual sebelum menerapkan."
            )
        else:
            label = "uncertain"
            chosen = None
            reason = (
                "Sinyal kata kunci masih lemah dan tidak cukup untuk "
                "merekomendasikan mata kuliah."
            )
    else:
        if (
            runner_up
            and runner_up.score > 0
            and top.score / runner_up.score < limits["dominance"]
        ):
            label = "ambiguous"
            chosen = top
            reason = (
                f"Skor {top.course_name} hanya sedikit di atas "
                f"{runner_up.course_name}. Hasil ditandai ambigu."
            )
        else:
            label = "clear"
            chosen = top
            reason = (
                f"Ditemukan {top.hits} sinyal kata kunci untuk "
                f"{top.course_name} ({_keyword_phrase(top)})."
            )

    explanation = {
        "reason": reason,
        "matched_keywords": top.keywords if top else [],
        "runner_up": runner_up.course_name if runner_up else None,
        "runner_up_score": runner_up.score if runner_up else None,
        "margin": (
            round(top.score - runner_up.score, 4) if top and runner_up else None
        ),
        "thresholds": limits,
        "candidates": [
            {
                "course_id": candidate.course_id,
                "course_name": candidate.course_name,
                "score": candidate.score,
                "hits": candidate.hits,
            }
            for candidate in candidates[:5]
        ],
    }

    return CoursePrediction(
        label=label,
        course_id=chosen.course_id if chosen else None,
        course_name=chosen.course_name if chosen else None,
        score=chosen.score if chosen else 0.0,
        candidates=candidates,
        explanation=explanation,
    )


def _keyword_phrase(candidate: Candidate) -> str:
    return ", ".join(item["keyword"] for item in candidate.keywords[:5])
