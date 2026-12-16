# Materix — Arsitektur & Desain Teknis

> Dokumen ini adalah bagian dari deliverable awal plan.md §17: ringkasan arsitektur, struktur direktori, ERD, spesifikasi API, dan daftar dependency. Implementasi mengikuti `docs/superpowers/plans/2026-12-07-materix-master.md`.

**Spesifikasi sumber:** `Plan.md` (root project)
**Tanggal keputusan:** 2026-12-07
**Status:** implementasi selesai sampai Phase 9 (final testing & documentation)

---

## 1. Tujuan, Non-Goal, dan Batasan

### Tujuan
Aplikasi web manajemen berkas akademik lokal untuk mahasiswa: upload massal, organisasi semester → kursus → folder bersarang, ekstraksi teks, klasifikasi lokal berbasis aturan, review rekomendasi, pencarian full-text, preview PDF/gambar, deteksi duplikat, dan assignment tracker.

### Non-goal (versi ini)
- OCR dokumen hasil scan (didokumentasikan sebagai limitasi; hook processor disiapkan).
- Preview DOCX/PPTX yang dirender ulang (hanya download; tidak boleh dipalsukan).
- API AI/LLM berbayar atau cloud storage.
- Multi-tenant admin, kolaborasi antar user, mobile app.
- Deployment produksi dengan object storage (catatan limitasi disediakan).

### Anti-goal
- Statistik dashboard palsu atau tombol tanpa aksi.
- Menyebut skor keyword sebagai probabilitas ilmiah.
- Mengubah/mereorganisasi file otomatis tanpa persetujuan user.

### Batasan global
| Aspek | Nilai |
|---|---|
| Runtime backend | Python 3.14 (venv di `backend/.venv`) |
| Runtime frontend | Node 24, npm 11 |
| Frontend | Next.js 16 App Router, TypeScript strict, Tailwind CSS 4, Lucide |
| Backend | FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic, Uvicorn |
| Database | SQLite, FK ON, WAL, FTS5 |
| Storage | filesystem lokal `backend/storage/uploads/{user_id}/{uuid}.{ext}` |
| Bahasa UI | Bahasa Indonesia (100% teks user-facing) |
| Bahasa kode | Inggris (identifier, komentar, nama tabel/field) |
| Desain visual | Token coral/peach "Kopi" di `frontend/app/globals.css`; skala Tailwind lama (`zinc`, `indigo`, dll.) dipertahankan sebagai alias kompatibilitas, bukan sumber warna baru |
| Port | FE 3000, BE 8000 (`/docs`) |

### Keputusan yang sudah dikonfirmasi user
1. **Sesi**: JWT HS256 di cookie `httpOnly` (`SameSite=Lax`), fallback header `Authorization: Bearer` hanya untuk kemudahan `/docs` dan test.
2. **Python**: 3.14 (semua wheel terverifikasi tersedia untuk Windows cp314/abi3).
3. **Klasifikasi**: engine lokal berbasis aturan (kamus kata kunci + ekstraksi topik + tipe dokumen). Skor ditampilkan sebagai skor sinyal, bukan probabilitas. Pipeline ML terpisah tidak termasuk dalam scope versi ini.
4. **Ritme**: implementasi per fase, laporan fitur/file/test/limitasi, lalu lanjut otomatis ke fase berikutnya.

---

## 2. Arsitektur Sistem

```
┌──────────────────────────── Browser ────────────────────────────┐
│ Next.js 16 App Router (RSC shell + client islands)              │
│  lib/api.ts (fetch, credentials: include)   AuthProvider        │
└───────────────┬─────────────────────────────────────────────────┘
                │ REST JSON / multipart (CORS + cookie)
┌───────────────▼─────────────────────────────────────────────────┐
│ FastAPI                                                          │
│  api/routes/*       → validasi request, panggil service, schema  │
│  services/*         → logika bisnis, transaksi, otorisasi user   │
│  processors/*       → ekstraksi teks per format                  │
│  ml/*               → rule engine, topik, tipe dokumen, nama berkas   │
│  models/* + Alembic → SQLite (FK ON, WAL, FTS5)                  │
│  storage/uploads/   → file fisik bernama UUID                    │
└──────────────────────────────────────────────────────────────────┘
```

