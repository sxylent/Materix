# CampusVault

CampusVault adalah aplikasi web manajemen berkas akademik untuk mahasiswa: upload massal, organisasi per semester/kursus/folder, ekstraksi teks dan klasifikasi dokumen lokal, pencarian full-text, preview, ringkasan, flashcard, dan assignment tracker.

Seluruh pemrosesan berjalan lokal tanpa API AI berbayar.

## Teknologi

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Lucide
- **Backend:** Python 3.14, FastAPI, SQLAlchemy, Alembic, SQLite (FTS5)
- **Pemrosesan dokumen:** PyMuPDF, python-docx, python-pptx, openpyxl
- **Klasifikasi lokal:** rule-based, TF-IDF + Multinomial Naive Bayes (opsional)

## Status

Pengembangan bertahap. Tahap yang sudah berjalan:

- **Phase 1 — Project Foundation**
- **Phase 2 — UI Foundation**
- **Phase 3 — Authentication, Semesters, Courses**
- **Phase 4 — File & Folder Management**
- **Phase 5 — Document Processing**

Dokumen perencanaan:

- `docs/architecture.md` — arsitektur, ERD, API, dependency
- `docs/superpowers/plans/2026-12-07-campusvault-master.md` — rencana induk 10 fase
- `docs/superpowers/plans/2026-12-07-phase-1-foundation.md` — detail Phase 1
- `docs/runbook.md` — panduan menjalankan dan memverifikasi project

## Prasyarat

| Tool | Versi minimum |
|---|---|
| Node.js | 24 |
| npm | 11 |
| Python | 3.14 |
| Git | 2.28 |

## Setup Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\alembic upgrade head
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

Verifikasi:

```powershell
curl.exe http://localhost:8000/api/health
```

Respons yang diharapkan:

```json
{"status":"ok","service":"campusvault-api","version":"0.1.0","database":"ok"}
```

## Setup Frontend

```powershell
cd frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Buka http://localhost:3000. Halaman awal mengarah ke dashboard; bila belum memiliki sesi, Anda akan diarahkan ke halaman masuk.

## Akun Pertama

Belum ada akun bawaan. Buka http://localhost:3000/register, isi nama, email, dan kata sandi minimal 8 karakter. Setelah mendaftar, Anda akan langsung masuk ke dashboard dan dapat membuat semester serta mata kuliah.

## Berkas dan Folder

- Upload Center menerima banyak berkas sekaligus (PDF, DOCX, PPTX, XLSX, TXT, MD, PNG, JPG, JPEG, WEBP) dengan progress dan status per berkas.
- Berkas boleh diunggah tanpa mata kuliah; berkas tersebut masuk ke daftar **Tanpa mata kuliah** dan dapat dipindahkan kemudian.
- Duplikat dideteksi dari hash SHA-256. Sistem memberi peringatan, bukan menghapus otomatis; pengguna dapat memilih **Tetap unggah duplikat**.
- Setiap mata kuliah memiliki folder bersarang. Nama folder unik per mata kuliah; pemindahan folder ke turunannya sendiri ditolak.
- Berkas dapat diubah namanya (ekstensi dipertahankan), dipindahkan antar course/folder, diunduh, dan dihapus. File fisik selalu disimpan dengan nama UUID di `backend/storage/uploads/{user_id}/`.
- Menghapus folder non-kosong memerlukan konfirmasi rekursif. Menghapus mata kuliah yang masih berisi berkas menawarkan opsi **pertahankan berkas** (berkas menjadi tanpa mata kuliah).

## Ekstraksi Teks Dokumen

- Teks diekstrak lokal dari PDF (PyMuPDF), DOCX, PPTX, XLSX, TXT, dan Markdown. Gambar hanya disimpan, belum di-OCR.
- Setiap berkas memiliki status ekstraksi: **Menunggu**, **Sedang diekstrak**, **Terekstrak**, **Tanpa teks**, **Tidak didukung**, atau **Gagal ekstraksi**.
- Secara default ekstraksi berjalan di background setelah upload. Untuk demo/test yang deterministik, set `EXTRACTION_INLINE=true` di `backend/.env`.
- Buka aksi **Detail & ekstraksi** pada tabel berkas untuk melihat jumlah halaman, pesan kesalahan, cuplikan teks hasil ekstraksi, dan menjalankan **Ekstrak ulang**.
- Hasil ekstraksi disimpan di tabel `document_extractions`; berkas fisik tidak diubah.

## URL Pengembangan

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Dokumentasi API (Swagger): http://localhost:8000/docs

## Menjalankan Test

```powershell
# Backend
cd backend
.venv\Scripts\pytest -q

# Frontend
cd frontend
npm run lint
npm run build
```

## Troubleshooting

- **Port 3000/8000 sudah dipakai:** hentikan proses lain atau jalankan dengan port berbeda; sesuaikan `NEXT_PUBLIC_API_URL` bila port backend berubah.
- **`python` tidak dikenali:** gunakan `py -3.14 -m venv .venv` atau jalur Python 3.14 yang terpasang.
- **Database tidak ada:** jalankan `.venv\Scripts\alembic upgrade head` dari folder `backend`.
- **Halaman menampilkan "Backend tidak dapat dijangkau":** pastikan uvicorn berjalan di port 8000 dan `CORS_ORIGINS` memuat `http://localhost:3000`.
- **Dependency gagal dipasang:** pastikan memakai virtualenv Python 3.14, bukan Python global.
