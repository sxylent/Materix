# Phase 1 — Project Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the CampusVault monorepo so the Next.js frontend and FastAPI backend run together, `/api/health` proves SQLite connectivity, Alembic applies a baseline migration, and the repository is ready for incremental phases.

**Architecture:** `frontend/` (Next.js 16 App Router) calls `backend/` (FastAPI) over REST with credentials. Backend exposes `/api/health`, reads settings from `.env` via pydantic-settings, and owns the SQLite engine with foreign keys enabled. Alembic is configured against the same `Base` metadata. Local storage and data directories are created on startup and kept out of git.

**Tech Stack:** Python 3.14, FastAPI, Pydantic v2 + pydantic-settings, SQLAlchemy 2.x, Alembic, SQLite; pytest + httpx TestClient; Next.js 16, TypeScript, Tailwind 4, npm.

**Spec:** `plan.md` §14 Phase 1. Design decisions: `docs/architecture.md`. Task overview: `docs/superpowers/plans/2026-12-07-campusvault-master.md`.

## Global Constraints

- Work from `D:\Project-Matkul`; backend commands run in `backend/`, frontend in `frontend/`.
- Python 3.14 venv at `backend/.venv`; all Python commands use it explicitly.
- No paid services, no external AI; nothing beyond the approved dependency list.
- UI copy in Bahasa Indonesia; code identifiers/comments in English.
- Never commit `.env`, databases, uploaded files, model artifacts, or virtualenvs.
- Every step's verification must actually run; paste real output in the phase report.

## File Structure (Phase 1 only)

```
.gitignore
README.md
backend/
  .env.example
  requirements.txt
  pytest.ini
  app/__init__.py
  app/main.py
  app/core/__init__.py
  app/core/config.py
  app/core/database.py
  app/core/errors.py
  app/api/__init__.py
  app/api/router.py
  app/api/routes/__init__.py
  app/api/routes/health.py
  app/schemas/__init__.py
  app/schemas/common.py
  app/models/__init__.py        # Base only in Phase 1
  alembic.ini
  alembic/env.py
  alembic/script.py.mako
  alembic/versions/0001_initial.py
  tests/conftest.py
  tests/test_health.py
  tests/test_database.py
  tests/test_migrations.py
frontend/
  .env.local.example
  app/page.tsx
  app/layout.tsx               # generated, copy adjusted
  app/globals.css              # generated
  components/system/backend-status-card.tsx
  lib/api.ts
  lib/format.ts
  types/api.ts
```

---

### Task 1.1: Repository hygiene, environment templates, dependencies

**Files:**
- Create: `.gitignore`, `README.md`, `backend/.env.example`, `frontend/.env.local.example`, `backend/requirements.txt`, `backend/pytest.ini`

**Interfaces:**
- Produces: the exact dependency set later phases rely on; documented env variable names matching `Settings` in Task 1.2.

- [ ] **Step 1: Initialize git and write `.gitignore`**

```bash
git init -b main
```

`.gitignore` must cover: `backend/.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/`, `backend/.env`, `backend/data/`, `backend/storage/`, `frontend/node_modules/`, `frontend/.next/`, `frontend/.env*.local`, `.DS_Store`, `Thumbs.db`, `*.log`.

- [ ] **Step 2: Write `backend/requirements.txt`**

Use the pinned ranges from `docs/architecture.md` §9 (fastapi, uvicorn[standard], pydantic, pydantic-settings, email-validator, sqlalchemy, alembic, python-multipart, PyJWT, bcrypt, pymupdf, python-docx, python-pptx, openpyxl, scikit-learn, joblib, pytest, httpx).

- [ ] **Step 3: Write `backend/.env.example`**

Copy the block from `docs/architecture.md` §8 verbatim. `SECRET_KEY` stays a placeholder.

- [ ] **Step 4: Write `frontend/.env.local.example`**

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

- [ ] **Step 5: Write `backend/pytest.ini`**

```ini
[pytest]
testpaths = tests
pythonpath = .
addopts = -q
```

- [ ] **Step 6: Create the venv and install dependencies**

Run in `backend/`:

```bash
python -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\pip install -r requirements.txt
```

