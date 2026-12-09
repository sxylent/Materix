# CampusVault — Arah Desain Visual "Kopi"

> **Status:** implemented on branch `visual-redesign-kopi` — palette, typography, app shell,
> mascot slots, and page sweeps shipped. Image assets for Kopi (3D soft clay renders) are
> still pending; the mascot currently renders a CSS gradient stage with a cat silhouette.
>
> Dokumen keputusan desain untuk redesign visual CampusVault "Kopi" (coral & peach,
> liquid glass terkendali, maskot kucing 3D soft clay).

---

## 1. Ringkasan Arah

**Nama arah: Playful Premium — Coral & Peach dengan maskot Kopi (3D soft clay).**

Tujuan redesign bukan menambah fitur baru, melainkan:

1. Memberi CampusVault identitas visual yang khas dan mudah diingat.
2. Membuat sesi belajar panjang terasa nyaman (permukaan hangat, kontras terkendali).
3. Menempatkan maskot sebagai pemandu status, bukan dekorasi.
4. Menjaga seluruh alur kerja berkas tetap cepat, tenang, dan mudah dibaca.

Prinsip pembatas: **identitas di lapisan emosional, ketenangan di lapisan data.**
Gradient, glass, dan maskot hanya hidup di area sapaan, navigasi mengambang, status
kosong, dan momen umpan balik. Tabel berkas, isi dokumen, dan formulir tetap solid.

### Alternatif yang dipertimbangkan

| Arah | Isi | Alasan tidak dipilih |
|---|---|---|
| A. Warm re-skin | Ganti palet + radius + font saja | Aman, tapi tidak menjawab brief karakter/maskot |
| **B. Playful premium (dipilih)** | Coral/peach + gradient terkendali + liquid glass + Kopi | Khas tanpa mengganggu pekerjaan berkas |
| C. Character-led | Maskot dan ilustrasi mendominasi layout, animasi berat | Berisiko kekanak-kanakan dan menyesaki layar akademik padat |

---

## 2. Kondisi Saat Ini (Audit)

Yang perlu diketahui sebelum migrasi, karena repo sudah punya sistem token:

- `frontend/app/globals.css` memakai `@theme` Tailwind v4 yang **me-remap skala bawaan**
  (`zinc`, `indigo`, `emerald`, `amber`, `sky`, `violet`, `orange`) ke palet
  "Academic Vault": petrol teal + brass, sidebar hijau gelap.
- Banyak komponen masih menulis kelas skala lama (`bg-indigo-50`, `text-zinc-500`,
  `border-zinc-300`), sehingga perubahan identitas cukup dilakukan di level token,
  lalu dibersihkan bertahap di komponen.
- `components/ui/button.tsx`, `card.tsx`, `empty-state.tsx`, `skeleton.tsx` adalah
  titik pusat yang mengubah tampilan hampir seluruh aplikasi.
- Layout dashboard: sidebar gelap 256 px + header 64 px + `main` maksimal 1152 px.
- Bahasa UI: Bahasa Indonesia. Dokumen teknis: Bahasa Indonesia.

Implikasi: redesign **tidak** menulis ulang halaman satu per satu. Urutannya adalah
token → primitif UI → shell (sidebar/header) → dashboard → halaman lain → maskot.

---

## 3. Palet Warna

Warm coral sebagai identitas, peach sebagai atmosfer, "warm ink" menggantikan abu dingin.

