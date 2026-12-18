# UI_SPEC.md: Spesifikasi Layout dan Desain Antarmuka

**Klasifikasi: INTERNAL**

Berkas ini **mewajibkan** tata letak, ukuran, jarak, komponen, dan perilaku visual. Ia menggantikan sifat "panduan kasar" pada `WIREFRAMES.md` untuk urusan tampilan. Perilaku produk tetap mengikuti `requirements.md`. Bila `UI_SPEC.md` berbeda dari `WIREFRAMES.md` atau `DESIGN_TOKENS.md`, **`UI_SPEC.md` menang**. Token warna dan font tetap di `DESIGN_TOKENS.md`; berkas ini menambah token yang kurang (bagian 4).

## 0. Sumber dan status kepastian

| Sumber | Dipakai untuk | Status |
|---|---|---|
| Apple HIG lewat `dickwu/apple-design-skill` (`references/hig/layout.md`, `typography.md`, `toolbars.md`) | hierarki, perataan, pengelompokan, batas jumlah grup toolbar, ukuran minimum teks, bobot yang disarankan | **Dibaca langsung.** Sumber hanya memberi aturan kualitatif untuk layout dan toolbar; angka jarak dan lebar di bawah adalah **keputusan berkas ini**, bukan kutipan Apple |
| `emilkowalski/skills` (salinan lokal repo, dibaca langsung: `emil-design-eng`, `review-animations/STANDARDS.md`, `fix-layout-shift`, `ui-cheatsheet.md`, `performance-cheatsheet.md`) | durasi, kurva, perilaku tekan/popover/tooltip, performa animasi, aturan layout shift, detail tipografi | **Dibaca langsung.** Bagian 9 dan butir bertanda (Kowalski) di bagian 5 dan 12 berasal dari sana |
| Keputusan perancang berkas ini | semua angka (px, ms, lebar) | ASSUMPTION yang dipilih agar konsisten; boleh diubah pemilik |

## 1. Cacat pada hasil sekarang dan aturan yang memperbaikinya

Berdasarkan tangkapan layar Kalender dan Settings (Prompt 5).

| # | Cacat yang terlihat | Aturan perbaikan |
|---|---|---|
| 1 | Konten menempel ke sidebar dan tepi kanan; checkbox "Ringkasan hari" terpotong | Bagian 2: padding konten 24/32px, tanpa overflow horizontal halaman |
| 2 | Judul "Kalender" muncul dua kali (header dan isi) | Bagian 3: judul halaman hanya di header |
| 3 | Toolbar tersebar di tiga baris, `Undo`/`Redo` polos, "Salin & template (0 dipilih)" selalu tampil, teks bantuan panjang | Bagian 6.2: satu baris toolbar, 3 zona, ikon untuk aksi umum, bantuan pindah ke tooltip |
| 4 | Tampilan awal Minggu | Default **Hari** (`WIREFRAMES.md` bagian 3) |
| 5 | "Tak tercatat 984.0482 mnt" | Bagian 5: semua durasi lewat `formatDuration(menitBulat)` menjadi `16j24m`; menit selalu bilangan bulat |
| 6 | Garis grid rapat dan berat, label jam tak sejajar dengan garisnya | Bagian 6.2: garis jam 1px, garis 10 menit nyaris tak terlihat, label sejajar atas garis |
| 7 | Tombol aktif berupa kotak biru-abu pucat berkontras rendah di tema gelap | Bagian 4 dan 5: status terpilih = permukaan terangkat + teks penuh, bukan isi aksen |
| 8 | Date input bawaan browser (`12/03/2026`) | Bagian 5: Popover + kalender shadcn, format `03 Des 2026` |
| 9 | Panel ringkasan: donut kosong tanpa penjelasan | Bagian 5: empty state tertulis |
| 10 | Settings: tanpa navigasi tab, teks mepet tepi kiri, judul terpotong | Bagian 6.3: panel kiri 200px, konten maks 720px, padding standar |
| 11 | Baris daftar mentah ("Produktif · Produktif", aksi teks `Edit Hapus Arsipkan Jadikan tag tidur` sebaris) | Bagian 5 dan 6.3: baris berstruktur, satu menu "⋯", tag tidur sebagai lencana |
| 12 | Tombol berbeda gaya, tombol "Simpan" menempel pada slider | Bagian 5: satu set varian tombol; slider menyimpan otomatis dan menampilkan nilai |
| 13 | "Hapus" tanpa tanda bahaya atau konfirmasi | Bagian 5: varian destruktif + dialog konfirmasi |

