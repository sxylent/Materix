# CampusVault Implementation Plan (Master)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Phase 1 detail lives in `docs/superpowers/plans/2026-12-07-phase-1-foundation.md`; each later phase is expanded into its own step-level file before it starts.

**Goal:** Build CampusVault — a locally-run academic file management app with upload/organization, local text extraction and classification, full-text search, preview, summaries, flashcards, and assignment tracking.

**Architecture:** Next.js 16 App Router frontend talking over REST to a FastAPI service-layer backend, SQLite (FK ON, FTS5) via SQLAlchemy/Alembic, local UUID-named file storage, and a modular local intelligence layer (processors + rule engine + optional TF-IDF/MultinomialNB).

**Tech Stack:** Python 3.14, FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, SQLite/FTS5, PyMuPDF, python-docx, python-pptx, openpyxl, scikit-learn; Next.js 16, TypeScript, Tailwind 4, Lucide, shadcn/ui primitives; pytest + httpx TestClient.

**Spec:** `plan.md` (root). Design decisions: `docs/architecture.md`.

## Global Constraints

- Python **3.14** in `backend/.venv`; Node **24** + npm **11**; ports **3000** (FE) and **8000** (BE).
- No paid APIs, no external LLM/AI service, no cloud storage. Everything runs locally.
- All user-facing UI text in **Bahasa Indonesia**; identifiers, code comments, DB fields in English.
- Every user-owned query is scoped by `user_id`; accessing another user's resource returns **404**.
- Never expose filesystem paths or raw backend exceptions to the client; errors use `{"error":{"code","message","details"}}` with Indonesian messages.
- Uploads: UUID storage filenames, extension + MIME + size validation, SHA-256 duplicate detection, no overwrite, cleanup of orphans.
- No fake statistics, no dead buttons, no mock data standing in for backend behavior.
- Classification never changes a file's course/folder/filename without explicit user Accept; scores are "signal scores", never probabilities.
- Physical files are never renamed; only `display_filename` changes after approval.
- TypeScript strict; Python type hints on all public functions; Pydantic response schemas.
- Each task ends with verification (pytest, build, or a documented command) and a git commit.
- Do not claim completion without real command output. Report known limitations per phase.

## Review Focus

1. Uploading a file whose SHA-256 already exists for the same user → no overwrite, no duplicate row, clear duplicate result, and upload proceeds only when the user forces it. (Phase 4)
2. Upload with a wrong extension, mismatched MIME, or size over the limit → 4xx with an Indonesian message and **no orphan file left on disk**. (Phase 4)
3. Corrupted, encrypted, or text-less (scanned) documents → extraction recorded as `failed`/`empty`, no crash, no invented classification, UI shows an honest state. (Phase 5–6)
4. Guessing another user's file/folder/course/classification/assignment ID → 404 and zero data leakage, including search and preview endpoints. (Phase 3–7)
5. Moving a folder under its own descendant, or deleting a non-empty folder → rejected with an explicit 409 unless the user asks for a defined recursive action; file relationships stay intact. (Phase 4)

---

## File Structure

The full tree is in `docs/architecture.md` §3. Locked boundaries:

- `backend/app/api/routes/*` — HTTP shape only (auth dependency, schema in/out, service call).
- `backend/app/services/*` — business rules, ownership checks, transactions, storage coordination.
- `backend/app/models/*` — one file per aggregate; relationships and `ondelete` explicit.
- `backend/app/schemas/*` — request/response types, no ORM leakage.
- `backend/app/processors/*` — one class/function per format, all returning `ExtractionResult`; no DB access.
- `backend/app/ml/*` — pure functions over text + pipeline; no DB access; packages loaded from `ml/data/`.
- `backend/app/utils/*` — tiny pure helpers (sanitization, hashing, snippets, pagination).
- `frontend/lib/api.ts` — the only place that knows the backend base URL and error envelope.
- `frontend/components/ui/*` — design-system primitives; feature components never re-style raw HTML ad hoc.
- Feature components live beside their page under `components/<feature>/`.
- Tests mirror backend modules under `backend/tests/`; fixtures build documents programmatically.

---

## Phase 1 — Project Foundation

**Deliverable:** both servers run, `/api/health` reaches SQLite, frontend fetches health data, Alembic baseline applies, repo initialized.