| Token | Hex | Peran |
|---|---|---|
| `canvas` | `#FFF9F6` | Latar aplikasi |
| `surface` | `#FFFFFF` | Kartu, tabel, formulir |
| `surface-tint` | `#FFF2EC` | Band seksi, hover baris |
| `surface-muted` | `#FDF0EA` | Latar kontrol sekunder |
| `border` | `#F2E3DD` | Garis, divider |
| `border-strong` | `#E7CFC5` | Border input fokus/netral kuat |
| `fg` | `#2B1D1A` | Teks utama |
| `fg-secondary` | `#6B5550` | Teks sekunder |
| `fg-muted` | `#8A716A` | Metadata, caption |
| `fg-subtle` | `#8A716A` | Placeholder, ikon pasif (disamakan dengan muted agar placeholder tetap ≥4.5:1) |
| `coral-50` | `#FFF3F0` | Latar bertint |
| `coral-100` | `#FFE4DF` | Chip, baris terpilih |
| `coral-200` | `#FFCFC6` | Border aksen |
| `coral-300` | `#FFA899` | Aksen dekoratif |
| `coral-400` | `#FA7F6C` | Hover aksen |
| `coral-500` | `#F4634F` | Brand mark, ikon, ilustrasi |
| `coral-600` | `#D9493C` | Awal gradient CTA |
| `coral-700` | `#C93A2E` | Akhir gradient CTA, link, pressed |
| `coral-800` | `#A62C23` | Teks di atas tint coral muda |
| `peach-100` | `#FFECDD` | Panel lembut |
| `peach-300` | `#FFC49E` | Titik tengah gradient |
| `peach-400` | `#FFAD7A` | Glow highlight |
| `rose-300` | `#FFC7D6` | Aksen mesh gradient |
| `sage` | `#3E8F73` / soft `#EAF6F1` | Sukses |
| `amber` | `#B47818` / soft `#FCF3E4` | Peringatan |
| `berry` | `#C03A50` / soft `#FCEEF1` | Bahaya |
| `sky` | `#3B6FC4` / soft `#EDF4FD` | Informasi |

### Aturan kontras

- Coral terang `#F4634F` **hanya** untuk dekorasi, ikon, dan teks display besar.
- Warna brand solid memakai `coral-700` `#C93A2E` (≈5.1:1 dengan putih), bukan
  `coral-500`. Tombol utama memakai gradient `#C93A2E → #A62C23` agar teks putih
  14 px memenuhi AA di seluruh area tombol.
- Peach tidak pernah dipakai untuk teks isi.
- Badge status memakai pasangan tint + teks gelap (contoh: `#FFF3F0` + `#A62C23`),
  bukan teks putih di atas warna terang.

### Pemetaan token lama → baru

| Lama (skala) | Baru |
|---|---|
| `zinc-50` / `canvas` | `#FFF9F6` |
| `zinc-500` (teks muted) | `#8A716A` |
| `zinc-900` (teks utama) | `#2B1D1A` |
| `indigo-*` / `brand` | skala `coral-*` |
| `sidebar` (petrol gelap) | krem hangat `#FFFDFB` + border `#F2E3DD` |
| `sidebar-accent` (brass) | `coral-600` |

Skala lama tetap dipertahankan sebagai alias selama migrasi agar tidak ada halaman
yang "pecah" di tengah jalan, lalu dihapus setelah semua komponen dimigrasikan.

---

## 4. Gradient

Gradient hanya di permukaan besar yang emosional: hero, onboarding, panggung maskot,
dan state terpilih. Bukan di setiap komponen.

| Nama | Resep | Pemakaian |
|---|---|---|
| `mesh-hero` | Dasar `#FFF9F6`; radial `#FFD9C7` di 15% 0%, radial `#FFC7D6` di 85% 10%, radial `#FFE9D8` di 50% 100%; opasitas 55–65% | Hero dashboard, header onboarding |
| `cta-coral` | `linear-gradient(135deg, #C93A2E, #A62C23)` | Tombol primer, aksi unggah aktif |
| `peach-glow` | `linear-gradient(160deg, #FFE1CC, #FFC9C4)` | Panggung maskot, panel sukses |
| `mascot-spotlight` | radial `#FFE8DA → #FFF4EE → transparent` | Belakang Kopi pada empty state |
| `glass-sheen` | `linear-gradient(120deg, rgba(255,255,255,.8), rgba(255,255,255,.25) 45%, rgba(255,255,255,.55))` | Overlay highlight/border glass |
| `course-tint` | Warna kursus 10–12% di atas putih | Aksen kartu kursus saja |

