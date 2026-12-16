# Materix

Materix adalah aplikasi web manajemen berkas akademik untuk mahasiswa: upload massal, organisasi per semester/kursus/folder, ekstraksi teks, klasifikasi dokumen lokal, pencarian full-text, pratinjau, dan assignment tracker.

Seluruh pemrosesan berjalan lokal tanpa API AI berbayar.

## Teknologi

- **Frontend:** Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Lucide
- **Backend:** Python 3.14, FastAPI, SQLAlchemy, Alembic, SQLite (FTS5)
- **Pemrosesan dokumen:** PyMuPDF, python-docx, python-pptx, openpyxl
- **Klasifikasi lokal:** rule-based (kamus kata kunci, ekstraksi topik, tipe dokumen)

## Status

Seluruh fase implementasi selesai:

- **Phase 1 — Project Foundation**
- **Phase 2 — UI Foundation**
- **Phase 3 — Authentication, Semesters, Courses**
- **Phase 4 — File & Folder Management**
- **Phase 5 — Document Processing**
- **Phase 6 — Smart Classification**
- **Phase 7 — Global Search & Document Viewer**
- **Phase 8 — Assignment Tracker**
- **Phase 9 — Final Testing & Documentation**

Dokumen pendukung:

- `docs/architecture.md` — arsitektur, ERD, API, dependency
- `docs/database.md` — skema tabel, relasi, indeks, FTS5
- `docs/design-visual-kopi.md` — arah desain visual "Kopi" (coral/peach, maskot)
- `frontend/app/design-tokens.md` — referensi token warna, radius, bayangan, dan material
- `docs/runbook.md` — panduan menjalankan, verifikasi, dan reset
- `Plan.md` — spesifikasi dan roadmap proyek

## Desain Antarmuka

Frontend memakai sistem desain coral/peach dengan permukaan hangat, gradien terkendali,
dan sentuhan "liquid glass" hanya pada header, catatan maskot, dan antrean organizer.
Maskot kucing **Kopi** mendampingi keadaan kosong dan momen penting. Seluruh teks
antarmuka berbahasa Indonesia; token warna dan material didefinisikan di
`frontend/app/globals.css` dan didokumentasikan di `frontend/app/design-tokens.md`.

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
{"status":"ok","service":"materix-api","version":"0.1.0","database":"ok"}
```

### Data demo (opsional)

Skrip seed membuat akun demo beserta semester, tiga mata kuliah, folder bersarang, lima dokumen dengan teks asli, rekomendasi klasifikasi, dan empat tugas (terlambat, dikerjakan, mendatang, selesai).

```powershell
cd backend
.venv\Scripts\python seed_demo.py
```

Kredensial demo:

| Field | Nilai |
|---|---|
| Email | `demo@materix.app` |
| Kata sandi | `demo12345` |

Skrip bersifat idempoten: bila akun demo sudah ada, skrip tidak mengubah data.

## Setup Frontend

```powershell
cd frontend
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Buka http://localhost:3000. Halaman awal mengarah ke dashboard; bila belum memiliki sesi, Anda akan diarahkan ke halaman masuk.

## Menjalankan Cepat (Windows)

Setelah backend dan frontend disiapkan sekali (venv, `npm install`, `alembic upgrade head`), jalankan dari root proyek:

| Skrip | Fungsi |
|---|---|
| `start.bat` | Build produksi bila `.next` belum ada, lalu jalankan backend dan frontend di dua jendela. |
| `start.bat build` | Paksa build ulang frontend, lalu jalankan backend dan frontend. |
| `start-dev.bat` | Mode development: uvicorn `--reload` + `next dev` (hot reload). |
| `start-tunnel.bat` | Buka Cloudflare Quick Tunnel ke `http://localhost:3000` (jalankan setelah `start.bat`). |

Kedua skrip start otomatis menghentikan instance lama `node`/`python` yang menempati port 3000/8000, menunggu backend siap, lalu membuka frontend. Backend tetap hanya mendengarkan di `127.0.0.1:8000`; tunnel dan browser eksternal tidak pernah mengakses port tersebut secara langsung.

## Akun Pertama

Bila tidak memakai data demo, buka http://localhost:3000/register, isi nama, email, dan kata sandi minimal 8 karakter. Setelah mendaftar, Anda langsung masuk ke dashboard dan dapat membuat semester serta mata kuliah.

## Dashboard

- Seluruh angka diambil dari endpoint `GET /api/dashboard`: jumlah berkas, mata kuliah, folder, penyimpanan terpakai, berkas tanpa mata kuliah, serta rekomendasi klasifikasi yang menunggu tinjauan.
- Menampilkan lima berkas terbaru, tenggat mendatang, peringatan tugas terlambat, dan ringkasan per mata kuliah (jumlah berkas + ukuran).
- Bila akun masih kosong, dashboard menampilkan langkah awal yang dapat diklik, bukan statistik palsu.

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