Prinsip:
- Route handler tipis; semua aturan bisnis di `services/`.
- Setiap query data milik user difilter `user_id`; akses lintas user → **404** (bukan 403) agar keberadaan resource tidak bocor.
- Path storage tidak pernah dikirim ke frontend; akses file hanya via endpoint download/preview.
- Proses berat (ekstraksi) dijalankan lewat `BackgroundTasks`; test memakai `EXTRACTION_INLINE=true` agar deterministik.

### Alur upload (ringkas)
1. Validasi ekstensi, MIME, dan ukuran (streaming, batas configurable).
2. Simpan ke path sementara sambil menghitung SHA-256.
3. Cek duplikat hash milik user yang sama:
   - ada & `force=false` → hasil `duplicate` (file sementara dihapus, tidak masuk DB);
   - tidak ada / `force=true` → pindahkan ke `storage/uploads/{user_id}/{uuid}.{ext}`, buat record `files`, buat `document_extractions` status `pending`, jadwalkan ekstraksi.
4. Response per-file (bulk: array hasil, HTTP 200 dengan status per item).
5. Setelah ekstraksi: `files.status` → `ready`/`failed`, teks masuk `document_extractions` dan FTS.

### Alur klasifikasi
1. Setelah ekstraksi sukses, backend otomatis membuat rekomendasi `pending` untuk berkas tersebut; pengguna juga dapat menjalankan ulang lewat `POST /api/files/{id}/classify`.
2. Teks terekstrak dibaca (bila kosong → hasil uncertain dengan penjelasan).
2. Rule engine mencocokkan kamus keyword berbobot → skor per kursus user.
3. Topik, tipe dokumen, dan rekomendasi nama dihitung independen.
4. Hasil disimpan `pending` dengan `score` (0–1, diberi label "skor sinyal"), `confidence_label` (`clear|ambiguous|uncertain`), dan `explanation`.
5. User Accept/Edit/Reject di Smart Organizer. Hanya Accept yang menerapkan perubahan ke `files` (course, display_filename, document_type) dalam satu transaksi; file fisik tidak pernah di-rename. Saat Accept/Reject, rekomendasi lain yang masih `pending`/`edited` untuk berkas yang sama ditandai `superseded` agar antrean tidak memunculkan hasil lama.

---

## 3. Struktur Direktori Final

