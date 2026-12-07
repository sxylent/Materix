from sqlalchemy import text

from app.core.database import engine


def test_foreign_keys_enabled():
    with engine.connect() as connection:
        assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1


def test_database_answers_select_one():
    with engine.connect() as connection:
        assert connection.execute(text("SELECT 1")).scalar() == 1