Expected: install completes with no resolution errors (all wheels verified available for cp314).

- [ ] **Step 7: Write README skeleton**

Title, one-paragraph description, tech stack list, "Status: Phase 1 in progress", links to `docs/architecture.md`. Full quickstart comes in Task 1.5.

- [ ] **Step 8: Commit**

```bash
git add .gitignore README.md backend/.env.example backend/requirements.txt backend/pytest.ini frontend/.env.local.example
git commit -m "chore: initialize repository and dependency manifests"
```

---

### Task 1.2: Backend skeleton, SQLite engine, error envelope, health endpoint

**Files:**
- Create: `backend/app/__init__.py`, `backend/app/main.py`
- Create: `backend/app/core/config.py`, `backend/app/core/database.py`, `backend/app/core/errors.py`
- Create: `backend/app/api/router.py`, `backend/app/api/routes/health.py`
- Create: `backend/app/schemas/common.py`, `backend/app/models/__init__.py` (declares `Base` only)
- Create: `backend/tests/conftest.py`, `backend/tests/test_health.py`, `backend/tests/test_database.py`

**Interfaces:**
- Produces: `get_settings() -> Settings` (cached); `Settings.database_url`, `.storage_root`, `.cors_origin_list`, `.max_upload_size_bytes`, `.cookie_name`, `.cookie_secure`, `.access_token_expire_minutes`, `.extraction_inline`, `.ml_model_dir`.
- Produces: `Base`, `engine`, `SessionLocal`, `get_db() -> Generator[Session, None, None]`, `init_db()` (mkdirs only).
- Produces: `AppError(status_code: int, code: str, message: str, details: Any | None = None)` and `error_response(code, message, details)`.
- Produces: `GET /api/health → {"status": "ok", "service": "campusvault-api", "version": "0.1.0", "database": "ok"}`.
- Consumes: env vars from Task 1.1.

- [ ] **Step 1: Write failing tests**

`backend/tests/conftest.py` must set env vars **before** importing app modules, so the engine points at a temp database:

```python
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
    with TestClient(app) as c:
        yield c
```

`tests/test_health.py`:

```python
def test_health_returns_ok(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "campusvault-api"
    assert body["database"] == "ok"

def test_unknown_route_uses_error_envelope(client):
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"
```

`tests/test_database.py`:

```python
from sqlalchemy import text
from app.core.database import engine

def test_foreign_keys_enabled():
    with engine.connect() as connection:
        assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1

def test_database_answers_select_one():
    with engine.connect() as connection:
        assert connection.execute(text("SELECT 1")).scalar() == 1
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend; .venv\Scripts\pytest tests/test_health.py tests/test_database.py -v`

Expected: collection/import error because `app.main` does not exist yet.

- [ ] **Step 3: Implement `core/config.py`**

```python
class Settings(BaseSettings):
    app_name: str = "CampusVault"
    app_env: str = "development"
    api_prefix: str = "/api"
    database_url: str = "sqlite:///./data/app.db"
    secret_key: str = "dev-only-change-me"
    access_token_expire_minutes: int = 10080
    cookie_name: str = "campusvault_session"
    cookie_secure: bool = False
    cors_origins: str = "http://localhost:3000"
    storage_root: Path = Path("./storage/uploads")
    max_upload_size_mb: int = 25
    extraction_inline: bool = False
    ml_model_dir: Path = Path("./data/models")

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

@lru_cache
def get_settings() -> Settings: ...
```

`cors_origins` is a plain string so `.env` stays comma-separated (pydantic-settings would try JSON for `list[str]`).

- [ ] **Step 4: Implement `core/database.py`**

Create engine with `connect_args={"check_same_thread": False}`, register a `connect` event that runs `PRAGMA foreign_keys=ON` and `PRAGMA journal_mode=WAL`, build `SessionLocal`, and yield sessions in `get_db()` (`try/finally: db.close()`). `init_db()` creates `settings.storage_root` and the SQLite parent directory.

- [ ] **Step 5: Implement `core/errors.py`, `schemas/common.py`, health route**

