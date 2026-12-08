from __future__ import annotations

import re
import sqlite3
from datetime import date
from typing import Any

from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.ml.text_utils import normalize
from app.schemas.search import SearchResponse, SearchResultItem

MAX_QUERY_TOKENS = 12
SNIPPET_OPEN = "<mark>"
SNIPPET_CLOSE = "</mark>"
SNIPPET_TOKENS = 24

_TOKEN_RE = re.compile(r"[^\W_]+", re.UNICODE)

_LATEST_TOPIC = (
    "(SELECT suggested_topic FROM classification_results cr "
    "WHERE cr.file_id = f.id ORDER BY cr.created_at DESC, cr.id DESC LIMIT 1)"
)

_FROM_FTS = f"""
FROM file_search
JOIN files f ON f.id = file_search.rowid
LEFT JOIN courses c ON c.id = f.course_id
LEFT JOIN document_extractions e ON e.file_id = f.id
WHERE file_search MATCH :match AND f.user_id = :user_id
"""

_SELECT_FTS = f"""
SELECT
    f.id,
    f.display_filename,
    f.original_filename,
    f.extension,
    f.mime_type,
    f.file_size,
    f.course_id,
    c.course_name,
    f.folder_id,
    f.document_type,
    {_LATEST_TOPIC} AS topic,
    e.extraction_status,
    f.uploaded_at,
    f.updated_at,
    snippet(
        file_search, 5, '{SNIPPET_OPEN}', '{SNIPPET_CLOSE}', '…', {SNIPPET_TOKENS}
    ) AS snippet,
    bm25(file_search, 10.0, 6.0, 4.0, 3.0, 2.0, 1.0) AS rank
"""

_HAYSTACK = f"""
LOWER(
    f.display_filename || ' ' || f.original_filename || ' ' ||
    COALESCE(c.course_name, '') || ' ' || COALESCE(f.document_type, '') || ' ' ||
    COALESCE({_LATEST_TOPIC}, '') || ' ' || COALESCE(e.extracted_text, '')
)
"""

_FROM_LIKE = f"""
FROM files f
LEFT JOIN courses c ON c.id = f.course_id
LEFT JOIN document_extractions e ON e.file_id = f.id
WHERE f.user_id = :user_id
"""

_SELECT_LIKE = f"""
SELECT
    f.id,
    f.display_filename,
    f.original_filename,
    f.extension,
    f.mime_type,
    f.file_size,
    f.course_id,
    c.course_name,
    f.folder_id,
    f.document_type,
    {_LATEST_TOPIC} AS topic,
    e.extraction_status,
    f.uploaded_at,
    f.updated_at,
    COALESCE(e.extracted_text, '') AS extracted_text,
    0.0 AS rank
"""


def build_match_query(raw_query: str) -> str | None:
    """Turn free text into a safe FTS5 prefix query."""
    tokens = _TOKEN_RE.findall(normalize(raw_query))[:MAX_QUERY_TOKENS]
    if not tokens:
        return None
    return " AND ".join(f'"{token}"*' for token in tokens)


def _token_search_terms(raw_query: str) -> list[str]:
    return _TOKEN_RE.findall(normalize(raw_query))[:MAX_QUERY_TOKENS]


def _filter_clauses(
    course_id: int | None,
    extension: str | None,
    date_from: date | None,
    date_to: date | None,
) -> tuple[list[str], dict[str, Any]]:
    clauses: list[str] = []
    params: dict[str, Any] = {}
    if course_id is not None:
        clauses.append("f.course_id = :course_id")
        params["course_id"] = course_id
    if extension:
        clauses.append("LOWER(f.extension) = :extension")
        params["extension"] = extension.lower().lstrip(".")
    if date_from is not None:
        clauses.append("date(f.uploaded_at) >= :date_from")
        params["date_from"] = date_from.isoformat()
    if date_to is not None:
        clauses.append("date(f.uploaded_at) <= :date_to")
        params["date_to"] = date_to.isoformat()
    return clauses, params


