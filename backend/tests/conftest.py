import os
import shutil
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="campusvault-test-"))
os.environ.setdefault("DATABASE_URL", f"sqlite:///{_TMP / 'test.db'}")
os.environ.setdefault("STORAGE_ROOT", str(_TMP / "uploads"))
os.environ.setdefault("EXTRACTION_INLINE", "true")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("MAX_UPLOAD_SIZE_MB", "1")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import SessionLocal, engine
from app.core.search_index import FTS_TABLE, ensure_search_index
from app.main import app
from app.models import Base


@pytest.fixture(autouse=True)
def _schema():
    Base.metadata.create_all(bind=engine)
    with engine.begin() as connection:
        ensure_search_index(connection)
    yield
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())
        connection.execute(text(f"DELETE FROM {FTS_TABLE}"))
    shutil.rmtree(get_settings().storage_root, ignore_errors=True)


@pytest.fixture()
def db_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
