import os
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="campusvault-test-"))
os.environ.setdefault("DATABASE_URL", f"sqlite:///{_TMP / 'test.db'}")
os.environ.setdefault("STORAGE_ROOT", str(_TMP / "uploads"))
os.environ.setdefault("EXTRACTION_INLINE", "true")
os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client