def _order_clause(sort: str, order: str, *, engine: str) -> str:
    direction = "ASC" if order.lower() == "asc" else "DESC"
    if sort == "name":
        return f"LOWER(f.display_filename) {direction}, f.id {direction}"
    if sort == "size":
        return f"f.file_size {direction}, f.id {direction}"
    if sort == "date" or engine == "like":
        return f"f.uploaded_at {direction}, f.id {direction}"
    return "rank ASC, f.id DESC"


def _fallback_snippet(content: str, terms: list[str]) -> str:
    if not content:
        return ""
    lowered = content.lower()
    positions = [lowered.find(term) for term in terms if lowered.find(term) >= 0]
    if not positions:
        return content[:240].strip()
    start = max(min(positions) - 80, 0)
    end = min(start + 240, len(content))
    snippet = content[start:end].strip()
    for term in sorted(set(terms), key=len, reverse=True):
        snippet = re.sub(
            re.escape(term),
            lambda match: f"{SNIPPET_OPEN}{match.group(0)}{SNIPPET_CLOSE}",
            snippet,
            flags=re.IGNORECASE,
        )
    return f"…{snippet}…" if start > 0 else f"{snippet}…"


def _to_item(
    row: dict[str, Any], *, snippet: str | None = None
) -> SearchResultItem:
    data = dict(row)
    data.pop("rank", None)
    stored = data.pop("extracted_text", "")
    if snippet is None:
        snippet = data.pop("snippet", "") or stored
    else:
        data.pop("snippet", None)
    data["snippet"] = snippet or data.get("display_filename", "")
    return SearchResultItem.model_validate(data)


def search_files(
    db: Session,
    user_id: int,
    query: str,
    *,
    course_id: int | None = None,
    extension: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    sort: str = "relevance",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> SearchResponse:
    terms = _token_search_terms(query)
    if not terms:
        return SearchResponse(
            items=[],
            total=0,
            page=page,
            page_size=page_size,
            query=query,
            engine="none",
        )

    filters, filter_params = _filter_clauses(
        course_id, extension, date_from, date_to
    )
    filter_sql = "".join(f" AND {clause}" for clause in filters)
    offset = (page - 1) * page_size

    match = build_match_query(query)
    if match is not None:
        params = {"match": match, "user_id": user_id, **filter_params}
        try:
            total = db.execute(
                text(f"SELECT COUNT(*) {_FROM_FTS}{filter_sql}"), params
            ).scalar_one()
            rows = db.execute(
                text(
                    f"{_SELECT_FTS}{_FROM_FTS}{filter_sql}"
                    f" ORDER BY {_order_clause(sort, order, engine='fts5')}"
                    " LIMIT :limit OFFSET :offset"
                ),
                {**params, "limit": page_size, "offset": offset},
            ).mappings()
            return SearchResponse(
                items=[_to_item(dict(row)) for row in rows],
                total=total,
                page=page,
                page_size=page_size,
                query=query,
                engine="fts5",
            )
        except (OperationalError, sqlite3.OperationalError):
            pass

    like_params = {"user_id": user_id, **filter_params}
    like_clauses: list[str] = []
    for index, term in enumerate(terms):
        like_clauses.append(f"{_HAYSTACK} LIKE :term{index}")
        like_params[f"term{index}"] = f"%{term}%"
    like_where = "".join(f" AND {clause}" for clause in like_clauses)

    total = db.execute(
        text(f"SELECT COUNT(*) {_FROM_LIKE}{filter_sql}{like_where}"), like_params
    ).scalar_one()
    rows = db.execute(
        text(
            f"{_SELECT_LIKE}{_FROM_LIKE}{filter_sql}{like_where}"
            f" ORDER BY {_order_clause(sort, order, engine='like')}"
            " LIMIT :limit OFFSET :offset"
        ),
        {**like_params, "limit": page_size, "offset": offset},
    ).mappings()

    items: list[SearchResultItem] = []
    for row in rows:
        data = dict(row)
        snippet = _fallback_snippet(data.pop("extracted_text", ""), terms)
        items.append(_to_item(data, snippet=snippet))

    return SearchResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        query=query,
        engine="like",
    )
