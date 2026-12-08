"""SQLite FTS5 index shared by Alembic and the test schema.

The index is a derived table: every write to ``files``,
``document_extractions``, ``classification_results``, or ``courses`` keeps it
in sync through triggers. ``rowid`` always equals ``files.id`` so callers can
join without storing a duplicate identifier column.
"""

from __future__ import annotations

from sqlalchemy import Connection, text

FTS_TABLE = "file_search"

CREATE_FTS_TABLE = f"""
CREATE VIRTUAL TABLE IF NOT EXISTS {FTS_TABLE} USING fts5(
    display_filename,
    original_filename,
    course_name,
    topic,
    document_type,
    extracted_text,
    tokenize = 'unicode61 remove_diacritics 2'
)
"""

_LATEST_TOPIC = (
    "COALESCE((SELECT suggested_topic FROM classification_results "
    "WHERE file_id = {column} AND suggested_topic IS NOT NULL "
    "ORDER BY created_at DESC, id DESC LIMIT 1), '')"
)

INSERT_FTS_ROW = f"""
INSERT INTO {FTS_TABLE}(
    rowid, display_filename, original_filename, course_name, topic,
    document_type, extracted_text
)
VALUES (
    new.id,
    COALESCE(new.display_filename, ''),
    COALESCE(new.original_filename, ''),
    COALESCE((SELECT course_name FROM courses WHERE id = new.course_id), ''),
    {_LATEST_TOPIC.format(column="new.id")},
    COALESCE(new.document_type, ''),
    COALESCE((SELECT extracted_text FROM document_extractions WHERE file_id = new.id), '')
)
"""

TRIGGERS = (
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_files_ai
    AFTER INSERT ON files
    BEGIN
        {INSERT_FTS_ROW};
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_files_au
    AFTER UPDATE ON files
    BEGIN
        DELETE FROM {FTS_TABLE} WHERE rowid = old.id;
        {INSERT_FTS_ROW};
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_files_ad
    AFTER DELETE ON files
    BEGIN
        DELETE FROM {FTS_TABLE} WHERE rowid = old.id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_extractions_ai
    AFTER INSERT ON document_extractions
    BEGIN
        UPDATE {FTS_TABLE}
        SET extracted_text = COALESCE(new.extracted_text, '')
        WHERE rowid = new.file_id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_extractions_au
    AFTER UPDATE ON document_extractions
    BEGIN
        UPDATE {FTS_TABLE}
        SET extracted_text = COALESCE(new.extracted_text, '')
        WHERE rowid = new.file_id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_extractions_ad
    AFTER DELETE ON document_extractions
    BEGIN
        UPDATE {FTS_TABLE} SET extracted_text = '' WHERE rowid = old.file_id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_courses_au
    AFTER UPDATE OF course_name ON courses
    BEGIN
        UPDATE {FTS_TABLE}
        SET course_name = COALESCE(new.course_name, '')
        WHERE rowid IN (SELECT id FROM files WHERE course_id = new.id);
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_classifications_ai
    AFTER INSERT ON classification_results
    BEGIN
        UPDATE {FTS_TABLE}
        SET topic = {_LATEST_TOPIC.format(column="new.file_id")}
        WHERE rowid = new.file_id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_classifications_au
    AFTER UPDATE ON classification_results
    BEGIN
        UPDATE {FTS_TABLE}
        SET topic = {_LATEST_TOPIC.format(column="new.file_id")}
        WHERE rowid = new.file_id;
    END
    """,
    f"""
    CREATE TRIGGER IF NOT EXISTS trg_file_search_classifications_ad
    AFTER DELETE ON classification_results
    BEGIN
        UPDATE {FTS_TABLE}
        SET topic = {_LATEST_TOPIC.format(column="old.file_id")}
        WHERE rowid = old.file_id;
    END
    """,
)

DROP_TRIGGERS = tuple(
    f"DROP TRIGGER IF EXISTS {name}"
    for name in (
        "trg_file_search_files_ai",
        "trg_file_search_files_au",
        "trg_file_search_files_ad",
        "trg_file_search_extractions_ai",
        "trg_file_search_extractions_au",
        "trg_file_search_extractions_ad",
        "trg_file_search_courses_au",
        "trg_file_search_classifications_ai",
        "trg_file_search_classifications_au",
        "trg_file_search_classifications_ad",
    )
)

DDL_STATEMENTS = (CREATE_FTS_TABLE, *TRIGGERS)


def ensure_search_index(connection: Connection) -> None:
    for statement in DDL_STATEMENTS:
        connection.execute(text(statement))


def rebuild_search_index(connection: Connection) -> None:
    """Recreate every row from the source tables (used after upgrades)."""
    connection.execute(text(f"DELETE FROM {FTS_TABLE}"))
    connection.execute(
        text(
            f"""
            INSERT INTO {FTS_TABLE}(
                rowid, display_filename, original_filename, course_name,
                topic, document_type, extracted_text
            )
            SELECT
                f.id,
                COALESCE(f.display_filename, ''),
                COALESCE(f.original_filename, ''),
                COALESCE(c.course_name, ''),
                {_LATEST_TOPIC.format(column="f.id")},
                COALESCE(f.document_type, ''),
                COALESCE(e.extracted_text, '')
            FROM files f
            LEFT JOIN courses c ON c.id = f.course_id
            LEFT JOIN document_extractions e ON e.file_id = f.id
            """
        )
    )
