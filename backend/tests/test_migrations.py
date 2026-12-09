from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


CORE_TABLES = {
    "users",
    "semesters",
    "courses",
    "folders",
    "files",
    "document_extractions",
    "classification_results",
    "assignments",
    "assignment_files",
}

STUDY_TABLES = {"summaries", "flashcard_sets", "flashcards"}


def _migrated_tables(tmp_path, monkeypatch) -> set[str]:
    monkeypatch.chdir(Path(__file__).resolve().parents[1])

    db_path = tmp_path / "migration.db"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(config, "head")

    return set(inspect(create_engine(f"sqlite:///{db_path}")).get_table_names())


def test_upgrade_head_creates_version_table(tmp_path, monkeypatch):
    tables = _migrated_tables(tmp_path, monkeypatch)
    assert "alembic_version" in tables


def test_upgrade_head_creates_all_core_tables(tmp_path, monkeypatch):
    tables = _migrated_tables(tmp_path, monkeypatch)
    missing = CORE_TABLES - tables
    assert not missing, f"missing tables after upgrade: {sorted(missing)}"


def test_upgrade_head_does_not_create_removed_study_tables(tmp_path, monkeypatch):
    tables = _migrated_tables(tmp_path, monkeypatch)
    assert tables.isdisjoint(STUDY_TABLES)
