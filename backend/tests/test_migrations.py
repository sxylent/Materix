from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_upgrade_head_creates_version_table(tmp_path, monkeypatch):
    monkeypatch.chdir(Path(__file__).resolve().parents[1])

    db_path = tmp_path / "migration.db"
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path}")
    command.upgrade(config, "head")

    tables = inspect(create_engine(f"sqlite:///{db_path}")).get_table_names()
    assert "alembic_version" in tables