## 2. Kerangka aplikasi (app shell)

```
+-----------+----------------------------------------------------------+
| Sidebar   | Header 48px: [judul halaman]            [aksi halaman] [⌘K]|
| 232px     |----------------------------------------------------------|
| (56 ciut) | Konten: padding 24px (>=1280: 32px); lebar penuh sisa     |
|           |                                                          |
| Settings  |                                                          |
| menempel  |                                                          |
+-----------+----------------------------------------------------------+
```

- Sidebar 232px, ciut 56px (ikon + tooltip). Item tinggi 32px, jarak antar item 2px, ikon 16px, radius 6px. Item aktif: latar `--selected`, teks `--text`, bobot 500. Settings menempel di bawah dengan garis pemisah 1px di atasnya.
- Header tinggi 48px, garis bawah 1px `--border`. Isi: kiri judul halaman (16/24, bobot 600, font heading) dan sidebar toggle; kanan tombol Timer, pencarian ⌘K (tombol ghost dengan petunjuk pintasan), pengalih tema (ikon, bukan select bawaan).
- Area konten: `padding: 24px` (di lebar >= 1280px: 32px). Tidak ada elemen yang menyentuh tepi sidebar, header, atau jendela. **Halaman tidak boleh punya scroll horizontal pada lebar >= 1024px.** Hanya kontainer tertentu (grid kalender, tabel lebar) yang boleh scroll sendiri.
- Lebar maksimum konten: halaman bentuk/pengaturan 720px (rata kiri), halaman daftar/tabel 1200px, kalender dan kanban lebar penuh.
- Skala jarak: **4, 8, 12, 16, 24, 32, 48**. Jangan memakai nilai di luar skala.

## 3. Hierarki judul

- Judul halaman **hanya satu**, di header. Isi halaman tidak mengulanginya.
- Di dalam halaman: judul bagian 16/24 bobot 600 (font heading), jarak 24px di atas dan 12px di bawahnya. Teks bantu 13/18 `--text-muted`.
- Bagian diberi pembatas dengan **ruang kosong dan kartu**, bukan garis ganda. Hindari garis horizontal di antara setiap baris kecuali di tabel.

## 4. Token tambahan (lengkapi `DESIGN_TOKENS.md`)

```css
:root {                                   /* terang */
  --surface: #FFFFFF;  --surface-hover: #F1F3F5;  --selected: #E9EDF1;
  --border-strong: #CBD2D9;  --focus: var(--accent);
  --shadow-pop: 0 4px 16px rgba(16,24,40,.10);          /* hanya popover/menu/dialog */
}
:root[data-theme="dark"] {
  --surface: #1D2126;  --surface-hover: #252A31;  --selected: #2A3038;
  --border-strong: #3A424C;  --focus: var(--accent);
  --shadow-pop: 0 4px 16px rgba(0,0,0,.45);
}
```
Aturan warna: aksen (`--accent`) hanya untuk tombol utama, fokus, dan tautan. **Status terpilih (segmented control, item sidebar, tab) memakai `--selected` dengan teks `--text`**, bukan isi aksen. Warna lain hanya bermakna: kategori tag, hijau/merah aturan waktu, kuning/merah budget. Kartu: latar `--surface`, garis 1px `--border`, tanpa bayangan.

## 5. Tipografi, komponen, dan format

**Tipografi** (web; padanan skala macOS 13pt yang disarankan HIG): isi 14/20 bobot 400; label 13/18 bobot 500; keterangan 12/16 (minimum, jangan lebih kecil); subjudul 16/24 bobot 600; judul halaman 20/28 bobot 600. Bobot yang dipakai hanya 400, 500, 600 (HIG menyarankan menghindari bobot tipis). Angka waktu, jumlah uang, dan kolom angka memakai `font-variant-numeric: tabular-nums` dan rata kanan di tabel. Tidak lebih dari dua keluarga font (Inter dan Raela/fallback Inter). (Kowalski) Judul besar (>= 20px) memakai `letter-spacing: -0.02em`; paragraf panjang (jurnal, catatan) dibatasi `max-width: 65ch`; avatar/penanda warna/ikon di dalam flex memakai `flex-shrink: 0`; angka yang berubah (timer, total) wajib `tabular-nums` agar tidak bergeser; tanggal lebih dari 7 hari lalu tampil absolut (`03 Des 2026`), bukan "340 hari lalu".