```
D:\Materix\                     # root repo = "Materix"
├── frontend/
│   ├── app/
│   │   ├── layout.tsx                 # root layout + AuthProvider + Toaster
│   │   ├── page.tsx                   # redirect ke /dashboard atau /login
│   │   ├── globals.css
│   │   ├── (auth)/login/page.tsx
│   │   ├── (auth)/register/page.tsx
│   │   └── (dashboard)/
│   │       ├── layout.tsx             # sidebar + header + guard
│   │       ├── dashboard/page.tsx
│   │       ├── courses/page.tsx
│   │       ├── courses/[courseId]/page.tsx
│   │       ├── files/page.tsx
│   │       ├── uploads/page.tsx (+ uploads-content.tsx)
│   │       ├── search/page.tsx
│   │       ├── assignments/page.tsx
│   │       └── settings/page.tsx
│   ├── components/
│   │   ├── layout/ (sidebar, header, nav-list, nav-items, auth-gate, guest-gate)
│   │   ├── brand/ (logo)
│   │   ├── dashboard/ (stat-card, welcome-hero, organizer-queue)
│   │   ├── courses/ (course-card, course-dialog, semester-dialog, course-files)
│   │   ├── files/ (file-table, file-detail-dialog, file-preview-dialog,
│   │   │           file-dialogs, folder-tree, folder-dialog, file-icon,
│   │   │           extraction-badge)
│   │   ├── upload/ (upload-dropzone, smart-organizer-collapsed)
│   │   ├── search/ (search-input, search-result-card)
│   │   ├── classification/ (classification-dialog)
│   │   ├── assignments/ (assignment-detail-dialog)
│   │   ├── settings/ (account-forms)
│   │   ├── mascot/ (kopi, kopi-note, mascot)
│   │   ├── system/ (backend-check, liquid-glass-defs, smooth-scroll-provider)
│   │   └── ui/ (button, input, label, card, dialog, dropdown-menu, select,
│   │             table, data-table, badge, progress, skeleton, tabs, textarea,
│   │             tooltip, empty-state, page-header, filter-bar, pagination,
│   │             confirm-dialog, mouse-spotlight, sonner)
│   ├── hooks/ (use-auth.tsx, use-debounce.ts)
│   ├── lib/ (api.ts, utils.ts, format.ts, files.ts, classification.ts)
│   ├── types/ (api.ts, auth.ts, course.ts, file.ts, classification.ts,
│   │           assignment.ts, search.ts)
│   ├── public/
│   ├── next.config.ts
│   ├── package.json
│   └── .env.local.example
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/router.py
│   │   ├── api/routes/ (health, auth, semesters, courses, folders, files,
│   │   │                classification, search, assignments, dashboard)
│   │   ├── core/ (config.py, database.py, security.py, deps.py, errors.py,
│   │   │          search_index.py)
│   │   ├── models/ (base.py, user.py, semester.py, course.py, folder.py,
│   │   │            file.py, extraction.py, classification.py, assignment.py)
│   │   ├── schemas/ (common.py, auth.py, semester.py, course.py,
│   │   │             folder.py, file.py, classification.py, search.py,
│   │   │             assignment.py, dashboard.py)
│   │   ├── services/ (auth_service, semester_service, course_service,
│   │   │              folder_service, storage_service, file_service,
│   │   │              extraction_service, classification_service,
│   │   │              search_service, assignment_service, dashboard_service)
│   │   ├── processors/ (base.py, pdf.py, docx.py, pptx.py, xlsx.py,
│   │   │               plain_text.py, __init__.py)
│   │   ├── ml/ (text_utils.py, keyword_engine.py, topic_extractor.py,
│   │   │        doc_type.py, filename_suggester.py)
│   │   ├── ml/data/ (keywords.json, stopwords_id.txt)
│   │   └── utils/ (text.py)
│   ├── alembic/ (env.py, versions/ 0001..0008)
│   ├── alembic.ini
│   ├── data/ (app.db — gitignored)
│   ├── storage/uploads/ (gitignored)
│   ├── tests/ (conftest.py, test_*.py)
│   ├── seed_demo.py                    # data demo idempoten
│   ├── requirements.txt
│   ├── pytest.ini
│   └── .env.example
├── docs/ (architecture.md, database.md, design-visual-kopi.md, runbook.md,
│          superpowers/plans/ — catatan rencana historis)
├── .gitignore
├── README.md
├── Plan.md
└── opencode.json
```

---

## 4. Model Data (ERD)

```
users
 ├─1:N─ semesters ─1:N─ courses ─1:N─ folders (parent_folder_id → folders.id, self)
 │                        │              │
 │                        └─1:N─ files ──┘ (course_id, folder_id, keduanya nullable)
 │                                  ├─1:1─ document_extractions
 │                                  ├─1:N─ classification_results
 │                                  └─N:M─ assignments     (assignment_files)
 └─1:N─ assignments ──N:1── courses

files ══(rowid)══► file_search (virtual FTS5: display_filename, original_filename,
                              course_name, topic, document_type, extracted_text)
```

### 4.1 Detail kolom & aturan

Semua tabel memakai `id INTEGER PK`, `created_at`/`updated_at` (UTC, default `now`), dan index pada kolom filter utama.

| Tabel | Kolom utama | Aturan |
|---|---|---|
| `users` | name, email, password_hash | email unik (disimpan lowercase); password bcrypt |
| `semesters` | user_id, name, academic_year, term, is_active | partial unique: satu semester aktif per user |
| `courses` | user_id, semester_id, course_name, course_code, description, color | FK semester CASCADE; code unik per user (service-level) |
| `folders` | user_id, course_id, parent_folder_id, folder_name | parent harus satu course; cegah siklus; nama unik per course (case-insensitive, service-level) |
| `files` | user_id, course_id (SET NULL), folder_id (SET NULL), original_filename, display_filename, storage_filename, storage_path, extension, mime_type, file_size, sha256_hash, document_type, status | status default `uploaded`; index (user_id, sha256_hash) |
| `document_extractions` | file_id (unique), extracted_text, extraction_status, page_count, extraction_error, processed_at | status: `pending|processing|success|empty|unsupported|failed`; 1:1 file |
| `classification_results` | file_id, suggested_course_id (SET NULL), suggested_topic, suggested_document_type, suggested_filename, classification_method, score, confidence_label, explanation, status, reviewed_at | method: `rule_based`; status: `pending|accepted|rejected|edited`; history tidak dihapus |
| `assignments` | user_id, course_id (CASCADE), title, description, due_date, priority, status | priority: `low|medium|high`; status: `not_started|in_progress|completed`; index (user_id, due_date) |
| `assignment_files` | assignment_id, file_id | composite PK, CASCADE |