- [ ] Task 1.1: Git init, `.gitignore`, README skeleton, `backend/.env.example`, `frontend/.env.local.example`, `backend/requirements.txt`.
  Files: `.gitignore`, `README.md`, `backend/.env.example`, `frontend/.env.local.example`, `backend/requirements.txt`.
  Verify: `git status` shows only intended files; `pip install -r requirements.txt` succeeds in venv.
- [ ] Task 1.2: Backend app skeleton — `core/config.py`, `core/database.py`, `core/errors.py`, `api/routes/health.py`, `api/router.py`, `main.py`; pytest fixtures.
  Interfaces: `Settings` fields per architecture §8; `Base`, `engine`, `SessionLocal`, `get_db()`; `GET /api/health → {"status","service","version","database"}`.
  Verify: `pytest tests/test_health.py tests/test_database.py -v` passes (health shape, `SELECT 1`, `PRAGMA foreign_keys=1`).
- [ ] Task 1.3: Alembic baseline wired to `Settings` + `Base`; initial revision; `alembic upgrade head` creates DB.
  Files: `alembic.ini`, `alembic/env.py`, `alembic/versions/0001_initial.py`, `tests/test_migrations.py`.
  Verify: test runs upgrade against `tmp_path` DB and asserts `alembic_version` exists.
- [ ] Task 1.4: Frontend scaffold (App Router, TS, Tailwind, no `src/`), `lib/api.ts`, `lib/format.ts`, `types/api.ts`, home page showing live backend health (server fetch + client fetch with credentials).
  Verify: `npm run lint` and `npm run build` pass; dev page renders `status: ok` from the running backend.
- [ ] Task 1.5: README quickstart for Windows + smoke test both servers; commit milestone.
  Verify: documented commands reproduce startup from a clean shell; `/api/health` and `/docs` reachable; page reflects backend state.

Step-level detail: `docs/superpowers/plans/2026-12-07-phase-1-foundation.md`.

---

## Phase 2 — UI Foundation

**Deliverable:** complete responsive app shell with every navigation page, reusable primitives, and honest empty states. No auth guard yet (added in Phase 3).

- [ ] Task 2.1: Design tokens + shadcn/ui init; primitives: button, input, label, card, badge, dialog, dropdown-menu, select, table, textarea, progress, skeleton, tabs, tooltip, sonner, empty-state, page-header, confirm-dialog.
  Files: `frontend/app/globals.css`, `components/ui/*`, `lib/utils.ts`.
  Verify: a `/dev/ui` preview route (removed before Phase 10) renders every primitive; `npm run build` passes.
- [ ] Task 2.2: App shell — sidebar with 8 nav items (Indonesian labels, Lucide icons, active state), header (page title area, search entry, user menu placeholder), mobile drawer, `(dashboard)/layout.tsx` grid.
  Files: `components/layout/sidebar.tsx`, `header.tsx`, `mobile-nav.tsx`, `(dashboard)/layout.tsx`.
  Verify: all 8 routes reachable by click; layout works at 360 px, 768 px, 1280 px; no horizontal scroll.
- [ ] Task 2.3: Pages with real empty states: dashboard, courses, files, uploads, smart-organizer, search, assignments, study-tools, settings + root redirect + 404 page.
  Files: `app/(dashboard)/*/page.tsx`, `app/not-found.tsx`, `components/ui/empty-state.tsx`.
  Verify: each page shows a contextual Indonesian empty state; no hardcoded statistics anywhere (`grep` for numeric literals in dashboard).
- [ ] Task 2.4: Shared data-display components: stat-card, data-table (sortable header, pagination shell), search-input (debounced), filter-bar, status-badge, file-icon mapping.
  Verify: components accept real props only; TypeScript build passes.
- [ ] Task 2.5: Responsive + accessibility pass (focus rings, dialog focus trap, labels, aria) and commit.
  Verify: keyboard-only navigation through sidebar/dialog; `npm run lint`, `npm run build`.

---

## Phase 3 — Authentication, Semesters, Courses

**Deliverable:** working register/login/logout with secure cookie, per-user isolation, full semester and course CRUD, course detail with real stats.

- [ ] Task 3.1: `User` model + migration + `core/security.py` (bcrypt hash/verify, JWT encode/decode) + `core/deps.py`.
  Verify: unit tests hash/verify, JWT expiry/tamper; migration applies.