**Format wajib** (satu fungsi bersama, dengan unit test): `formatDuration(menit)` menerima bilangan bulat: `0 → "0m"`, `45 → "45m"`, `60 → "1j"`, `190 → "3j10m"`. Nilai pecahan dibulatkan sebelum tampil. `formatRupiah(n)` → `Rp 1.250.000`. `formatDate(d)` → `03 Des 2026`. `formatClock(min)` → `07.00`. Dilarang menampilkan angka mentah dari perhitungan.

**Komponen dasar** (di `src/components/ui`, berbasis shadcn; **dilarang gaya ad-hoc per halaman** dan kontrol bawaan browser tanpa gaya):

| Komponen | Spesifikasi |
|---|---|
| Button | tinggi 32 (kecil 28, besar 36), radius 6, padding horizontal 12, teks 13/500. Varian: `primary` (isi aksen, **maks. satu per toolbar/dialog**), `secondary` (garis 1px), `ghost` (tanpa garis, hover `--surface-hover`), `destructive` (teks/isi `--bad`), `icon` (32x32, wajib `aria-label` dan tooltip). Fokus: outline 2px `--focus` offset 2px. Tombol dinonaktifkan: opasitas 50%, tanpa pointer |
| Segmented control | ToggleGroup tunggal. Tinggi 32, wadah garis 1px radius 6, item padding 12, terpilih `--selected` + teks `--text` bobot 500. Satu kelompok = satu pilihan (layer, rentang) |
| Input, Select, Textarea | tinggi 32 (textarea min 80), radius 6, garis `--border-strong`, fokus outline. Label di atas, 13/500, jarak label-ke-kolom 6px, antar kolom 16px |
| Tanggal dan jam | Popover + kalender shadcn; tampil `03 Des 2026`. Dilarang `<input type=date>` polos |
| Slider | menampilkan nilai di sebelah kanan, **menyimpan otomatis** (debounce 400ms) dan memberi toast "Tersimpan"; tanpa tombol Simpan |
| Switch / Checkbox | Switch untuk aktif/nonaktif langsung berlaku; Checkbox untuk pilihan dalam formulir |
| Tabs | garis bawah 2px pada tab aktif; tinggi 36 |
| Badge/Chip | tinggi 20 (chip tag 24), radius 10, 12/500, warna kategori (latar pastel + teks) dari token |
| Kartu | `--surface`, radius 8, padding 16, garis 1px; judul kartu 14/600 |
| Baris daftar | tinggi minimum 44px, hover `--surface-hover`, struktur `[penanda] nama [lencana] ........ [meta] [⋯]`. Aksi sekunder (Edit, Arsipkan, Hapus) di **menu "⋯"**; maksimal satu aksi inline. Dilarang barisan tautan teks sebaris |
| Tabel | header lengket 36px 12/500 `--text-muted`, baris 40px, garis antar baris 1px samar, angka rata kanan |
| Dialog | lebar 480 (formulir panjang 640), padding 24, judul 16/600, tombol di kanan bawah (utama paling kanan) |
| Konfirmasi hapus | dialog dengan nama item, tombol `destructive`; item yang masuk Sampah menyebut "dapat dipulihkan 30 hari" |
| Toast | kanan bawah, otomatis hilang 4 detik, `aria-live="polite"` |
| Tooltip | muncul 300ms setelah hover; pindah ke tooltip lain langsung muncul; selalu ada untuk tombol ikon |
| Empty state | ikon 24px + judul 14/500 + satu kalimat 13 `--text-muted` + aksi bila ada. Mis. donut kosong: "Belum ada waktu tercatat hari ini" |
| Skeleton | untuk pemuatan > 200ms; bentuk meniru isi |
| Scrollbar | tipis (8px), thumb `--border-strong`, track transparan |

## 6. Pola halaman