Detail lengkap tiap kolom ada di `docs/database.md`.

### 4.2 FTS5

```sql
CREATE VIRTUAL TABLE file_search USING fts5(
  display_filename,
  original_filename,
  course_name,
  topic,
  document_type,
  extracted_text,
  tokenize = 'unicode61 remove_diacritics 2'
);
```

`rowid` selalu sama dengan `files.id`, sehingga hasil pencarian bisa di-join langsung tanpa kolom duplikat. Tabel ini **derived**: DDL dan trigger berada di `backend/app/core/search_index.py`, dipakai oleh migrasi `0006_full_text_search` dan oleh fixture test. Test fungsional membuat skema lewat `Base.metadata.create_all` agar cepat, sedangkan `tests/test_migrations.py` memverifikasi jalur Alembic (`upgrade head`) secara terpisah.

Trigger menjaga sinkronisasi:
- `files` insert/update/delete → insert/rebuild/hapus baris FTS;
- `document_extractions` insert/update/delete → perbarui `extracted_text`;
- `classification_results` insert/update/delete → perbarui `topic` dari rekomendasi terbaru;
- `courses` update `course_name` → perbarui `course_name` untuk berkas milik mata kuliah itu.

Query memakai `MATCH` + `snippet()` + `bm25()` dengan bobot kolom (nama tampil > nama asli > mata kuliah > topik > jenis > isi). Input pengguna dinormalisasi menjadi token, dibatasi 12 token, dan di-escape sebagai prefix query (`"token"*`). Bila FTS5 tidak tersedia (atau tabel hilang), `search_service` memakai fallback `LIKE` pada gabungan kolom yang sama dengan snippet manual; respons menandai `engine: "like"`. Semua query selalu difilter `files.user_id`.

### 4.3 Aturan hapus
- Hapus file: hapus record (cascade extraction/classification/assignment link/FTS) **dan** file fisik; kegagalan hapus fisik dicatat log server, tidak menggagalkan respons jika record sudah dihapus (atau sebaliknya: hapus fisik dulu lalu DB — diputuskan: pindahkan file fisik ke `storage/trash` saat delete, lalu hapus record; pembersihan trash oleh script).
- Hapus folder non-kosong: **ditolak 409** dengan jumlah isi; user memilih pindahkan isi atau hapus rekursif eksplisit (`?recursive=true`).
- Hapus course: ditolak 409 bila masih punya file kecuali user memilih `?keep_files=true`; dengan opsi itu file menjadi `unorganized` (course/folder NULL) dan folder ikut terhapus.

---

## 5. Spesifikasi API

Base: `http://localhost:8000/api`. Semua respons sukses JSON (kecuali download/preview). Error:

```json
{"error": {"code": "not_found", "message": "Berkas tidak ditemukan.", "details": null}}
```

Kode: 400, 401, 403, 404, 409, 413, 422, 500. Pesan user-facing dalam Bahasa Indonesia.

### 5.1 Endpoint