### Guardrail

- Satu hero gradient per layar; maksimal dua permukaan gradient terlihat bersamaan.
- Tidak ada gradient di belakang tabel berkas, teks ekstraksi, field formulir, atau teks panjang.
- Gradient text hanya untuk satu frasa aksen di hero; tidak pernah untuk body text.
- Tidak ada gradient beranimasi/looping.
- `prefers-reduced-motion` mematikan transisi dekoratif.

---

## 5. Liquid Glass

| Material | Background | Blur / saturasi | Border | Shadow |
|---|---|---|---|---|
| `glass-strong` | `rgba(255,255,255,.70)` | `blur(22px) saturate(150%)` | `1px rgba(255,255,255,.75)` | `0 20px 50px -20px rgba(117,47,35,.22)` |
| `glass-soft` | `rgba(255,255,255,.55)` | `blur(16px) saturate(140%)` | `1px rgba(255,255,255,.6)` | `0 10px 30px -14px rgba(201,58,46,.18)` |
| `glass-tint` | `rgba(255,240,234,.62)` | `blur(18px) saturate(145%)` | `1px rgba(244,99,79,.18)` | `0 16px 40px -18px rgba(201,58,46,.20)` |
| `glass-scrim` | `rgba(43,29,26,.28)` | `blur(8px)` | — | — |

Setiap glass diberi inset highlight atas: `inset 0 1px 0 rgba(255,255,255,.8)`.

**Boleh glass:** header mengambang, search bar, dropdown, popover, notifikasi, bottom
nav mobile, hero dashboard, widget "fokus" terpilih, panel ucapan Kopi, kartu antrean
Smart Organizer.

**Tidak boleh glass:** tabel berkas, daftar dokumen, teks ekstraksi, formulir
pengaturan, panel baca/preview.

**Jaminan keterbacaan:** permukaan yang memuat lebih dari dua baris teks isi wajib
punya opasitas ≥92% putih. Glass hanya untuk label pendek, kontrol, dan framing.

**Fallback:**

- `@supports not (backdrop-filter: blur(1px))` → latar solid `rgba(255,255,255,.94)`.
- `prefers-reduced-transparency: reduce` → semua glass jadi solid.
- Blur di mobile dibatasi 12–16 px dan tidak dipasang pada container yang di-scroll
  (menyebabkan repaint berat).

---

## 6. Maskot: Kopi

Kopi adalah kucing gemuk berbulu krem-peach, dirender **3D soft clay** — bukan
ilustrasi flat, bukan vektor outline.

### 6.1 Karakter

- Bulu krem `#FFF4E8` dengan shading peach `#F6B98B`, bentuk membulat dan matte.
- Kepala besar (≈45% tinggi total), telinga segitiga kecil dengan bagian dalam coral.
- Mata amber besar `#C9823A`, hidung mungil rose, pipi merona `#FFB3A7`.
- Dada berbulu tebal, ekor melingkar.
- Syal coral kecil dengan liontin kunci kuningan — penanda "vault", bukan kostum.
- Render clay: pencahayaan studio lembut dari kiri atas, contact shadow halus,
  latar transparan, tanpa garis tepi.
- Sudut pandang 3/4 dan proporsi konsisten di semua pose.

### 6.2 Sistem Pose