### 6.1 Toolbar (aturan umum, dari HIG)
- Satu baris, tinggi 48px, **tiga zona**: kiri (penyaring/tampilan), tengah (navigasi), kanan (aksi). **Maksimal tiga kelompok.** Jarak antar kelompok 16px, dalam kelompok 4px.
- **Satu aksi utama**, di kanan. Aksi umum berupa ikon (Undo, Redo, Filter) dengan tooltip; teks hanya untuk aksi yang ikonnya tidak jelas. **Jangan menaruh tombol bertulisan di samping tombol ikon saja tanpa jarak 8px.**
- Aksi yang jarang atau bersyarat masuk menu "Lainnya"/"Tampilan" (Popover), bukan baris permanen. Teks bantuan tidak boleh berupa baris di bawah toolbar; pindah ke tooltip atau tombol "?".
- Jumlah item terpilih tampil hanya saat ada pilihan, sebagai penanda kecil di toolbar.

### 6.2 Kalender (`/calendar`)
- Toolbar: kiri = segmented **Layer** (Plan | Actual | Realization) lalu segmented **Rentang** (Hari | Minggu | Bulan). Tengah = `[<] [Hari ini] [>]` dan label tanggal `03 Des 2026` yang membuka pemilih tanggal. Kanan = ikon Undo, Redo, menu "Salin & template" (Salin Plan ke Actual di tampilan Actual), tombol utama `+ Buat blok`. Pengalih "Tampilkan gap" dan "Ringkasan hari" ada di menu "Tampilan" (ikon).
- Grid: kolom jam 56px, label jam 12/16 `--text-muted` sejajar tepat dengan garis atas jam. Tinggi 72px per jam. Garis jam 1px `--border`; garis 10 menit 1px dengan opasitas 4%. Header hari lengket setinggi 48px: nama hari (12 `--text-muted`) di atas, tanggal (14/500) di bawah; **hari ini** ditandai lingkaran aksen pada tanggal, bukan seluruh kolom diwarnai.
- Kolom hari lebar minimum 120px; bila tak muat, grid scroll horizontal di dalam kontainernya sendiri.
- Area setelah "sekarang" di Actual: arsir diagonal berkontras rendah. Garis "sekarang" 2px `--bad` dengan titik 8px di kiri.
- Blok: radius 6, padding 4/8, teks 12/16, judul satu baris terpotong dengan tooltip. Plan: tepi putus-putus; Actual: tepi solid. Realization sesuai `requirements.md` FR-02.
- Panel samping: lebar 280px, lengket, dapat ditutup; di bawah 1100px berubah menjadi laci. Isi mengikuti FR-07, dengan durasi lewat `formatDuration` dan empty state.
- Tampilan awal: **Hari**, layer **Actual**, auto-scroll ke sekarang.

### 6.3 Settings (`/settings`)
- Dua panel: navigasi kiri 200px (daftar FR-82, item 32px, aktif `--selected`), isi kanan maksimum 720px dengan padding sama seperti halaman lain. Tidak ada satu halaman panjang berisi semuanya: **satu tab = satu bagian**.
- Tiap bagian terdiri dari kartu berjudul dengan deskripsi satu kalimat. Contoh tab "Tag & Kategori": kartu Kategori (baris: titik warna, nama, lencana `kind`, menu ⋯) dan kartu Tag (baris: titik warna, ikon, nama, lencana kategori, lencana "Tidur" bila tag tidur, menu ⋯ berisi Edit, Jadikan tag tidur, Arsipkan, Hapus). Tombol `+ Tambah tag` dan `+ Tambah kategori` di kanan judul kartu masing-masing.
- Aturan Waktu: tabel (Subjek, Jenis, Menit, Periode, Aktif sebagai Switch, menu ⋯). Pengaturan Tampilan: slider lebar Actual dengan nilai, menyimpan otomatis.

### 6.4 Dashboard
Grid 12 kolom, jarak 16px, kartu sesuai `WIREFRAMES.md` bagian 1: baris pertama PARA (lebar penuh), lalu dua kolom (Habits, Streak/Time map), dan seterusnya; di bawah 1100px menjadi satu kolom. Setiap kartu punya judul 14/600, isi, dan tautan "Lihat semua" 13 di kanan atas.

### 6.5 Daftar dan tabel (Tasks, Resources, Expenses, Sampah, PARA)
Satu toolbar (pencarian di kiri, filter, tampilan, `+ Tambah` utama di kanan). Baris sesuai komponen "Baris daftar"/"Tabel". Status memakai lencana, prioritas memakai ikon + teks. Kanban: kolom lebar 280px, jarak 12px, kartu radius 8 padding 12, kolom scroll vertikal sendiri.