- [ ] Task 3.2: Auth service + routes (register, login, logout, me, patch me, change password); cookie set/clear; CORS with credentials.
  Verify: register→cookie→me; duplicate email 409; wrong password 401; logout invalidates; password change requires old password; no password hash in any response.
- [ ] Task 3.3: `Semester` model/service/routes + tests (CRUD, single active semester, cascade rule on delete).
  Verify: CRUD tests; deleting semester with courses → 409; user B cannot read user A's semester (404).
- [ ] Task 3.4: `Course` model/service/routes + aggregate stats (file count, storage bytes) + tests.
  Verify: create under semester; cross-user isolation; delete rules per architecture §4.3.
- [ ] Task 3.5: Frontend `AuthProvider`, login/register pages wired to API, dashboard guard, logout menu, redirects.
  Verify: unauthenticated `/dashboard` → `/login`; login lands on dashboard; session survives refresh; logout returns to login.
- [ ] Task 3.6: Courses UI — semester grouping, course cards (name/code/file count/storage), create/edit/delete dialogs, colors, course detail page with real info + tabs placeholder.
  Verify: full CRUD through UI persists after backend restart; empty states for no semesters/courses.
- [ ] Task 3.7: Settings profile page — name, password change, account info from `/auth/me`.
  Verify: updates persist and reflect in header.
- [ ] Task 3.8: Phase 3 test pass + commit + report.

---

## Phase 4 — File & Folder Management

**Deliverable:** secure single/bulk upload with progress and duplicate handling, nested folders, file listing/filter/sort, rename/move/delete/download.

- [ ] Task 4.1: `storage_service` — safe path resolution, streamed save with size cap + SHA-256, trash move, physical delete; unit tests (traversal, cap, collision, orphan cleanup).
- [ ] Task 4.2: `Folder` model/service/routes — nested create, rename, move with cycle detection, delete policy (409 non-empty, explicit recursive), unique-name-per-parent; tests.
- [ ] Task 4.3: `File` model + migration + single upload endpoint with extension/MIME/size validation, UUID storage name, duplicate 409/result, `force` path, cleanup on failure; tests (duplicate, wrong type, oversize, no orphan).
- [ ] Task 4.4: Bulk upload result array + per-file statuses; tests mixing success/duplicate/rejected.
- [ ] Task 4.5: File read/update/delete/download — list with filters (course, folder, type, status, q), sort, pagination; patch rename/move; delete physical+DB; download with safe disposition; tests incl. cross-user 404.
- [ ] Task 4.6: Upload Center UI — drag-drop, multi-select, queue, XHR progress, duplicate warning with "Tetap unggah"/"Batalkan", per-file results, retry failed.
  Verify: manual upload of 5 mixed files; duplicate path exercised; progress updates; errors shown in Indonesian.
- [ ] Task 4.7: Files & course-detail UI — table with filters/sort, folder tree, create folder dialog, rename/move/delete/tag dialogs, empty states, download action.
- [ ] Task 4.8: Phase 4 test pass + commit + report.

---

## Phase 5 — Document Processing

**Deliverable:** text extraction for PDF, DOCX, PPTX, XLSX, TXT, MD with honest status recording and reprocessing.

- [ ] Task 5.1: `processors/base.py` (`ExtractionResult`), registry, TXT/MD processors, normalization utility; unit tests (encoding fallback, empty file).
- [ ] Task 5.2: PDF processor via PyMuPDF (page_count, text join, no-text detection); tests with generated text PDF + corrupted file.
- [ ] Task 5.3: DOCX/PPTX/XLSX processors; tests with programmatically generated fixtures incl. empty and malformed files.
- [ ] Task 5.4: `extraction_service` — pending→processing→success/empty/unsupported/failed transitions, error capture, FTS sync trigger coverage; inline mode for tests.
- [ ] Task 5.5: Wire extraction into upload (BackgroundTasks; inline in tests), `POST /files/{id}/extract`, status fields in file API; tests for retry and unsupported extension.
- [ ] Task 5.6: Frontend extraction status badges + file detail panel showing page count, status, actionable retry; no fake text.
- [ ] Task 5.7: Phase 5 test pass + commit + report.

---

## Phase 6 — Smart Classification

**Deliverable:** rule-based course/topic/type/filename recommendations with honest confidence and explanations, plus review workflow that only applies on approval.

