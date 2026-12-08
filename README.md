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
- **Phase 6 — Smart Classification**
- **Phase 7 — Global Search & Document Viewer**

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

## Smart Organizer (Klasifikasi Lokal)

- Jalankan **Klasifikasikan** dari menu aksi pada tabel berkas, lalu tinjau rekomendasi di halaman **Smart Organizer**.
- Rekomendasi berisi mata kuliah, topik, jenis dokumen, dan nama berkas yang disarankan. Semuanya dihitung lokal dari kamus kata kunci (`backend/app/ml/data/keywords.json`), ekstraksi topik, dan pola nama berkas.
- Skor yang ditampilkan adalah **skor sinyal** (kekuatan kecocokan kata kunci), bukan probabilitas. Hasil ditandai **Jelas**, **Ambigu**, atau **Belum pasti**; hasil lemah meminta pemilihan manual.
- Rekomendasi **tidak** memindahkan atau mengganti nama berkas sampai Anda menekan **Terima**. **Edit** hanya mengubah rekomendasi; **Tolak** meninggalkan berkas apa adanya.
- Klasifikasi ulang menyimpan riwayat; antrean hanya menampilkan rekomendasi terbaru per berkas.
- Kamus dapat diperluas dengan menambah entri pada `keywords.json` (nama, alias, bobot kata kunci). Mata kuliah pengguna dicocokkan ke profil lewat nama atau kode.

## Pencarian & Pratinjau

- **Pencarian** mencari nama berkas, nama asli, mata kuliah, jenis dokumen, topik hasil klasifikasi, dan **isi teks** yang sudah diekstrak.
- Indeks full-text memakai SQLite **FTS5** (tabel `file_search`, `rowid = files.id`) yang disinkronkan trigger saat berkas, ekstraksi, mata kuliah, atau topik berubah. Bila build SQLite tidak memiliki FTS5, pencarian otomatis memakai fallback `LIKE` dan menandainya di UI sebagai mode cadangan.
- Hasil mendukung filter mata kuliah, jenis berkas, rentang tanggal, urutan (relevansi/terbaru/terlama/nama/ukuran), dan pagination. Cuplikan isi ditampilkan dengan penanda kecocokan.
- **Pratinjau** tersedia untuk PDF dan gambar (PNG, JPG/JPEG, GIF, WEBP) lewat endpoint aman `GET /api/files/{id}/preview` dengan `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, dan `Cache-Control: private, no-store`. DOCX, PPTX, XLSX, TXT, dan Markdown hanya dapat diunduh; aplikasi tidak menampilkan pratinjau palsu.
- Path penyimpanan fisik tidak pernah dikirim ke browser. Semua endpoint memeriksa kepemilikan berkas; berkas milik pengguna lain menghasilkan 404.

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