### 6.6 Formulir dan dialog
Label di atas kolom; satu kolom, kecuali pasangan pendek (jam mulai/selesai) yang berdampingan. Tombol batal (secondary) dan simpan (primary) di kanan bawah; Enter menyimpan, Esc membatalkan. Galat tampil di bawah kolom, 12px `--bad`, dengan teks (bukan hanya warna).

### 6.7 Insights, Jurnal, Habits
Insights: grid dua kolom kartu grafik, tiap kartu punya judul, kontrol (Tag | Kategori), dan teks alternatif; palet dari token kategori. Jurnal: tiga panel 240px / fleksibel (maks 720px untuk editor) / 280px. Habits: daftar baris 44px dengan progress bar 6px tinggi.

## 7. Responsif
Titik uji: 1024, 1280, 1536px. Di bawah 1024px: sidebar otomatis ciut, panel samping menjadi laci. Tidak ada teks terpotong tanpa tooltip, dan tidak ada elemen yang saling menimpa. Target klik minimum 32px.

## 8. Dilarang
Kontrol bawaan browser tanpa gaya; barisan tautan teks sebagai aksi; judul ganda; angka mentah atau pecahan panjang; konten menyentuh tepi; isi aksen besar sebagai status terpilih; lebih dari satu tombol utama per toolbar/dialog; tombol teks bersebelahan dengan tombol ikon tanpa jarak; lebih dari tiga kelompok toolbar; bobot font tipis; teks di bawah 12px; bayangan berat; warna sebagai satu-satunya penanda; tombol "Simpan" terpisah untuk pengaturan yang bisa langsung berlaku.

## 9. Gerak (Kowalski, dibaca dari repo)
**Perlu animasi atau tidak (berdasarkan frekuensi pemakaian):** 100+ kali/hari (pintasan keyboard, palet perintah, pindah baris) = **tanpa animasi**; puluhan kali/hari (hover, navigasi daftar) = hapus atau minimal; kadang-kadang (modal, laci, toast) = animasi standar; jarang (onboarding, perayaan) = boleh lebih berkesan. **Aksi yang dipicu keyboard tidak pernah dianimasikan.** Drag blok kalender: tanpa animasi pada blok yang sedang diseret. Setiap animasi harus punya tujuan (konsistensi ruang, status, umpan balik, mencegah perubahan mendadak); "kelihatan keren" bukan alasan.

**Kurva** (jangan memakai easing bawaan CSS yang lemah, jangan `ease-in` untuk UI):
```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);      /* masuk/keluar, default */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);  /* gerak di layar */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);   /* laci/sheet */
```
Masuk/keluar = `--ease-out`; bergerak di layar = `--ease-in-out`; hover/warna = `ease`; gerak konstan (progress) = `linear`.

**Durasi:** tekan tombol 100-160ms; tooltip dan popover kecil 125-200ms; dropdown/select 150-250ms; modal dan laci 200-500ms; toast 400ms `ease`. Animasi UI lain di bawah 300ms.

**Aturan komponen:**
- Tombol dan elemen yang bisa ditekan: `:active { transform: scale(0.97) }` dengan `transition: transform 160ms var(--ease-out)`.
- Jangan pernah animasi dari `scale(0)`; mulai dari `scale(0.95)` + `opacity: 0`.
- Popover/menu berasal dari titik pemicunya (`transform-origin` di pemicu); **modal tetap di tengah**.
- Tooltip: tunda sebelum muncul; setelah satu tooltip terbuka, tooltip berikutnya muncul langsung tanpa animasi (`transition-duration: 0ms`).
- Pakai **transisi CSS**, bukan keyframes, untuk UI yang bisa dipicu cepat berulang (toast, toggle) karena transisi dapat dibatalkan di tengah jalan. Masuknya elemen memakai `@starting-style` bila didukung.
- Asimetris: tahan/menimbang = lambat, respons sistem = cepat (lepas 200ms ease-out).
- Bila crossfade dua keadaan terasa janggal, tambahkan `filter: blur(2px)` selama transisi (di bawah 20px).
- Bila beberapa elemen masuk bersama, jeda antar item 30-80ms dan jangan menahan interaksi selama animasi. Di aplikasi padat ini hanya untuk kartu Dashboard saat pertama dimuat.
- Daftar tidak pernah dianimasi per baris saat difilter atau diurutkan.