- Setelah ekstraksi berhasil, sistem otomatis membuat rekomendasi klasifikasi; Anda juga dapat menjalankan ulang lewat aksi **Klasifikasikan** pada tabel berkas.
- Tinjau rekomendasi pada panel **Smart Organizer** di Upload Center (atau lewat kartu antrean di Dashboard).
- Rekomendasi berisi mata kuliah, topik, jenis dokumen, dan nama berkas yang disarankan. Semuanya dihitung lokal dari kamus kata kunci (`backend/app/ml/data/keywords.json`), ekstraksi topik, dan pola nama berkas.
- Skor yang ditampilkan adalah **skor sinyal** (kekuatan kecocokan kata kunci), bukan probabilitas. Hasil ditandai **Jelas**, **Ambigu**, atau **Belum pasti**; hasil lemah meminta pemilihan manual.
- Rekomendasi **tidak** memindahkan atau mengganti nama berkas sampai Anda menekan **Terima**. **Edit** hanya mengubah rekomendasi; **Tolak** meninggalkan berkas apa adanya.
- Klasifikasi ulang menyimpan riwayat; antrean hanya menampilkan rekomendasi terbaru per berkas, dan rekomendasi lama ditandai `superseded` setelah Anda menerima atau menolak yang terbaru.
- Kamus dapat diperluas dengan menambah entri pada `keywords.json` (nama, alias, bobot kata kunci). Mata kuliah pengguna dicocokkan ke profil lewat nama atau kode.
- Model ML (TF-IDF + Naive Bayes) belum diaktifkan karena belum ada dataset latih berlabel; rule-based adalah mesin klasifikasi aktif. Aplikasi tidak menampilkan klaim model atau metrik palsu.

## Pencarian & Pratinjau

- **Pencarian** mencari nama berkas, nama asli, mata kuliah, jenis dokumen, topik hasil klasifikasi, dan **isi teks** yang sudah diekstrak.
- Indeks full-text memakai SQLite **FTS5** (tabel `file_search`, `rowid = files.id`) yang disinkronkan trigger saat berkas, ekstraksi, mata kuliah, atau topik berubah. Bila build SQLite tidak memiliki FTS5, pencarian otomatis memakai fallback `LIKE` dan menandainya di UI sebagai mode cadangan.
- Hasil mendukung filter mata kuliah, jenis berkas, rentang tanggal, urutan (relevansi/terbaru/terlama/nama/ukuran), dan pagination. Cuplikan isi ditampilkan dengan penanda kecocokan.
- **Pratinjau** tersedia untuk PDF dan gambar (PNG, JPG/JPEG, GIF, WEBP) lewat endpoint aman `GET /api/files/{id}/preview` dengan `Content-Disposition: inline`, `X-Content-Type-Options: nosniff`, dan `Cache-Control: private, no-store`. DOCX, PPTX, XLSX, TXT, dan Markdown hanya dapat diunduh; aplikasi tidak menampilkan pratinjau palsu.
- Path penyimpanan fisik tidak pernah dikirim ke browser. Semua endpoint memeriksa kepemilikan berkas; berkas milik pengguna lain menghasilkan 404.

## Assignment Tracker

- Buat, ubah, dan hapus tugas; setiap tugas terhubung ke satu mata kuliah.
- Isi tenggat waktu, prioritas (**Rendah**, **Sedang**, **Tinggi**), dan status (**Belum dimulai**, **Sedang dikerjakan**, **Selesai**).
- Tab **Semua**, **Mendatang**, dan **Terlambat** dihitung dari backend; filter mata kuliah dan status tersedia.
- Dialog **Detail & lampiran** menampilkan berkas mata kuliah yang sama, memungkinkan melampirkan atau melepas dokumen pendukung. Lampiran lintas mata kuliah ditolak.
- Tugas yang belum selesai dan melewati tenggat ditandai **Terlambat**; dashboard menampilkan tenggat terdekat.

## URL Pengembangan

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Dokumentasi API (Swagger): http://localhost:8000/docs

## Menjalankan Test

```powershell
# Backend (dari folder backend)
.venv\Scripts\python -m pytest tests/ -q

# Frontend (dari folder frontend)
npm run lint
npm run build
```

Test backend memakai database SQLite sementara (bukan `app.db`), storage sementara, dan `EXTRACTION_INLINE=true`. Cakupan mencakup auth, isolasi data antar pengguna, semester, course, folder bersarang, upload/download/delete, deteksi duplikat, ekstraksi, klasifikasi rule-based, approval klasifikasi, sanitasi nama berkas, pencarian FTS, assignment tracker, serta migrasi Alembic.

## Troubleshooting

- **Port 3000/8000 sudah dipakai:** hentikan proses lain atau jalankan dengan port berbeda; sesuaikan `NEXT_PUBLIC_API_URL` bila port backend berubah.
- **`python` tidak dikenali:** gunakan `py -3.14 -m venv .venv` atau jalur Python 3.14 yang terpasang.
- **Database tidak ada:** jalankan `.venv\Scripts\alembic upgrade head` dari folder `backend`.
- **Tabel `assignments` tidak ada pada database lama:** jalankan `.venv\Scripts\alembic upgrade head` (migrasi `0008` membuat tabel assignment dengan aman).
- **Tombol "Periksa koneksi backend" di halaman Pengaturan gagal:** pastikan uvicorn berjalan di port 8000 dan `CORS_ORIGINS` memuat `http://localhost:3000`.
- **Dependency gagal dipasang:** pastikan memakai virtualenv Python 3.14, bukan Python global.

## Limitasi

- OCR untuk PDF/gambar hasil scan belum diimplementasikan.
- Pratinjau DOCX/PPTX/XLSX/TXT/MD hanya berupa unduhan.
- Penyimpanan lokal tidak cocok untuk hosting dengan filesystem ephemeral (Railway/Render tanpa volume persisten).
- Kualitas klasifikasi bergantung pada cakupan kamus `keywords.json`; mata kuliah di luar domain contoh perlu penambahan kata kunci.
- SQLite + FTS5 memadai untuk skala tugas kuliah, bukan beban multi-pengguna konkuren tinggi.
- Pencarian substring/partial word dibatasi tokenisasi FTS5; pencarian prefix didukung.