- `ErrorBody {code, message, details}` and `ErrorEnvelope {error}` schemas.
- `AppError` plus FastAPI handlers for `AppError` and `HTTPException`, both emitting `{"error": {...}}`; add a `RequestValidationError` handler returning 422 with code `validation_error` and Indonesian message `"Data yang dikirim tidak valid."`.
- Register a `StarletteHTTPException` handler so unknown routes produce code `not_found` (404) / `method_not_allowed` (405).

- [ ] **Step 6: Implement `main.py` + router**

`create_app()` factory: create app with `title=settings.app_name`, add `CORSMiddleware` (`allow_origins=settings.cors_origin_list`, `allow_credentials=True`, methods/headers limited to needed values), register handlers, include router with prefix `/api`, and a `lifespan` that calls `init_db()`. Export module-level `app = create_app()`.

- [ ] **Step 7: Run tests**

Run: `cd backend; .venv\Scripts\pytest tests/test_health.py tests/test_database.py -v`

Expected: 4 passed. If the 404 envelope test fails, confirm the Starlette handler is registered and returns `application/json`.

- [ ] **Step 8: Commit**

```bash
git add backend/app backend/tests
git commit -m "feat(backend): add settings, database engine, error envelope, health endpoint"
```

---

### Task 1.3: Alembic baseline

**Files:**
- Create: `backend/alembic.ini`, `backend/alembic/env.py`, `backend/alembic/script.py.mako`, `backend/alembic/versions/0001_initial.py`
- Create: `backend/tests/test_migrations.py`

**Interfaces:**
- Consumes: `Base.metadata` and `get_settings()` from Task 1.2.
- Produces: `alembic upgrade head` creates `alembic_version`; later phases add revisions on top of `0001`.

- [ ] **Step 1: Write the failing test**

```python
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
```

- [ ] **Step 2: Run it and confirm failure**

Run: `cd backend; .venv\Scripts\pytest tests/test_migrations.py -v`
Expected: FAIL — `alembic.ini` missing.

- [ ] **Step 3: Initialize Alembic**

Run: `cd backend; .venv\Scripts\alembic init alembic`
Then edit `alembic.ini`: set `script_location = alembic`, leave `sqlalchemy.url` empty (value comes from env.py), set `prepend_sys_path = .`.

- [ ] **Step 4: Wire `alembic/env.py`**

Import `Base` from `app.models` and `get_settings`. Resolve URL as `config.get_main_option("sqlalchemy.url") or get_settings().database_url` so the test can override it. Set `target_metadata = Base.metadata`, `render_as_batch=True`, `compare_type=True`, and use the sync engine URL as-is (no async).

- [ ] **Step 5: Create the empty baseline revision**

Run: `cd backend; .venv\Scripts\alembic revision -m "initial baseline"`
Rename the generated file to `0001_initial.py` and set its `revision = "0001"`, `down_revision = None`; keep `upgrade()/downgrade()` as `pass` (no models exist yet). Fix the generated revision id references accordingly.

- [ ] **Step 6: Run the test and the real migration**

```bash
cd backend
.venv\Scripts\pytest tests/test_migrations.py -v
.venv\Scripts\alembic upgrade head
```

Expected: test passes; `backend/data/app.db` exists and contains `alembic_version`.

- [ ] **Step 7: Commit**

```bash
git add backend/alembic.ini backend/alembic backend/tests/test_migrations.py
git commit -m "feat(backend): configure alembic with baseline migration"
```

---

### Task 1.4: Frontend scaffold, API client, live health card

**Files:**
- Create: `frontend/` (via create-next-app)
- Create: `frontend/lib/api.ts`, `frontend/lib/format.ts`, `frontend/types/api.ts`
- Create: `frontend/components/system/backend-status-card.tsx`
- Modify: `frontend/app/page.tsx`, `frontend/app/layout.tsx`, `frontend/app/globals.css`

**Interfaces:**
- Produces: `ApiError` (`status`, `code`, `details`), `API_BASE_URL`, `apiFetch<T>(path: string, init?: RequestInit): Promise<T>`.
- Produces: `HealthResponse {status: string; service: string; version: string; database: string}`.
- Consumes: `GET /api/health` from Task 1.2.

- [ ] **Step 1: Scaffold the app**