**Performa:** animasikan hanya `transform` dan `opacity` (`clip-path` dan tinggi terukur untuk accordion adalah pengecualian). **Dilarang `transition: all`**; tulis properti yang tepat. Daftar panjang divirtualisasi. Jangan memperbarui state React tiap frame (mis. drag): tulis ke `ref.current.style`. Jangan menggerakkan anak lewat CSS variable pada induk. Animasi CSS pada `transform`/`opacity` dipilih dibanding animasi JS.

**Hover:** efek hover hanya di dalam `@media (hover: hover) and (pointer: fine)`.

**`prefers-reduced-motion: reduce`:** hapus gerak berbasis posisi/skala, pertahankan transisi opasitas dan warna yang membantu pemahaman (bukan nol animasi).

**Layout shift (fix-layout-shift):** konten tidak boleh bergeser tanpa aksi pengguna. Skeleton, gambar, grafik, dan panel punya ukuran akhir yang sudah dipesan; angka berubah memakai `tabular-nums`; tombol yang labelnya berubah ("Simpan" → "Menyimpan...") tidak boleh berubah lebar (beri `min-width`); pesan galat dan toast tidak mendorong tombol; `scrollbar-gutter: stable` pada kontainer yang bisa scroll agar halaman tidak melompat saat dialog membuka.

## 10. Urutan pengerjaan perombakan (Prompt 7)
1. Token (bagian 4) dan app shell (bagian 2), pengalih tema. 2. Komponen dasar (bagian 5) dan fungsi format dengan test. 3. Settings (6.3). 4. Kalender (6.2). 5. Halaman lain yang sudah ada (Tasks, PARA, Resources, Dashboard kerangka, Sampah). 6. Gerbang visual (bagian 11). Perilaku, data, dan API **tidak berubah**.

## 11. Gerbang visual (wajib di setiap pekerjaan UI)
1. Sediakan `npm run ui:shots` (Playwright): untuk tiap route yang ada, ambil tangkapan layar di **1024x768 dan 1280x800**, tema **terang dan gelap**, dengan data contoh, ke `docs/ui-shots/<route>-<tema>-<lebar>.png`.
2. Test otomatis (Playwright) per route dan lebar: `document.documentElement.scrollWidth <= window.innerWidth`, tidak ada galat konsol, tidak ada elemen interaktif lebih kecil dari 32px, tidak ada layout shift saat data dimuat (ukur dengan jaringan lambat, dua lebar), tidak ada teks "NaN", "undefined", atau angka dengan lebih dari 0 desimal pada kolom durasi.
3. Agent **melihat** tangkapan layarnya, membandingkannya dengan `docs/mockups/calendar.html` dan bagian terkait berkas ini, lalu memperbaiki selisih sebelum melapor.
4. Laporan akhir memuat daftar centang bagian 12 (lulus/tidak per butir) beserta lokasi tangkapan layar.

## 12. Daftar centang visual (per halaman)
- [ ] Judul halaman hanya satu, di header.
- [ ] Padding konten 24/32px, tidak ada elemen menyentuh tepi, tidak ada scroll horizontal halaman.
- [ ] Toolbar satu baris, maksimal tiga kelompok, satu tombol utama, aksi umum berupa ikon bertooltip.
- [ ] Tidak ada kontrol bawaan browser tanpa gaya (date, select, range, checkbox).
- [ ] Semua durasi, uang, dan tanggal diformat lewat fungsi format.
- [ ] Baris daftar memakai struktur komponen; aksi sekunder di menu ⋯; hapus memakai dialog konfirmasi destruktif.
- [ ] Status terpilih memakai `--selected`, bukan isi aksen; kontras teks AA di tema terang dan gelap.
- [ ] Setiap daftar/grafik kosong punya empty state tertulis.
- [ ] Pengaturan yang langsung berlaku tidak punya tombol Simpan; ada toast.
- [ ] Jarak hanya dari skala 4/8/12/16/24/32/48; teks minimal 12px; bobot 400/500/600.
- [ ] Fokus keyboard terlihat; tombol ikon punya `aria-label`.
- [ ] Tidak ada `transition: all`; tombol punya `:active` scale(0.97); tidak ada animasi pada aksi keyboard; hover dibungkus `(hover: hover)`.
- [ ] Tidak ada layout shift: ukuran skeleton/grafik dipesan, angka `tabular-nums`, label tombol tidak mengubah lebar.
- [ ] Tangkapan layar 1024 dan 1280, terang dan gelap, sudah diperiksa dan dilampirkan.
