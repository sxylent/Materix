# CampusVault

CampusVault adalah aplikasi web manajemen berkas akademik untuk mahasiswa: upload massal, organisasi per semester/kursus/folder, ekstraksi teks dan klasifikasi dokumen lokal, pencarian full-text, preview, ringkasan, flashcard, dan assignment tracker.

Seluruh pemrosesan berjalan lokal tanpa API AI berbayar.

## Teknologi

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Lucide
- **Backend:** Python 3.14, FastAPI, SQLAlchemy, Alembic, SQLite (FTS5)
- **Pemrosesan dokumen:** PyMuPDF, python-docx, python-pptx, openpyxl
- **Klasifikasi lokal:** rule-based, TF-IDF + Multinomial Naive Bayes (opsional)

## Status

Tahap awal pengembangan (Phase 1 — Project Foundation).

Dokumen perencanaan:

- `docs/architecture.md` — arsitektur, ERD, API, dependency
- `docs/superpowers/plans/2026-12-07-campusvault-master.md` — rencana induk 10 fase
- `docs/superpowers/plans/2026-12-07-phase-1-foundation.md` — detail Phase 1

## Setup Lokal

Instruksi lengkap tersedia di `docs/runbook.md` setelah Phase 1 selesai.

```powershell
# Backend
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\alembic upgrade head
.venv\Scripts\uvicorn app.main:app --reload --port 8000

# Frontend (terminal terpisah)
cd frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Dokumentasi API: http://localhost:8000/docs
