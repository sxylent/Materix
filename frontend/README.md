# Materix — Frontend

Antarmuka Next.js 16 (App Router, TypeScript, Tailwind CSS 4) untuk aplikasi
manajemen berkas akademik **Materix**.

## Menjalankan

```powershell
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Buka http://localhost:3000. Backend harus berjalan di http://localhost:8000
(lihat `../README.md`).

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan (Turbopack) |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Pemeriksaan tipe |

## Struktur

- `app/` — route App Router: `(auth)` untuk login/register, `(dashboard)` untuk halaman utama.
- `components/` — komponen reusable per domain (`ui`, `layout`, `files`, `courses`, `upload`, dst.).
- `lib/` — klien API, util format, label klasifikasi.
- `types/` — tipe TypeScript yang mencerminkan schema response backend.
- `app/globals.css` — token desain dan utilitas visual.
