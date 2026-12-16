# Materix — Dokumentasi Database

Database: **SQLite** (`backend/data/app.db`), dikelola lewat SQLAlchemy 2.x dan
migrasi Alembic. Saat koneksi dibuka, backend mengaktifkan `PRAGMA foreign_keys=ON`
dan `PRAGMA journal_mode=WAL`.

- Skema dibuat/diubah hanya lewat Alembic: `alembic upgrade head`.
- Tidak ada berkas dokumen yang disimpan sebagai BLOB di database. Biner disimpan
  di filesystem, database hanya menyimpan metadata dan hasil pengolahan teks.
- Semua data milik pengguna difilter dengan `user_id`. Akses lintas pengguna
  menghasilkan `404`.

## Diagral relasi (ringkas)

```
users 1 ──── * semesters 1 ──── * courses 1 ──── * folders
  │                               │                 │ (self: parent_folder_id)
  │                               ├──── * files * ──┘
  │                               │        │
  │                               │        ├── 1:1 document_extractions
  │                               │        └── 1:* classification_results
  │                               └──── * assignments *──* files (assignment_files)
  └───────────────────────────────* files / folders / assignments
```

## Tabel

### `users`
Akun pengguna.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `name` | VARCHAR(120) | wajib |
| `email` | VARCHAR(255) | unik, index |
| `password_hash` | VARCHAR(255) | bcrypt, tidak pernah plaintext |
| `created_at`, `updated_at` | DATETIME | UTC |

### `semesters`
Semester akademik. Satu pengguna boleh punya banyak semester, tetapi hanya
**satu** yang aktif (partial unique index `uq_semesters_one_active_per_user`
pada `user_id WHERE is_active = 1`).

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `user_id` | INTEGER | FK `users.id` ON DELETE CASCADE, index |
| `name` | VARCHAR(120) | |
| `academic_year` | VARCHAR(20) | |
| `term` | VARCHAR(20) | mis. `ganjil`, `genap` |
| `is_active` | BOOLEAN | |
| `created_at`, `updated_at` | DATETIME | |

### `courses`
Mata kuliah dalam satu semester.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `user_id` | INTEGER | FK `users.id` CASCADE |
| `semester_id` | INTEGER | FK `semesters.id` CASCADE |
| `course_name` | VARCHAR(160) | |
| `course_code` | VARCHAR(32) | |
| `description` | TEXT | opsional |
| `color` | VARCHAR(20) | warna label, default `#6366f1` |
| `created_at`, `updated_at` | DATETIME | |

Index: `ix_courses_user_code (user_id, course_code)`,
`ix_courses_user_semester (user_id, semester_id)`.

### `folders`
Folder bersarang di dalam satu mata kuliah.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `user_id` | INTEGER | FK `users.id` CASCADE |
| `course_id` | INTEGER | FK `courses.id` CASCADE |
| `parent_folder_id` | INTEGER | FK `folders.id` CASCADE, nullable (self-reference) |
| `folder_name` | VARCHAR(120) | |
| `created_at`, `updated_at` | DATETIME | |

Index: `ix_folders_user_course`, `ix_folders_course_parent`.
Relasi sirkular (folder menjadi turunan dirinya sendiri) ditolak di service.

### `files`
Metadata berkas akademik. Biner ada di filesystem, bukan di tabel ini.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `user_id` | INTEGER | FK `users.id` CASCADE |
| `course_id` | INTEGER | FK `courses.id` ON DELETE SET NULL, nullable |
| `folder_id` | INTEGER | FK `folders.id` ON DELETE SET NULL, nullable |
| `original_filename` | VARCHAR(255) | nama unggahan asli |
| `display_filename` | VARCHAR(255) | nama tampilan (boleh diubah) |
| `storage_filename` | VARCHAR(80) | unik, UUID + ekstensi |
| `storage_path` | VARCHAR(255) | `{user_id}/{uuid}.{ext}`, tidak dikirim ke browser |
| `extension` | VARCHAR(16) | tanpa titik, lowercase |
| `mime_type` | VARCHAR(120) | |
| `file_size` | INTEGER | byte |
| `sha256_hash` | VARCHAR(64) | dasar deteksi duplikat per pengguna |
| `document_type` | VARCHAR(40) | opsional, hasil klasifikasi/manuel |
| `status` | VARCHAR(20) | default `uploaded` |
| `uploaded_at`, `updated_at` | DATETIME | |

Index: `ix_files_user_hash (user_id, sha256_hash)`,
`ix_files_user_course`, `ix_files_user_folder`, `ix_files_user_uploaded`.

### `document_extractions`
Hasil ekstraksi teks, **1:1** dengan `files`.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `file_id` | INTEGER | FK `files.id` CASCADE, unik, index |
| `extracted_text` | TEXT | teks ternormalisasi, dipakai pencarian |
| `extraction_status` | VARCHAR(20) | `pending`/`processing`/`success`/`empty`/`unsupported`/`failed` |
| `page_count` | INTEGER | nullable |
| `extraction_error` | TEXT | nullable |
| `processed_at` | DATETIME | nullable |
| `created_at`, `updated_at` | DATETIME | |