| State | Pose Kopi | Penempatan |
|---|---|---|
| App load / cek auth | Mengintip dari balik folder, berkedip | Kecil, bawah panel loading |
| Login / register | Duduk memegang liontin kunci, satu paw terangkat | Dalam panggung gradient auth |
| Dashboard kosong | Melambai, menunjuk tiga langkah awal | Kartu onboarding |
| Dashboard terisi | Duduk santai, ekor melingkar, senyum lembut | Sisi kanan hero, 140–180 px |
| Berkas kosong | Mengintip dari folder terbuka | Ilustrasi empty state |
| Mata kuliah kosong | Tumpukan buku di sampingnya | Ilustrasi empty state |
| Tugas kosong | Memegang kalender/alarm kecil | Ilustrasi empty state |
| Area drag upload | Memeluk folder berkas | Sudut dropzone |
| Upload berjalan | Membawa berkas, ekor bergoyang pelan | Panel progres |
| Upload sukses | Kedua paw terangkat, mata terpejam senang | Panel sukses + avatar toast 32 px |
| Peringatan duplikat | Memegang dua berkas identik, satu alis terangkat | Panel peringatan |
| Pencarian tanpa hasil | Memegang kaca pembesar, kepala miring | Empty state hasil |
| Telaah klasifikasi | Kacamata bulat kecil, memegang kartu catatan | Kartu Smart Organizer |
| Tugas terlambat | Mengantuk di samping jam alarm | Pengingat lembut, tanpa menyalahkan |
| Error / 404 | Memegang peta atau lentera | Halaman error |

### 6.3 Aturan Pakai

- Maksimal satu Kopi per seksi konten; tidak diulang sebagai latar dekoratif.
- Ukuran: hero 160–220 px, empty state 120–160 px, tip inline 56–72 px,
  avatar toast 32–40 px.
- Kopi tidak pernah muncul di dalam tabel, baris berkas, atau formulir.
- Nada bicara: hangat, ringkas, tanpa bahasa bayi.
  Contoh: *"Tiga kata kunci cocok dengan Kalkulus I. Tinjau sebelum diterapkan."*
- Tidak pernah mengklaim kemampuan AI. Kalimat yang akurat:
  *"Kopi menemukan sinyal kata kunci"*, bukan *"Kopi memahami dokumenmu"*.
- Instans dekoratif memakai `aria-hidden`; pesan penting tetap berupa teks nyata.
- Gerak mikro: bob 2–3 detik, ekor bergoyang saat memproses. Hormati
  `prefers-reduced-motion`.
- Aset akhir: WebP/PNG transparan 1×/2× + logo mark SVG kecil
  (siluet telinga kucing dengan lubang kunci).

### 6.4 Konsekuensi Aset

Karena render 3D soft clay tidak bisa dibuat dari CSS, dibutuhkan aset gambar.
Rencana produksi aset (di fase implementasi):

1. Definisikan character sheet dan pose list di atas sebagai acuan.
2. Hasilkan render per pose dengan gaya seragam (satu sumber, bukan campuran gaya).
3. Simpan di `frontend/public/mascot/` dengan nama stabil
   (`kopi-happy.webp`, `kopi-empty-files.webp`, dst.) + varian `@2x`.
4. Sediakan fallback sementara berbasis CSS (lingkaran gradient + ikon) jika aset
   belum tersedia, agar UI tidak pernah menampilkan gambar rusak.

Jika aset belum siap, redesign tetap berjalan: slot maskot dirender sebagai
panggung `peach-glow` kosong dengan label teks, lalu diisi gambar tanpa mengubah layout.

---

## 7. Tipografi, Radius, Elevasi

| Elemen | Spesifikasi |
|---|---|
| Display / judul seksi | **Bricolage Grotesque** 600–700, tracking sedikit rapat |
| Teks UI & isi | **Plus Jakarta Sans** 400/500/600 |
| Angka statistik | Plus Jakarta Sans 700, tabular numerals |
| Radius kartu | 24 px |
| Radius kontrol (tombol, chip) | 14 px |
| Radius input | 12 px |
| Pill / avatar / badge | full |
| Shadow | hangat, berlapis: `0 1px 2px rgba(80,35,25,.04), 0 12px 32px -16px rgba(120,50,35,.18)` |
| Fokus | ring 2 px `coral-500` + offset 2 px pada `canvas` |