| Grup | Endpoint | Catatan |
|---|---|---|
| Health | `GET /health` | tanpa auth; cek DB `SELECT 1` |
| Auth | `POST /auth/register` | name, email, password; set cookie |
| | `POST /auth/login` | email, password; set cookie |
| | `POST /auth/logout` | hapus cookie |
| | `GET /auth/me` | profil user aktif |
| | `PATCH /auth/me` | ubah nama |
| | `POST /auth/password` | butuh password lama |
| Semesters | `GET/POST /semesters` | list + create |
| | `GET/PATCH/DELETE /semesters/{id}` | delete 409 bila punya course |
| Courses | `GET/POST /courses` | filter `semester_id`, `q`; statistik file & storage |
| | `GET/PATCH/DELETE /courses/{id}` | detail + stats; delete aturan §4.3 |
| Folders | `GET /folders?course_id=` | tree datar + parent_id |
| | `POST/PATCH/DELETE /folders/{id}` | `?recursive=true` opsional |
| Files | `GET /files` | filter course_id, folder_id, type, status, q; sort; pagination |
| | `POST /files/upload` | multipart `files[]`, `course_id?`, `folder_id?`, `force?`; hasil per file |
| | `GET/PATCH/DELETE /files/{id}` | metadata, rename/move, hapus |
| | `GET /files/{id}/download` | `Content-Disposition: attachment` |
| | `GET /files/{id}/preview` | `inline`, hanya PDF/gambar |
| | `GET /files/{id}/extraction` | status, halaman, cuplikan teks tersimpan |
| | `POST /files/{id}/extract` | ekstraksi ulang |
| | `POST /files/{id}/classify` | buat rekomendasi baru |
| Classification | `GET /classification/pending` | antrean `pending`/`edited`, rekomendasi terbaru per berkas |
| | `GET /classification/{id}` | detail + penjelasan |
| | `POST /classification/{id}/accept` | override opsional + `apply_to_file=true` |
| | `POST /classification/{id}/reject` | tolak rekomendasi; berkas tidak diubah |
| | `PATCH /classification/{id}` | edit rekomendasi (status `edited`) |
| Search | `GET /search?q=` | filter course/type/date, sort, snippet |
| Dashboard | `GET /dashboard` | statistik nyata, berkas terbaru, tenggat mendatang/terlambat, ringkasan mata kuliah |
| Assignments | `GET/POST /assignments` | filter course/status; derived `is_overdue` |
| | `GET/PATCH/DELETE /assignments/{id}` | — |
| | `GET /assignments/overdue` | filter `course_id` opsional |
| | `GET /assignments/upcoming` | filter `course_id` opsional |
| | `POST /assignments/{id}/files` | body `{file_id}` |
| | `DELETE /assignments/{id}/files/{file_id}` | — |

### 5.2 Konvensi
- Auth via cookie; `get_current_user` → 401 bila tidak ada sesi valid.
- Pagination: `page` (default 1), `page_size` (default 20, max 100); respons `{items, total, page, page_size}`.
- Tanggal ISO-8601 UTC.
- Filename rekomendasi selalu disanitasi di backend; collision ditangani dengan suffix `_2`, `_3`.
- Tidak ada endpoint yang menerima path filesystem dari client.

---

## 6. Desain Klasifikasi Lokal

### 6.1 Normalisasi teks
Unicode NFKC → lowercase → rapikan whitespace. Tokenisasi regex `[^\W_]+` (kata + angka) untuk pencocokan; stopword Indonesia + Inggris dari `backend/app/ml/data/stopwords_id.txt`. Nama berkas dinormalisasi terpisah: pemisah `_`, `-`, `.` dan batas huruf–angka diubah menjadi spasi agar `Materi_14.pdf` dan `materi14.txt` dikenali.

### 6.2 Rule engine
- Kamus `backend/app/ml/data/keywords.json`: daftar profil `{ "name", "aliases", "keywords": { "kata": bobot } }`, dapat diperluas tanpa ubah kode. Enam profil awal: Kalkulus, Kimia Dasar, Sistem Digital, Fisika Dasar, Pemrograman, Basis Data.
- Mata kuliah pengguna dipetakan ke profil lewat alias yang cocok dengan nama atau kode mata kuliah.
- Skor kursus = `coverage (bobot cocok / total bobot) × bonus pengulangan (1 + 0.15 × (jumlah kata cocok − 1))`, dibatasi 0–1. Ini **skor sinyal**, bukan probabilitas.
- Keputusan memakai ambang `clear_min=0.25`, `ambiguous_min=0.12`, `dominance=1.5`, `ambiguous_ratio=0.6` (dapat di-override):
  - tidak ada sinyal / skor < `ambiguous_min` → `uncertain` tanpa saran kursus;
  - skor ≥ `clear_min` tetapi rasio terhadap runner-up < `dominance` → `ambiguous`;
  - selain itu `clear`.