From `D:\Project-Matkul`:

```bash
npx create-next-app@latest frontend --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm
```

Accept defaults that keep App Router + TypeScript + Tailwind. Verify `frontend/app/page.tsx` and `layout.tsx` exist and `frontend/package.json` has `next` 16.x.

- [ ] **Step 2: Implement the API client**

`lib/api.ts`:

```ts
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T>
```

Behavior: always `credentials: "include"`; don't force `Content-Type` when body is `FormData`; on non-2xx, parse `{error:{code,message,details}}` and throw `ApiError`; on network failure throw `ApiError(0, "network_error", "Tidak dapat terhubung ke server.")`.

`types/api.ts` holds `ApiErrorEnvelope` and `HealthResponse`. `lib/format.ts` gets `formatBytes` and `formatDateTime` (Indonesian locale) used from Phase 2 onward.

- [ ] **Step 3: Build the health card**

`components/system/backend-status-card.tsx` is a client component: on mount, calls `apiFetch<HealthResponse>("/api/health")`, shows `Memeriksa koneksi...`, then either `Backend terhubung (v{version})` with database status, or the Indonesian error message. No fake success state.

- [ ] **Step 4: Replace the home page**

`app/page.tsx` is a server component with `export const dynamic = "force-dynamic"`; it fetches health with `cache: "no-store"` inside try/catch (build must succeed with backend down) and renders a minimal Phase 1 screen: product name, short description, backend status (server result), then `<BackendStatusCard />` to prove browser-side CORS + credentials. Keep the generated fonts/globals; no dashboard UI yet.

- [ ] **Step 5: Verify build and live connection**

```bash
cd frontend
npm run lint
npm run build
```

Start backend (`cd backend; .venv\Scripts\uvicorn app.main:app --reload --port 8000`) and frontend (`npm run dev`), open `http://localhost:3000`. Expected: page shows backend connected; with backend stopped, both indicators show an honest failure message.

- [ ] **Step 6: Commit**

```bash
git add frontend
git commit -m "feat(frontend): scaffold next app with api client and health check"
```

---

### Task 1.5: README quickstart, smoke test, milestone report

**Files:**
- Modify: `README.md`
- Create: `docs/runbook.md` (initial section: local development)

**Interfaces:**
- Produces: reproducible startup commands used by every later phase.

- [ ] **Step 1: Document prerequisites and setup**

README must include: prerequisites (Node 24+, Python 3.14+, git), backend setup (venv, pip install, copy `.env.example` → `.env`, `alembic upgrade head`, uvicorn command), frontend setup (npm install, copy env example, npm run dev), URLs (`3000`, `8000`, `8000/docs`), and a troubleshooting note for port conflicts and the Python launcher on Windows.

- [ ] **Step 2: Run the full smoke test**

```bash
cd backend
.venv\Scripts\pytest -v
.venv\Scripts\alembic upgrade head
.venv\Scripts\uvicorn app.main:app --port 8000
```

In a second terminal:

```powershell
curl.exe http://localhost:8000/api/health
curl.exe http://localhost:8000/docs -o NUL -w "%{http_code}"
```

Expected: 5+ tests pass; health returns `"database":"ok"`; `/docs` returns 200. Then `cd frontend; npm run build` and a browser check at `localhost:3000`.

- [ ] **Step 3: Commit and report**

```bash
git add README.md docs/runbook.md
git commit -m "docs: add phase 1 quickstart and runbook"
```

Report to the user: implemented features, created/changed files, actual test output, known limitations (e.g. auth not present yet), and that Phase 2 starts next.

---

## Phase 1 Acceptance Checklist

- [ ] `backend/.venv` Python is 3.14; `pip install -r requirements.txt` succeeded.
- [ ] `pytest` green (health, DB pragma, migrations).
- [ ] `alembic upgrade head` creates `data/app.db` with `alembic_version`.
- [ ] `GET /api/health` returns the exact documented shape; unknown route returns the error envelope.
- [ ] Frontend build/lint pass; page reflects live backend state and an honest failure when it is down.
- [ ] `.env` files, DB, storage, `node_modules`, `.next`, venv are untracked.
- [ ] README commands reproduce a clean startup.
