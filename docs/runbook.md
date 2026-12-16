# Runbook — Materix (Lokal)

Panduan operasional untuk pengembangan lokal. Perintah ditulis untuk PowerShell di Windows.

## 1. Prasyarat

- Node.js 24+ dan npm 11+
- Python 3.14
- Git

## 2. Setup pertama kali

### Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install --upgrade pip
.venv\Scripts\pip install -r requirements.txt
Copy-Item .env.example .env
.venv\Scripts\alembic upgrade head
```

`backend/.env` tidak boleh di-commit. Nilai `SECRET_KEY` wajib diganti untuk pemakaian nyata.

### Frontend

```powershell
cd frontend
npm install
Copy-Item .env.local.example .env.local
```

### Data demo (opsional)

```powershell
cd backend
.venv\Scripts\python seed_demo.py
```

Akun demo: `demo@materix.app` / `demo12345`. Skrip idempoten; menjalankannya ulang tidak menggandakan data.

## 3. Menjalankan aplikasi

Terminal 1:

```powershell
cd backend
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

URL:

- http://localhost:3000
- http://localhost:8000/docs

## 4. Verifikasi cepat

```powershell
curl.exe http://localhost:8000/api/health
.venv\Scripts\pytest -q
```

Dari folder `frontend`:

```powershell
npm run lint
npm run build
```

### Dashboard

1. Masuk ke aplikasi dan buka **Dashboard**.
2. Angka total berkas, mata kuliah, penyimpanan, rekomendasi menunggu, serta panel berkas terbaru dan tenggat terdekat berasal dari `GET /api/dashboard`.
3. Bila akun masih kosong, tampil langkah awal; unggah satu berkas atau buat mata kuliah untuk melihat statistik terisi.

### Ekstraksi teks

Ekstraksi berjalan otomatis setelah upload. Default-nya sebagai background task; agar hasil langsung tersedia saat demo, set:

```powershell
# backend/.env
EXTRACTION_INLINE=true
```

Lalu restart uvicorn. Ekstraksi dapat diulang dari UI (**Detail & ekstraksi → Ekstrak ulang**) atau dari Swagger UI (`POST /api/files/{id}/extract`) setelah Anda masuk lewat browser pada origin yang sama.

### Klasifikasi lokal

1. Setelah ekstraksi sukses, backend otomatis membuat satu rekomendasi `pending` per berkas.
2. Untuk menjalankan ulang, buka **Semua Berkas** → menu aksi → **Klasifikasikan**.
3. Buka panel **Smart Organizer** di Upload Center (atau kartu antrean di Dashboard) untuk meninjau saran mata kuliah/topik/jenis/nama.
4. **Terima** menerapkan saran ke metadata berkas; **Edit** hanya mengubah rekomendasi; **Tolak** tidak mengubah apa pun. Rekomendasi lama yang belum ditinjau ditandai `superseded` agar antrean tetap bersih.

Angka **skor sinyal** bukan probabilitas. Kamus kata kunci ada di `backend/app/ml/data/keywords.json`.

### Assignment tracker

1. Buka **Tugas** dari sidebar.
2. Buat tugas baru: pilih mata kuliah, isi judul, tenggat, prioritas, dan status.
3. Gunakan tab **Semua / Mendatang / Terlambat**, filter mata kuliah, dan filter status.
4. Buka menu aksi → **Detail & lampiran** untuk melampirkan berkas dari mata kuliah yang sama atau melepas lampiran.

### Pencarian dan pratinjau

1. Pastikan berkas target sudah **Terekstrak** agar isinya ikut terindeks.
2. Buka **Pencarian** dari header, ketik kata kunci (contoh: `integral parsial`). Hasil menampilkan cuplikan isi dan filter mata kuliah/jenis/tanggal/urutan.
3. Tekan **Pratinjau** pada PDF/gambar untuk membuka modal; gunakan **Sebelumnya/Berikutnya** untuk berpindah hasil, **Unduh** untuk menyimpan, atau **Tab baru** untuk membuka berkas langsung.
4. Format lain tidak menampilkan pratinjau palsu; tombol **Unduh** tetap tersedia.

Indeks full-text dibuat oleh migrasi `0006_full_text_search`. Bila database lama belum punya tabel `file_search` atau trigger, jalankan `.venv\Scripts\alembic upgrade head`. Untuk memastikan indeks konsisten setelah perubahan manual, buka database dan jalankan ulang migrasi tidak diperlukan — trigger yang ada sudah menjaga sinkronisasi; `ensure_search_index`/`rebuild_search_index` tersedia di `app/core/search_index.py` bila perlu membangun ulang.

Tabel assignment dibuat oleh migrasi `0008_assignments`. Database lokal yang sebelumnya dibuat lewat `Base.metadata.create_all` tetap aman karena migrasi memeriksa keberadaan tabel sebelum membuatnya.

## 5. Lokasi data dan artefak

| Path | Isi |
|---|---|
| `backend/data/app.db` | Database SQLite (dibuat oleh Alembic, termasuk indeks FTS `file_search`) |
| `backend/storage/uploads/` | File fisik bernama UUID per user |
| `backend/storage/uploads/trash/` | File yang dihapus dari aplikasi (pembersihan manual) |
| `backend/.env` | Konfigurasi lokal (tidak di-commit) |

Semua path di atas diabaikan git.

## 6. Reset database lokal

```powershell
cd backend
Remove-Item data\app.db -Force -ErrorAction SilentlyContinue
.venv\Scripts\alembic upgrade head
```

Menghapus database akan menghapus akun, semester, mata kuliah, folder, dan metadata berkas. File fisik di `storage/uploads/` tidak ikut terhapus; bersihkan manual bila perlu. Untuk pengembangan, Anda dapat menghapus seluruh folder `backend/storage/uploads/` setelah database di-reset agar tidak ada berkas yatim.

## 7. Troubleshooting

| Gejala | Penyebab umum | Tindakan |
|---|---|---|
| `No module named app` | Perintah dijalankan di luar folder `backend` | `cd backend` lalu ulangi |
| `No 'script_location' key` | `alembic.ini` tidak ditemukan | Jalankan dari folder `backend` |
| `unable to open database file` | Folder `data/` tidak ada | Jalankan `alembic upgrade head` (env.py membuat folder) |
| Frontend gagal konek | Backend mati / origin CORS salah | Cek `http://localhost:8000/api/health` dan `CORS_ORIGINS` |
| Port dipakai | Proses lain di 3000/8000 | Hentikan proses atau ganti port dan `NEXT_PUBLIC_API_URL` |
| Test memakai DB asli | Env test tidak terbaca | Jalankan pytest dari `backend`; `tests/conftest.py` mengarahkan DB ke temp |

## 8. Catatan keamanan pengembangan

- Jangan set `COOKIE_SECURE=true` saat memakai HTTP lokal.
- Jangan commit `.env`, database, atau file upload.
- Gunakan `SECRET_KEY` acak yang panjang bila aplikasi diakses di luar mesin lokal.