- `explanation` berisi alasan berbahasa Indonesia, kata kunci yang cocok beserta bobot dan jumlah kemunculan, runner-up, margin, ambang, dan 5 kandidat teratas.

### 6.3 Topik
Frekuensi unigram (≥ 4 huruf, bukan angka) + bigram yang muncul ≥ 2 kali, setelah stopword; ambil maksimal 3 kandidat dan format Title Case. Independen dari klasifikasi kursus. Peringkat TF-IDF dapat ditambahkan tanpa mengubah kontrak `extract_topics`.

### 6.4 Tipe dokumen
Gabungan pola nama berkas (nama dinormalisasi lebih dulu), ekstensi, dan kata kunci isi. Output kode `lecture_material|presentation|assignment|quiz|exam|personal_notes|reference|other` + label Indonesia. Kebijakan seri: ujian → kuis → tugas → presentasi → catatan → materi → referensi → lainnya; `.pptx` otomatis condong ke `presentation`.

### 6.5 Rekomendasi nama
`Course_Topic_Type.ext`, Title Case, hanya `[A-Za-z0-9_-]`, maks 120 karakter, ekstensi asli dipertahankan, nama yang sudah dipakai user mendapat sufiks `_2`, `_3`, dst. Hanya `display_filename` yang berubah saat user Accept; nama fisik UUID tidak pernah diubah.

### 6.6 ML (di luar scope versi ini)
Pipeline TF-IDF + Multinomial Naive Bayes tetap menjadi arah pengembangan lanjutan, tetapi **tidak** diimplementasikan pada versi ini karena tidak ada dataset latih berlabel yang valid. Rule engine adalah satu-satunya mesin klasifikasi aktif; tidak ada endpoint training atau klaim metrik model.

---

## 7. Frontend

- **Auth**: `AuthProvider` memanggil `/auth/me` sekali; `(dashboard)/layout` redirect ke `/login` bila 401; halaman auth redirect ke `/dashboard` bila sudah login. Loading skeleton, tanpa render data palsu.
- **Dashboard**: memuat `GET /dashboard`; kartu statistik, berkas terbaru, tenggat terdekat, peringatan tugas terlambat, dan ringkasan mata kuliah. Empty state langkah awal hanya muncul saat akun belum punya berkas/mata kuliah.
- **API client**: `apiFetch<T>(path, init)` dengan `credentials: "include"`, parsing error terstruktur → `ApiError(code, message, details)`, toast pesan Indonesia.
- **Upload**: `XMLHttpRequest` untuk progress; antrean per file dengan status `menunggu|mengunggah|duplikat|berhasil|gagal`; konfirmasi duplikat "Tetap unggah" mengirim ulang dengan `force=true`.
- **Pencarian**: debounce 300 ms, filter mata kuliah/jenis/tanggal, urutan dan pagination; cuplikan isi dengan highlight; indikator bila mode cadangan (`like`) aktif.
- **Tabel file**: sorting, filter, aksi rename/move/delete/tag/preview; empty state kontekstual.
- **Preview**: modal dengan PDF di `<iframe>` dan gambar di `<img>`, keduanya memakai URL absolut `${NEXT_PUBLIC_API_URL}/api/files/{id}/preview` (cookie ikut karena `SameSite=Lax`; header `Cross-Origin-Resource-Policy: same-site` mengizinkan localhost:3000 → localhost:8000). Panel metadata, unduh, dan navigasi sebelumnya/berikutnya. DOCX/PPTX/XLSX/TXT/MD menampilkan info "pratinjau belum didukung — unduh berkas".
- **Desain**: light theme, sidebar kiri, header, konten maks 1280 px, token warna netral + aksen indigo, radius 12 px, Lucide 18–20 px, tanpa gradien/dekorasi berlebih. Teks UI Indonesia; label status mengikuti peta kode→Indonesia.

---

## 8. Keamanan & Penanganan Data