- [ ] Task 6.1: `ml/text_utils.py` (NFKC, lowercase, tokenize, n-grams, stopwords) + `ml/data/keywords.json`, `stopwords_id.txt`; unit tests.
- [ ] Task 6.2: `keyword_engine` weighted scoring, `clear|ambiguous|uncertain` decision, explanation structure; tests for clear/ambiguous/uncertain and dictionary extension.
- [ ] Task 6.3: `topic_extractor` (frequency + bigram + TF-IDF when corpus available); tests return ≤3 ranked candidates, stopword-free.
- [ ] Task 6.4: `doc_type` classifier (filename patterns + content + extension); tests per category, fallback `other`.
- [ ] Task 6.5: `filename_suggester` (pattern, sanitization, 120-char cap, collision suffix); tests incl. unsafe chars and collision.
- [ ] Task 6.6: `ClassificationResult` model + service/routes — run classify, pending queue, accept (optional overrides, `apply_to_file`), edit, reject, reclassify, history preserved; tests proving no auto-reorganization.
- [ ] Task 6.7: Smart Organizer UI — review queue, original vs suggested filename, course/topic/type, method + signal score + confidence label, explanation chips, accept/edit/reject dialogs, reclassify, empty state.
- [ ] Task 6.8: Phase 6 test pass + commit + report.

---

## Phase 7 — Search & Viewer

**Deliverable:** FTS5-backed global search with filters/snippets and secure in-app PDF/image preview.

- [ ] Task 7.1: FTS5 migration with triggers + backfill script; `search_service` MATCH path and LIKE fallback; tests for content/filename/prefix and isolation.
- [ ] Task 7.2: Search API with course/type/date/tag filters, sort, pagination, snippets with highlights; `q` also matches course name, accepted topic, and tag names; tests incl. phrase only inside document text and filename-only match.
- [ ] Task 7.3: Search UI — header entry, `/search` page, debounce, filter bar, result cards with snippet + course/type/tag context, empty/loading states; course detail page reuses the same search filtered to that course.
- [ ] Task 7.4: Preview/download endpoints hardened (inline vs attachment, safe filename, content-type), path never exposed; tests for cross-user and traversal attempts.
- [ ] Task 7.5: Viewer UI — PDF iframe, image view, metadata panel (size, type, course, uploaded, status), download, previous/next within result list, DOCX/PPTX download-only notice.
- [ ] Task 7.6: Phase 7 test pass + commit + report.

---

## Phase 8 — Study Assistant & Assignments

**Deliverable:** extractive summaries, generated/editable flashcards in sets, assignment tracker with attachments, and a dashboard driven entirely by real data.

- [ ] Task 8.1: `summarizer` (sentence split, frequency/TF-IDF ranking, length control) + `summaries` service/routes (generate, regenerate, latest, history); tests.
- [ ] Task 8.2: `flashcard_generator` heuristics + set/card service/routes (generate, set CRUD, card CRUD); tests for edit/delete/manual add and course/file association.
- [ ] Task 8.3: `Assignment` model/service/routes + attach/detach files + derived overdue/upcoming; tests for filters, statuses, cross-user isolation.
- [ ] Task 8.4: `activity_logs` + dashboard service/routes (stats, recent uploads, recent activity, upcoming/overdue, course overview); tests with real aggregates.
- [ ] Task 8.5: Study Assistant UI — source file picker, summary panel with length selector + regenerate + disclaimer (extractive, review needed), flashcard set list/editor/study mode.
- [ ] Task 8.6: Assignments UI — list/tabs (semua, mendatang, terlambat, selesai), filters, create/edit/delete dialogs, status quick-change, attach files.
- [ ] Task 8.7: Dashboard wired to real endpoints — stats cards, recent files, activity, deadlines, course overview, quick upload link; polished empty states.
- [ ] Task 8.8: Phase 8 test pass + commit + report.

---

## Phase 9 — Advanced Classification (ML)

**Deliverable:** honest local TF-IDF + MultinomialNB pipeline with metrics, persistence, and rule-based fallback.

- [ ] Task 9.1: `ml/data/seed_samples.json` labeled academic samples (documented as synthetic seed) + loader/validation; tests for schema and minimum counts.
- [ ] Task 9.2: `ml/trainer.py` pipeline (split, vectorizer, NB, metrics, joblib + metadata save); CLI `python -m app.ml.train [--include-feedback]`; tests for training, metrics, insufficient-data error.
- [ ] Task 9.3: Inference integration — choose ML only when model exists and confidence ≥ threshold, else rule engine; method `ml|rule_based|hybrid`; `/ml/status`; tests for fallback and no-model case.
- [ ] Task 9.4: Settings intelligence panel — model availability, trained date, metrics table, CLI instructions; no fake train button.
- [ ] Task 9.5: Phase 9 test pass + commit + report.