Font dimuat via `next/font/google` seperti pola yang sudah ada (`Geist`), sehingga
tidak ada permintaan runtime ke CDN pihak ketiga di luar build.

---

## 8. Arah Dashboard

```
┌─────────────────────┬──────────────────────────────────────────────┐
│ CampusVault  (logo) │  header glass: cari · notifikasi · profil    │
│ ▣ Dashboard (pill)  │                                              │
│ ▢ Mata Kuliah       │  ╭─ hero mesh gradient ────────────────────╮ │
│ ▢ Semua Berkas      │  │ Selamat datang, Rani        [ Kopi ]   │ │
│ ▢ Upload Center     │  │ 12 berkas · 3 tugas · 1 telaah          │ │
│ ▢ Smart Organizer   │  │ [ Unggah ]  [ Buat tugas ]  (glass)    │ │
│ ▢ Tugas             │  ╰────────────────────────────────────────╯ │
│ ▢ Pengaturan        │  [stat] [stat] [stat] [stat]                 │
│                     │  ╭ berkas terbaru ╮   ╭ tenggat terdekat ╮   │
│                     │  │ solid white    │   │ solid white      │   │
│                     │  ╰────────────────╯   ╰──────────────────╯   │
│                     │  ╭ Antrean Smart Organizer (glass-tint) ───╮ │
│                     │  │ Kopi + 3 rekomendasi menunggu           │ │
│                     │  ╰────────────────────────────────────────╯ │
│                     │  kartu kursus: putih, dot warna, lift halus  │
└─────────────────────┴──────────────────────────────────────────────┘
```

Perilaku:

- Sidebar solid krem hangat (bukan glass) agar navigasi selalu terbaca; item aktif
  menjadi pill coral dengan shadow lembut. Logo memakai mark telinga kucing + lubang kunci.
- Header mengambang sebagai `glass-strong`; pencarian membesar menjadi command bar glass.
- Hero adalah satu-satunya momen gradient besar. Kopi di kanan, tidak di tengah.
- Kartu statistik solid putih dengan tile ikon pastel; satu kartu "fokus" boleh
  memakai tint coral lembut.
- Daftar dan baris dokumen tetap putih solid. Kopi hanya di empty state-nya.
- Antrean Smart Organizer adalah satu-satunya widget glass bertint, karena ia ajakan
  meninjau, bukan konten bacaan.
- Peringatan tenggat terlambat memakai tint peach/amber solid, bukan glass.

---

## 9. Integrasi Maskot per Halaman

| Halaman | Kehadiran Kopi | Catatan |
|---|---|---|
| Login / Register | Panggung gradient + Kopi duduk | Satu-satunya elemen besar di panel kiri |
| Dashboard | Hero (terisi) / onboarding card (kosong) | Tidak muncul lagi di daftar berkas |
| Mata Kuliah | Empty state saja | Kartu kursus tetap bersih |
| Semua Berkas | Empty state + panel peringatan duplikat | Tabel tidak tersentuh |
| Upload Center | Dropzone, progres, sukses, duplikat | Umpan balik status utama |
| Smart Organizer | Kartu antrean telaah | Kopi memegang kartu catatan |
| Tugas | Empty state + pengingat terlambat | Nada suportif |
| Pencarian | Empty state hasil | Dengan kaca pembesar |
| Error / 404 | Satu ilustrasi | Tidak ada teks lucu yang menutupi pesan error |
| Loading global | Siluet mengintip | Halus, tidak berkedip agresif |

Maskot **tidak** dipakai di: tabel berkas, form pengaturan, panel preview dokumen,
dialog konfirmasi hapus (cukup ikon bahaya).

---

## 10. Aksesibilitas & Performa

- Semua pasangan teks/latar diuji minimal AA untuk teks normal; coral terang hanya
  untuk teks ≥24 px atau ikon dekoratif.