1. Password: bcrypt (cost default), validasi panjang 8–72 byte; tidak pernah dikembalikan di response.
2. JWT: HS256, secret dari env (wajib diganti; `.env.example` berisi placeholder), expiry 7 hari, `sub`=user id.
3. Cookie: `httpOnly`, `SameSite=Lax`, `Secure` dari env (false saat dev), `Path=/`, `Max-Age`.
4. CORS: origin eksplisit dari env, `allow_credentials=True`, metode/header terbatas.
5. Validasi upload: whitelist ekstensi + MIME, ukuran maksimum (default 25 MB), nama file asli hanya untuk metadata.
6. Path traversal: path dihitung dari `storage_root` + komponen UUID; `Path.resolve()` + cek prefix; tidak ada input path dari client.
7. Otorisasi: setiap service menerima `user_id` dari dependency; query resource milik user lain → 404.
8. Error: detail internal hanya di log; response berisi kode + pesan aman.
9. FK: `PRAGMA foreign_keys=ON` per koneksi; semua relasi punya `ondelete` eksplisit.
10. File yatim: upload gagal/duplikat menghapus file sementara; delete memindahkan ke `storage/trash`.

### Environment (`.env.example`)
```
APP_NAME=Materix
APP_ENV=development
DATABASE_URL=sqlite:///./data/app.db
SECRET_KEY=change-me-to-a-long-random-string
ACCESS_TOKEN_EXPIRE_MINUTES=10080
COOKIE_SECURE=false
CORS_ORIGINS=http://localhost:3000
STORAGE_ROOT=./storage/uploads
MAX_UPLOAD_SIZE_MB=25
EXTRACTION_INLINE=false
```

---

## 9. Dependency

### Backend (`requirements.txt`, rentang minimum terverifikasi di PyPI)
```
fastapi>=0.165,<1.0
uvicorn[standard]>=0.56,<1.0
pydantic>=2.14,<3.0
pydantic-settings>=2.0,<3.0
email-validator>=2.0,<3.0
sqlalchemy>=2.1,<2.2
alembic>=1.20,<2.0
python-multipart>=0.0.34,<1.0
PyJWT>=2.15,<3.0
bcrypt>=5.1,<6.0
pymupdf>=2.2,<3.0
python-docx>=1.2,<2.0
python-pptx>=1.0,<2.0
openpyxl>=3.1,<4.0
scikit-learn>=1.9,<2.0
joblib>=1.4,<2.0
pytest>=9.2,<10.0
httpx>=0.29,<1.0
```

### Frontend
`next@16`, `react@19`, `typescript`, `tailwindcss@4`, `lucide-react`, `clsx`, `tailwind-merge`, ditambah primitif Radix via shadcn/ui (`sonner` untuk toast). Tidak ada state library global; React context + fetch hooks.

---

## 10. Strategi Testing

- `pytest` + `fastapi.testclient.TestClient`; database SQLite file sementara per test module (bukan `:memory:` agar FK/FTS/trigger realistis); dependency override `get_db`.
- Storage diarahkan ke `tmp_path`; generator fixture dokumen memakai PyMuPDF/python-docx/python-pptx/openpyxl (bukan file biner di repo).
- `EXTRACTION_INLINE=true` pada test agar ekstraksi deterministik.
- Cakupan minimum (plan.md §15): auth, isolasi user, semester, course, folder hierarchy + siklus, upload, download, delete, duplikat, ekstraksi, rule-based, approval klasifikasi, sanitasi filename, search, assignment tracker, dan migrasi Alembic.
- Frontend: `npm run build` + `npm run lint` wajib lolos tiap fase; verifikasi UI manual terstruktur (checklist) sampai ada kebutuhan test komponen.
- Setiap klaim selesai harus disertai output test nyata.

---

## 11. Limitasi yang Didokumentasikan
1. OCR PDF/gambar hasil scan tidak diimplementasikan.
2. Preview DOCX/PPTX hanya download.
3. Penyimpanan lokal tidak cocok untuk hosting dengan filesystem ephemeral (Railway/Render tanpa volume).
4. Rule engine bergantung pada kamus keyword; kualitas menurun di luar domain contoh.
5. Klasifikasi ML (TF-IDF + Naive Bayes) belum diimplementasikan karena belum ada dataset latih berlabel; rule engine adalah mesin tunggal.
6. SQLite + FTS5 cukup untuk skala tugas kuliah, bukan multi-user konkuren tinggi.
7. Pencarian substring/partial word dibatasi tokenisasi FTS5 (prefix query didukung via `*`).