### `classification_results`
Riwayat rekomendasi klasifikasi. Satu berkas boleh punya banyak baris (riwayat);
antrean review hanya menampilkan rekomendasi terbaru per berkas.

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `file_id` | INTEGER | FK `files.id` CASCADE |
| `suggested_course_id` | INTEGER | FK `courses.id` SET NULL, nullable |
| `suggested_topic` | VARCHAR(160) | nullable |
| `suggested_document_type` | VARCHAR(40) | nullable |
| `suggested_filename` | VARCHAR(255) | nullable |
| `classification_method` | VARCHAR(20) | default `rule_based` |
| `score` | FLOAT | skor sinyal kata kunci, **bukan probabilitas** |
| `confidence_label` | VARCHAR(20) | `jelas`/`ambigu`/`belum_pasti` |
| `explanation` | JSON | sinyal & kandidat topik |
| `status` | VARCHAR(20) | `pending`/`accepted`/`rejected`/`edited`/`superseded` |
| `reviewed_at` | DATETIME | nullable |
| `created_at`, `updated_at` | DATETIME | |

Index: `ix_classification_file_created`, `ix_classification_status`.
Rekomendasi tidak pernah mengubah `files.course_id`/nama sampai user menekan
**Terima**. Rekomendasi lama yang belum ditinjau ditandai `superseded` saat
rekomendasi terbaru untuk berkas yang sama diterima/ditolak, sehingga antrean
review tidak menampilkan hasil usang.

### `assignments`
Tugas akademik (Assignment Tracker).

| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | INTEGER | PK |
| `user_id` | INTEGER | FK `users.id` CASCADE |
| `course_id` | INTEGER | FK `courses.id` CASCADE |
| `title` | VARCHAR(255) | |
| `description` | TEXT | nullable |
| `due_date` | DATETIME | UTC |
| `priority` | VARCHAR(20) | `low`/`medium`/`high` |
| `status` | VARCHAR(20) | `not_started`/`in_progress`/`completed` |
| `created_at`, `updated_at` | DATETIME | |

Index: `ix_assignments_user_course`, `ix_assignments_user_due`,
`ix_assignments_user_status`. Properti turunan `is_overdue` dihitung di model
(status belum `completed` dan `due_date < now`).

### `assignment_files`
Tabel pivot many-to-many antara tugas dan berkas.

| Kolom | Tipe | Catatan |
|---|---|---|
| `assignment_id` | INTEGER | FK `assignments.id` CASCADE, PK komposit |
| `file_id` | INTEGER | FK `files.id` CASCADE, PK komposit |

Lampiran hanya boleh berkas pada mata kuliah yang sama dengan tugas.

## Full-text search (FTS5)

Tabel virtual `file_search` (`rowid = files.id`) berisi kolom:
`display_filename`, `original_filename`, `course_name`, `topic`,
`document_type`, `extracted_text`, dengan tokenizer
`unicode61 remove_diacritics 2`.

Tabel ini adalah **turunan** yang dijaga trigger:

- `files` INSERT/UPDATE/DELETE → upsert/hapus baris.
- `document_extractions` INSERT/UPDATE/DELETE → sinkron `extracted_text`.
- `courses` UPDATE `course_name` → sinkron `course_name` untuk berkas terkait.
- `classification_results` INSERT/UPDATE/DELETE → sinkron `topic` terbaru.

`file_search_*` (config/content/data/docsize/idx) adalah tabel bayangan internal
FTS5. Jika build SQLite tidak mendukung FTS5, pencarian memakai fallback `LIKE`
dan menandainya di UI.

## Aturan hapus (cascade)

| Induk dihapus | Dampak |
|---|---|
| `users` | semua semester, course, folder, file, assignment miliknya |
| `semesters` | course (lalu folder, assignment; file menjadi tanpa course) |
| `courses` | folder, assignment; `files.course_id` → NULL |
| `folders` | subfolder (cascade); `files.folder_id` → NULL |
| `files` | extraction, classification, tautan assignment |
| `assignments` | tautan `assignment_files` |

Berkas fisik tidak dihapus permanen saat record dihapus dari UI: service
memindahkannya ke `backend/storage/uploads/trash/{user_id}/` dan pembersihannya
dilakukan manual.

## Migrasi

| Revisi | Isi |
|---|---|
| `0001` | baseline |
| `0002` | users, semesters, courses |
| `0003` | folders, files |
| `0004` | document_extractions |
| `0005` | classification_results |
| `0006` | FTS5 (`file_search`) + trigger |
| `0007` | hapus tabel Study Assistant (summaries, flashcard_sets, flashcards) |
| `0008` | assignments, assignment_files |

Data demo: `backend/seed_demo.py` (idempoten).