- Glass wajib punya fallback solid; tidak ada teks yang hanya terbaca karena blur.
- Fokus keyboard terlihat di semua permukaan termasuk glass.
- `prefers-reduced-motion` dan `prefers-reduced-transparency` dihormati.
- Aset maskot memakai `loading="lazy"` kecuali hero, `width`/`height` eksplisit untuk
  mencegah layout shift, dan total berat halaman awal dijaga (hero ≤120 KB).
- Tidak ada animasi loop tak terbatas kecuali indikator proses yang memang berjalan.

---

## 11. Dampak Implementasi (Belum Dikerjakan)

Perkiraan urutan perubahan saat disetujui:

1. **Token & global** — `frontend/app/globals.css`: palet coral/peach, token semantik
   baru, utilitas `glass-*`, gradient, shadow, fokus, alias skala lama.
2. **Font** — `frontend/app/layout.tsx`: Bricolage Grotesque + Plus Jakarta Sans.
3. **Primitif UI** — `button.tsx`, `card.tsx`, `empty-state.tsx`, `skeleton.tsx`,
   `sonner.tsx`, `dialog.tsx`, `dropdown-menu.tsx`: radius, gradient CTA, slot maskot
   pada empty state, gaya toast.
4. **Shell** — `sidebar.tsx`, `nav-list.tsx`, `header.tsx`, `(dashboard)/layout.tsx`:
   sidebar krem, pill aktif, header glass.
5. **Dashboard** — `dashboard/page.tsx`, `stat-card.tsx`, komponen dashboard lain:
   hero gradient, kartu statistik baru, widget antrean.
6. **Halaman lain** — kursus, berkas, upload, smart organizer, tugas, pencarian,
   auth, error: penyesuaian permukaan + slot maskot.
7. **Aset maskot** — `frontend/public/mascot/*` + komponen `components/mascot/kopi.tsx`
   dengan varian pose, ukuran, dan fallback.

Tidak ada perubahan pada: skema database, endpoint API, algoritma klasifikasi,
pipeline ekstraksi, autentikasi, atau struktur navigasi.

**Risiko utama:** migrasi token bisa menyisakan kombinasi kelas lama yang kontrasnya
buruk (mis. teks `text-white` di atas permukaan yang jadi terang). Mitigasi: audit
grep kelas warna setelah migrasi token, plus pengecekan visual tiap halaman.

---

## 12. Kriteria Penerimaan

1. Semua halaman memakai palet coral/peach secara konsisten; tidak ada sisa aksen
   petrol/indigo yang terlihat.
2. Hanya ada satu gradient hero besar per layar; tabel dan formulir tetap solid.
3. Glass hanya muncul pada elemen yang diizinkan dan punya fallback solid.
4. Kopi tampil pada seluruh titik status yang tercantum di §9, tanpa duplikasi
   dalam satu seksi.
5. Semua teks UI tetap Bahasa Indonesia dan tidak ada fitur yang hilang/berubah perilaku.
6. `npm run lint` bersih dan `npm run build` sukses.
7. Backend test suite tetap hijau (tidak ada perubahan backend).
8. Navigasi keyboard dan pembaca layar tidak mengalami regresi.

---

## 13. Keputusan yang Dikunci

- Maskot: **Kopi**, kucing 3D soft clay, krem-peach, syal coral + liontin kunci.
- Arah visual: **Playful premium** (B), bukan character-led.
- Gradient dan glass dibatasi sesuai §4 dan §5.
- **Aset maskot ditunda atas persetujuan pemilik produk.** Redesign tetap berjalan
  dengan slot panggung CSS (`peach-glow` + siluet) yang siap diisi render Kopi
  tanpa mengubah layout. Tidak ada gambar pengganti yang dipalsukan.
- Fitur, arsitektur, dan alur kerja tidak berubah.