---

## Phase 10 — Testing, Seed Data, Documentation

**Deliverable:** full test coverage of spec §15, reproducible setup, demo data, and complete docs.

- [ ] Task 10.1: Fill remaining tests: user registration/login, isolation, semester/course, folder hierarchy, upload/download/delete, duplicate, extraction, rule classification, approval, filename sanitization, search, summary, flashcards.
- [ ] Task 10.2: `scripts/seed_demo.py` — demo user, 2 semesters, 3 courses, sample documents (generated), tags, assignments, classifications; idempotent and documented.
- [ ] Task 10.3: Docs — README quickstart + troubleshooting, `docs/database.md`, `docs/api.md` (links `/docs`), `docs/runbook.md`, update architecture; document OCR/preview/storage limitations.
- [ ] Task 10.4: Error-handling and security audit — cleanup orphans, validate CORS/cookie settings, ensure no path leakage, review all 4xx messages.
- [ ] Task 10.5: Final verification — full `pytest`, `npm run lint`, `npm run build`, manual smoke checklist across all 10 user journeys from spec §18; final report.

---

## Dependencies Between Phases

- Phase 2 needs Phase 1's API client and running backend.
- Phase 3 auth changes Phase 2's open shell into a guarded app; course detail in Phase 3 is completed with file UI in Phase 4.
- Phase 4 upload depends on Phase 3 user ownership; extraction hooks (Phase 5) attach to the upload pipeline created here.
- Phase 6 reads `document_extractions` from Phase 5 and user courses from Phase 3.
- Phase 7 FTS triggers depend on Phase 5 extraction writes and Phase 4 file rows.
- Phase 8 dashboard aggregates data created across Phases 3–7.
- Phase 9 reuses Phase 6's recommendation/acceptance data.
- Phase 10 requires all previous phases; no feature may be declared done before its tests exist.

## Open Items / Deferred

- OCR extension: deferred; processor interface leaves room.
- DOCX/PPTX preview: download-only (spec-sanctioned).
- Perceptual duplicate detection: deferred (spec says optional future).
- Background job queue: not needed; FastAPI BackgroundTasks suffice at this scale.
- Deployment guide: local-only; ephemeral-filesystem caveat documented in Phase 10.

---

## Spec Coverage Map

| Spec section | Implemented in |
|---|---|
| §3 Architecture, §4 Directory | Phase 1–2 (tree locked in `docs/architecture.md` §3) |
| §5 Database (14 tables + FTS) | Models arrive Phase 3–8; FTS in Phase 7 |
| §6 UI (layout, dashboard, courses, files, upload, classification review) | Phase 2, 3, 4, 6, 8 |
| §6.2 Real dashboard statistics | Phase 8.4 + 8.7 |
| §7.1 Extraction | Phase 5 |
| §7.2 Rule-based classification | Phase 6.1–6.2 |
| §7.3 Topic identification | Phase 6.3 |
| §7.4 Document type | Phase 6.4 |
| §7.5 Filename recommendation | Phase 6.5 |
| §7.6 ML extension | Phase 9 |
| §8 Global search (FTS5 + fallback, filters, snippets) | Phase 7.1–7.3 |
| §9 Viewer (PDF/image, metadata, secure serving) | Phase 7.4–7.5 |
| §10 Duplicate detection | Phase 4.3 |
| §11.1 Extractive summaries | Phase 8.1 |
| §11.2 Flashcards | Phase 8.2 |
| §11.3 Assignment tracker | Phase 8.3 |
| §12 REST API | Every phase; full list in `docs/architecture.md` §5 |
| §13 Security | Phase 1.2, 3.1–3.2, 4.1–4.5, 7.4, 10.4 |
| §14 Roadmap | This plan (Phase 1–10) |
| §15 Testing requirements | Per-phase tests + Phase 10.1 |
| §16 Development rules | Global Constraints + task workflow |
| §17 Initial deliverables | `docs/architecture.md`, this plan, Phase 1 plan |
| §18 Final product expectation | Phase 10.5 manual smoke checklist |

