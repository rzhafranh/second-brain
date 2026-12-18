# Second Brain — Kalender lokal

## Bantuan, mood dan bahasa

- Tombol `?` di kiri timer membuka bantuan sesuai halaman. Awalnya tertutup; tutup melalui Escape, klik di luar, atau tombol Tutup bantuan.
- Settings → Jurnal: tambah mood, ubah nama/skor, hapus dari pilihan, dan atur lima warna skor. Penghapusan hanya menghilangkan pilihan baru; skor historis tetap tersedia untuk statistik dan jurnal lama tetap dapat diedit. Nama mood yang diubah memperbarui referensi jurnal dalam transaksi. Minimal satu mood aktif. Mood lama dengan skor pecahan memakai warna skor terdekat.
- Settings → Umum → Bahasa: Bahasa Indonesia (default) atau English. Pilihan tersimpan satu tahun di cookie browser; pergantian memuat ulang halaman dan menghormati pengaman jurnal belum tersimpan. Nama data pengguna, label template tersimpan, teks insight Python dan pesan error server yang dikirim sebagai teks tetap mengikuti bahasa sumber. Semua key katalog UI tersedia dalam kedua bahasa, diuji kesetaraan key/parameter.
- Tidak membutuhkan migrasi baru. Konfigurasi mood disimpan pada settings yang sudah tersedia; pengujian tidak mengubah mood pribadi.

Verifikasi: **195 Vitest, 28 pytest, 32 E2E**, TypeScript/ESLint dan build produksi lulus. Matriks visual 4/4 lulus, 16 screenshot dilihat melalui contact sheet: `docs/ui-shots/{help,moods,mood-picker,language}-{light|dark}-{1024|1280}.png`. Rincian checklist: `docs/PERSONALIZATION_REVIEW.md`.

## Menjalankan aplikasi pribadi — diperbaiki 4 Desember 2026

Database pribadi sudah diaktifkan sampai migrasi **0008** (9 migrasi). Sebelumnya hanya dua migrasi awal terpasang, sehingga Dashboard/Tasks gagal 500 dan analytics 503 meskipun pengujian pada database sementara lulus. Backup sebelum aktivasi: `Backups/before-migration-1796345685956.db`. Pemeriksaan SQLite: integrity `ok`, tanpa pelanggaran foreign key. Tidak mengimpor data contoh dan tidak menghapus data/uploads.

```powershell
# Dari folder second-brain:
npm run dev
# Buka http://127.0.0.1:3000
# Di terminal lain, periksa instalasi dan layanan yang sedang berjalan:
npm run doctor
```

Pada instalasi baru atau setelah pembaruan skema, jalankan `npm run db:migrate` sebelum `npm run dev`. Migrasi membackup database yang sudah ada terlebih dahulu. Startup sekarang menolak database tertinggal dengan pesan perbaikan, alih-alih membiarkan halaman gagal. `db:migrate` membaca `.env` dan menghormati `SECOND_BRAIN_DB`, sama seperti aplikasi. Migrasi tidak dijalankan diam-diam saat membuka aplikasi atau build.

Database pribadi yang belum diisi akan menampilkan daftar kosong/angka nol; itu bukan kegagalan layanan. Data contoh tidak otomatis dimasukkan ke database pribadi. Verifikasi perbaikan: Dashboard dan Insights dibuka memakai layanan nyata; endpoint domain dan analytics HTTP 200; `npm run doctor` lulus; **192 unit, 28 pytest, 30 E2E, TypeScript/ESLint lulus**. Sisa audit fitur yang dicatat pada dokumen review tetap berlaku.

## Prompt 14 — Insights (implementasi tersedia, belum tuntas)

`/insights` terhubung ke analytics untuk rentang hari lengkap, compare, grafik waktu/korelasi/keuangan, Plan vs Actual dan ekspor CSV/PNG. Settings → Korelasi menyimpan pasangan kustom. Saat Python mati, halaman menampilkan status dan tombol coba lagi. Detail cakupan, screenshot dan checklist **per butir**: `docs/INSIGHTS_REVIEW.md`; audit AA, palet kategori, rincian PVA/perbandingan dan cakupan ekspor masih terbuka.

Verifikasi: `npm test` lulus (**191 Vitest, 28 pytest, 30 E2E**, TypeScript/ESLint); build produksi lulus. Uji visual Insights 6/6 termasuk CLS nol pada dua lebar. Browser analytics memakai fixture respons; pengujian engine Python terpisah. Data pribadi tidak dimigrasikan/diimpor dan tidak ada migrasi baru pada prompt ini.

```powershell
npm run test:e2e -- tests/e2e/insights.spec.ts
npm run ui:shots -- tests/ui/insights.spec.ts
```

## Prompt 13 — Dashboard dan streak (gerbang visual belum seluruhnya ditutup)

Dashboard `/` kini memakai ringkasan SQLite lokal, tanpa ketergantungan Python. Settings → Dashboard mengatur visibilitas widget; Settings → Streak menyediakan enam kondisi preset, AND/OR, rename dan aktivasi tunggal. Mesin streak mencakup pemulihan sampai tengah malam lokal berikutnya dan pembekuan hasil hari selesai. Rincian checklist visual serta batas verifikasi ada di `docs/DASHBOARD_REVIEW.md`; belum dinyatakan seluruh gerbang selesai.

Verifikasi terakhir: `npm test` lulus (187 Vitest, 28 pytest, 28 E2E, TypeScript dan ESLint), build produksi lulus, 4 matrix screenshot + 2 uji slow-network Dashboard lulus. FR-26 baru diuji pada snapshot SQL hangat; audit visual state terisi/kontras dan CLS tab Settings spesifik masih terbuka.

Migrasi baru `0008_strange_garia.sql` **belum diterapkan ke database pribadi**. Pengembangan, E2E, screenshot, dan pengujian menggunakan SQLite sementara; `data/`, uploads pribadi, dan `Backups` tidak diubah. Untuk aktivasi pribadi nanti, gunakan alur `npm run db:migrate` yang membuat backup sebelum migrasi, bukan migrasi manual.

```powershell
npm run test:unit -- tests/unit/streak.test.ts tests/unit/dashboard.test.ts
npm run ui:shots -- tests/ui/dashboard.spec.ts
```

## Prompt 12 — Layanan analytics

`npm run dev` menjalankan Next.js dan FastAPI lokal pada `127.0.0.1:8001` melalui interpreter venv (dependensi sudah mencakup `tzdata`). Jika belum terpasang: `npm run setup:python`. Python membaca SQLite **read-only** dan tidak memigrasikan database. Endpoint lengkap, parameter, bentuk respons dan batasnya: `docs/API.md` → Analytics.

```powershell
Invoke-RestMethod 'http://127.0.0.1:8001/analytics/plan-vs-actual?from=2026-11-02&to=2026-12-01&tz=Asia/Jakarta'
Invoke-RestMethod 'http://localhost:3000/api/analytics/utilization?compare=previous'
npm run test:python
```

Analytics hanya menghitung hari lengkap sampai kemarin, kecuali ringkasan lokal `/api/dashboard/time-summary` yang hidup sampai sekarang dan tidak membutuhkan Python. TimeStats dan Plan vs Actual TypeScript/Python diuji terhadap `Inputs/expected-stats.json` (lokasi fixture proyek ini). Korelasi Pearson/Spearman minimal 7 hari valid; insight teks hanya untuk perubahan >20% dengan baseline nonnol. Proxy mengembalikan 503 terstruktur bila Python mati. Tidak ada perubahan UI Dashboard/Insights pada prompt layanan ini, tidak ada migrasi baru atau penulisan ke database pribadi. Pasangan kustom dapat dihitung melalui POST; UI penyimpanan pasangan Settings tetap bagian integrasi Insights/Settings berikutnya.

Pengujian analytics meliputi semua endpoint, golden waktu/PVA/korelasi/finance, impor ke SQLite sementara dan pembacaan read-only, blok lintas tengah malam, hari ini dikecualikan, DST, override manual habit, ambang korelasi dan perubahan tepat 20%/lebih dari 20% (termasuk turun ke nol). Peringatan pytest yang tersisa berasal dari alias `BlockingPortal` deprecated pada Starlette, bukan kegagalan test.

## Prompt 11 — Importer data contoh

Jalankan dari root proyek pada terminal PowerShell interaktif:

```powershell
npm run db:migrate
npm run seed:sample
# Hapus hanya sample milik importer, lalu impor ulang:
npm run seed:sample -- --reset-sample
# Izinkan impor pada database berisi data nyata (tetap tidak menimpa data nyata):
npm run seed:sample -- --force
```

Migrasi membuat backup sebelum perubahan skema. Importer juga membuat backup SQLite `VACUUM INTO` di `Backups` **sesudah** konfirmasi `IMPOR`, sebelum menulis. Tidak tersedia bypass konfirmasi; pipeline/non-TTY ditolak. `--force` tidak melewati konfirmasi atau konflik relasi/keunikan/overlap.

Fixture dicari di `sample-data/sample-data.json`, fallback ke lokasi input proyek ini `Inputs/sample-data.json`; README acuannya `Inputs/README.md`. `meta.rules_version` wajib 3. Semua entitas dan relasi diimpor dalam satu transaksi, ID dipetakan ke ULID; kepemilikan sample dicatat di `sample_rows` (migrasi 0007). Vocabulary/default bawaan yang sudah ada dipakai bersama dan tidak dihapus saat reset. Settings yang sudah ada tidak ditimpa. Import ulang tidak menggandakan baris; jumlah blok sample **373 Actual / 426 Plan**, 18 task, 288 habit log, 29 jurnal, 131 transaksi.

Reset menolak jika sample telah diedit atau data non-sample merujuk sample, bukan menghapus/memutus data pengguna. `--reset-sample --force` dapat digabung bila ada data nyata yang tidak berkonflik. Pengujian memakai database sementara; **migrasi/import belum dijalankan pada database pribadi**. Prompt 11 dikerjakan atas izin melanjutkan; ini tidak mengubah status sisa Prompt 7/9/10.

## Prompt 10 — Expenses (berjalan)

`/expenses` menyediakan tabel, filter/urut, Overview, Income, Outcome, Reserved dan kalender. Form mendukung multi-kategori dengan satu primer, relasi PARA/blok waktu, dan beberapa bukti PNG/JPEG/WebP/PDF lokal ≤10 MB per file. Settings → Kategori transaksi & Budget menyediakan default dan tabel budget bulan terpilih. Budget memakai Outcome + Reserved pada kategori primer; donut Outcome saja. Aturan `MONTH_LOCKED` dan catch-up Reserved otomatis diuji dengan jam yang dapat disuntik. Ringkasan jurnal sekarang membaca Outcome nyata.

Migrasi **0006 belum diterapkan pada database pribadi**. Jangan menjalankan migrasi pribadi untuk pengujian. Status dan keterbatasan yang belum ditutup: `docs/EXPENSES_REVIEW.md`. **Prompt 10 belum dinyatakan selesai.**

## Prompt 9 — Daily Journal (berjalan)

Implementasi awal `/journal`: mood wajib, section template bertipe, TipTap Markdown/autosave, ringkasan baca-saja, review minggu/bulan, FTS dan Sampah jurnal. Settings → Jurnal mengelola section dan skor mood. Integrasi habit Journal dan activity `journal_save` tersedia. Upload gambar lokal PNG/JPEG/WebP maks 10 MB melalui endpoint lampiran.

Migrasi **0005 belum diterapkan ke database pribadi**. Pengujian menggunakan SQLite sementara. Autosave entri/review kini berantre dengan draft lokal, retry idempoten create dan penjagaan navigasi; maintenance harian serta cleanup lampiran pasca-commit tersedia. Ringkasan pengeluaran membaca Outcome nyata. Layout tiga panel responsif tersedia. Verifikasi lengkap terakhir: 161 unit, 3 Python, 25 E2E; visual Journal 6/6 dan build lulus. **Prompt 9 belum selesai sepenuhnya**: gerbang UI/audit aksesibilitas belum seluruhnya ditutup; rincian di `docs/JOURNAL_REVIEW.md`.

## Prompt 8 — Habits (selesai)

`/habits` menyediakan grid kartu Hari ini, tabel Mingguan, Heatmap 28 hari, pengubahan target, penautan tag dan pembuatan tag baru bersama habit. Manual (angka/centang/durasi tanpa tag) memakai tombol Isi; durasi bertag membuka Kalender Actual tanggal terkait. Journal membuka jurnal dan selesai hanya dari entri tersimpan. Tomorrow's Scheduling membuka Plan besok dan selesai bila terdapat minimal satu blok Plan besok. Tombol Selesai nonaktif; menu kartu tetap menyediakan pengelolaan dan reset nilai manual. Override manual lama pada habit otomatis dipertahankan di database tetapi diabaikan. Pengelolaan juga tersedia di Settings → Habit. Seed 10 habit dijalankan satu kali; hapus tidak memunculkannya kembali. Angka/durasi selesai dihitung dari target saat ini, bukan snapshot. Lihat `docs/HABIT_SOURCES_REVIEW.md`.

Migrasi baru **0004** belum diterapkan pada data pribadi. Saat hendak mengaktifkan fitur pada database pribadi, hentikan server, jalankan `npm run db:migrate` (backup `VACUUM INTO` otomatis ke `Backups`), kemudian mulai ulang server. Build dan test tidak memigrasikan data pribadi.

`activity_log` mencatat pembukaan aplikasi dan aksi waktu/timer, penyelesaian task, catatan habit serta perubahan resource. Tipe aktivitas jurnal/transaksi sudah tersedia dalam kontrak, tetapi pemicunya menunggu modul berikutnya. Habit Journal memiliki penghubung domain yang diuji; belum tersambung ke entri jurnal karena Prompt 9 belum dibuat. Streak tidak diimplementasikan dalam Prompt 8.

Verifikasi terbaru: **141 unit test, 3 pytest, TypeScript, ESLint, 19 E2E, 68 test visual dan build produksi lulus**. Termasuk slow-data Habits, CRUD/arsip/hapus, aktivitas lintas layanan, validasi form dan screenshot state kosong/gagal/Settings. Prompt 8 selesai; Prompt 9 belum dimulai. Rincian checklist visual dan batas integrasi berikutnya: `docs/HABITS_REVIEW.md`. Utang Prompt 7 tetap tercatat terpisah.

## Prompt 7 — perombakan UI (belum selesai)

Shell 232/56px dan header 48px, komponen bersama, format Indonesia, Settings bertab dan autosave 400ms tersedia. Pemilih tanggal di formulir menggunakan popover. Pengelolaan tipe Resource sekarang di **Settings → Tipe Resource**. Aksi sekunder PARA/Sampah ada di menu ⋯; penghapusan task/resource memakai dialog dengan penjelasan retensi 30 hari.

Jalankan `npm run ui:shots` untuk screenshot 11 route × tema terang/gelap × 1024×768/1280×800 di `docs/ui-shots/`, pemeriksaan target klik, overflow, console dan 14 test API lambat. Seluruh data test disimpan ke SQLite sementara, bukan database pribadi. `docs/UI_REVIEW.md` membedakan kelulusan otomatis dari kekurangan desain; **jangan menganggap Prompt 7 selesai hanya karena test hijau**.

Verifikasi lanjutan: 126 Vitest, 3 pytest, 18 E2E; 58 test visual/pemuatan dan build produksi lulus. Cakupan keadaan tab/dialog, ringkasan kalender layar kecil, audit token/CSS dan tinjauan seluruh screenshot masih perlu diselesaikan sebelum Prompt 8.

## Prompt 6 — Resources

`/resources` kini menyediakan galeri **Pinned**, board **Overview** (drag status), **Reviewed**, **To Review** (Not reviewed + In reviewing), **Inbox**, dan tabel. Pin terpisah dari status. Resource dapat tanpa URL; nama wajib bila tanpa URL. Catatan Markdown memiliki halaman `/resources/ULID` dan editor textarea, disimpan sebagai Markdown tanpa menjalankan HTML.

Tempel URL lalu keluar dari kolom untuk mengambil judul/deskripsi jika nama kosong, atau gunakan tombol Ambil. Simpan juga mencoba metadata server bila field kosong; kegagalan tidak menghalangi penyimpanan (nama fallback URL). Timeout total lima detik, respons maksimal 512 KB, maksimal empat request termasuk redirect. Hanya HTTP/HTTPS publik tanpa kredensial, port standar; DNS divalidasi dan IP koneksi dipatok untuk mencegah akses localhost/private dan DNS rebinding. Tidak ada crawler, AI, atau layanan cloud wajib.

Tanggal ditambahkan memakai tanggal zona waktu aplikasi saat create, tetap terpisah dari created_at dan bisa diedit. URL duplikat (fragment diabaikan) memunculkan peringatan setelah simpan; kedua resource tetap ada. Tag bebas dipisah koma. Pencarian SQLite FTS5 mencakup nama, deskripsi, Markdown dan tag, dengan sorot aman sebagai elemen React (bukan HTML dari database). Query berupa token AND dengan prefix, bukan sintaks FTS mentah.

Tipe awal 14 sesuai requirements, dapat dikelola melalui **Kelola tipe resource**. Tipe terpakai tidak bisa dihapus. Relasi Project mengisi Area otomatis dan bisa diubah. Resource muncul pada tab/detail PARA dan Archives, dapat dipulihkan dari arsip. Penghapusan masuk Sampah 30 hari, dengan restore/purge dan pemeliharaan startup/harian.

Aktivasi pribadi dari root aplikasi: `npm run db:migrate`, lalu restart server. Migrasi `0003_mysterious_grandmaster.sql` menambah empat tabel dan virtual table FTS5; backup pra-migrasi tetap memakai `VACUUM INTO` di `Backups`. Test/build tidak memigrasikan database pribadi. Indeks FTS diperbarui transaksional oleh ResourceService; penulisan SQL langsung di luar service tidak didukung.

Verifikasi Prompt 6: **124 Vitest, 3 pytest, 18 Playwright**, TypeScript, ESLint dan build produksi. Kasus RS-01–RS-04 otomatis, ditambah FTS/edit/tag, timeout/offline, proteksi URL, arsip/Sampah dan retensi. Catatan Prompt 5 yang menyebut Resources placeholder kini digantikan fitur ini.

## Prompt 5 — PARA dan Tasks

`/para` menyediakan CRUD Projects/Areas, detail task/blok tertaut dengan total Actual mingguan/total, tab Archives dan Resources placeholder. Seed area contoh hanya sekali (Karier, Kuliah, Kesehatan, Keuangan). Mengarsipkan Project/Area menanyakan apakah task terbuka ikut diarsipkan; arsip **bukan** Sampah.

`/tasks` menyediakan List, Kanban Status/Priority (drag antar kolom), kalender tenggat, pencarian/filter, editor Nama/Text/Status/Prioritas/Tenggat/Estimasi, subtask, checklist dan Complete. Subtask tidak dibatasi kedalaman domain; menyelesaikan/membuka induk berhenti pada cabang Canceled. Memilih Project mengisi Area, tetap dapat diganti. Estimasi dibandingkan dengan menit Actual tertaut.

Seri Everyday/Every Week mendukung multi-hari dan Repeat until. Kosong berarti tiga bulan; job startup/harian dan pemeriksaan pertama tiap hari memperpanjang saat tersisa kurang dari sebulan. Edit/hapus memiliki cakupan Task ini / dan seterusnya / Semua. Status tidak dirambatkan ke occurrence lain. Perubahan pola membuat ulang occurrence belum selesai; yang selesai dipertahankan. API pembuatan seri menerima pohon `children` dan `checklist` untuk disalin ke tiap occurrence.

Di `/calendar`, buka panel **Tasks**, lalu seret task ke grid. Form meminta satu tag dan membuat Plan tertaut dengan durasi estimasi (fallback 60 menit). Task Inbox/Hold otomatis In progress hanya saat timer dimulai atau Actual manual dibuat, termasuk tanggal mundur; Plan tidak memicu. Form blok/timer memiliki saran relasi Task/Project/Area.

`/trash` menampilkan setiap task terhapus sebagai baris terpisah, sisa retensi 30 hari, Pulihkan dan Hapus permanen. Pemulihan turunan ditolak bila induk masih di Sampah. Job menghapus permanen item kedaluwarsa dan membersihkan task_id blok/timer tanpa menghapus catatan waktu. Sampah juga ditautkan dari Settings.

**Aktivasi database pribadi (PowerShell, dari root aplikasi):**

```powershell
npm run db:migrate
npm run dev
```

Migrasi baru `0002_opposite_blue_marvel.sql` menambah lima tabel; migrator membuat backup `VACUUM INTO` di `Backups` sebelum perubahan. Implementasi/test tidak menjalankan migrasi ke database pribadi secara otomatis. Restart server setelah migrasi. Job tidak memigrasikan skema dan tidak menulis saat build.

Verifikasi Prompt 5: **108 Vitest, 3 pytest, 16 Playwright**, TypeScript, ESLint dan build produksi lulus. TK-01–TK-20 dan SP-01 otomatis, ditambah perubahan pola seri, siklus parent, dan arsip PARA. Semua test memakai database sementara. Resources dan modul fase berikutnya tetap tidak diimplementasikan. Text saat ini editor Markdown sederhana (textarea), bukan rich text. Penyalinan template pohon/checklist tersedia lewat API; UI membuat subtask/checklist setelah task dibuat.

Aplikasi lokal single-user untuk Windows. **Status: Prompt 1–3: fondasi, domain/database, dan UI kalender tersedia.** `/calendar` memiliki Hari/Minggu/Bulan, Plan/Actual serta Realization hanya-lihat. Settings baru memuat lebar Actual pada Realization; halaman fitur lain masih placeholder. Belum ada timer berjalan, import sample ke database pribadi, backup terjadwal, atau endpoint analytics produk.

## Prasyarat

- Windows, PowerShell, Node.js **24 LTS**, npm 11, Python **3.11+** dengan launcher `py`.
- Instalasi pertama memerlukan internet untuk dependensi dan Chromium pengujian. Runtime tidak memerlukan CDN atau cloud.
- `better-sqlite3` memakai binary prebuilt Node LTS. Jika platform tidak mendapat binary, instal Visual Studio Build Tools (Desktop development with C++) dan Python untuk node-gyp.

## Instal dan jalankan (PowerShell)

```powershell
Set-Location 'C:\path\to\second-brain'
npm ci
npm run setup:python
npm run db:migrate
npx playwright install chromium
npm run dev
```

Web: <http://127.0.0.1:3000>. Health analytics: <http://127.0.0.1:8001/health> (`{"status":"ok"}`). `Ctrl+C` menghentikan kedua layanan. Python selalu diluncurkan dari `services/analytics/.venv/Scripts/python.exe`, tanpa aktivasi venv manual.

Port opsional: salin `.env.example` ke `.env`, lalu ubah `WEB_PORT`/`ANALYTICS_PORT`. Kedua server hanya bind `127.0.0.1`. Playwright menggunakan port terpisah **3100** dan output `.next-test`; jangan menjalankan server lain pada port test tersebut.

```powershell
npm run test
npm run build
npm run start
```

`npm test` menjalankan Vitest, pytest, pemeriksaan TypeScript, ESLint, dan Playwright. Pengujian E2E sengaja menjalankan web tanpa Python agar kemandirian kerangka terverifikasi. Build dan test dijalankan bergantian, bukan bersamaan.

Verifikasi kalender: 52 test Vitest, 3 pytest, 10 Playwright; TypeScript, ESLint dan build produksi. Paritas seluruh `days`, `weeks`, `months` (termasuk Plan vs Actual) terhadap golden file tetap diverifikasi di TypeScript dan Python. TM-19 kini mencakup Realization baca-saja di browser. Undo TM-16 masih tingkat domain, bukan UI (secara eksplisit di luar Prompt 3). Warning upstream non-fatal: deprecation alias AnyIO dari Starlette TestClient, dan warning React script saat navigasi 404 pada dev server.

## Perintah

| Perintah | Kegunaan |
|---|---|
| `npm ci` | Instal dependensi terkunci |
| `npm run setup:python` | Buat venv dan instal FastAPI, uvicorn, tzdata, pytest |
| `npm run dev` | Web + analytics bersamaan |
| `npm run build` / `npm run start` | Build / jalankan produksi lokal |
| `npm run db:generate` | Generate migrasi Drizzle dari skema |
| `npm run db:migrate` | Terapkan migrasi maju-saja ke `data/app.db` |
| `npm run db:seed` | Seed idempoten kategori/tag awal dan setting tidur |
| `npm test` | Semua test dan pemeriksaan kualitas |
| `npm run test:unit` / `npm run test:python` / `npm run test:e2e` | Test per lapisan |
| `npm run typecheck` / `npm run lint` | Pemeriksaan statis |

Seed **sample** dan backup harian/pemulihan UI belum tersedia. `db:migrate` membuat backup SQLite via `VACUUM INTO` di `Backups/` sebelum mengubah database yang sudah ada, lalu menerapkan migrasi transaksional dan seed idempoten. Backup pra-migrasi ini tidak memiliki retensi otomatis; simpan untuk pemulihan oleh tahap backup mendatang. Jika migrasi/seed gagal, jangan hapus database; perbaiki masalah lalu jalankan ulang. Jangan hapus atau timpa folder `data/`.

## Struktur dan keputusan

- `apps/web`: Next.js App Router, TypeScript strict, Tailwind 4, fondasi shadcn/ui (Button berbasis Radix), next-intl Indonesia, TanStack Query provider.
- `services/analytics`: FastAPI hanya `/health`; modul agregasi Python murni untuk paritas, tanpa akses database/endpoint fitur.
- `data`: SQLite WAL dengan foreign keys ON; tidak di-commit. Tabel inti, enam tabel time mapping, dan metadata migrasi Drizzle.
- `notebooks`: tempat notebook tahap penutup, belum ada analisis.
- `Inputs`: seluruh dokumen sumber asli. Requirements v3 FINAL bernama `Inputs/requirements_1.md`.
- `docs/DECISIONS.md`: log teknis. `Inputs/DECISIONS.md`: penunjuk catatan keputusan perilaku.

Sidebar menyimpan status ciut secara lokal. Tema Sistem/Terang/Gelap tersimpan di browser. `Ctrl+K` membuka navigasi halaman termasuk Sampah. Ikon timer nonaktif hanya penanda layout, bukan fitur timer.

Inter di-host lokal dari paket `@fontsource/inter`. Raela Grotesque Regular/SemiBold disalin dari `Inputs/Fonts` ke `apps/web/public/fonts`, dengan fallback Inter. Tidak ada unduhan font saat runtime. Telemetri Next.js dinonaktifkan oleh peluncur yang didokumentasikan.

Folder backup: `Backups` di root proyek, sudah digunakan untuk backup pra-migrasi. Paritas finance/korelasi/aturan waktu dan penerimaan fitur di luar Prompt 2 belum diimplementasikan.

## Domain waktu (tanpa UI)

Modul murni di `apps/web/src/lib/time/`: snapping 10 menit, konversi zona waktu via Temporal, validasi satu tag/layer, overlap, batas Actual, rentang timer terkunci, pecah tengah malam, fill/replace, undo hasil operasi massal, agregasi Actual, dan Plan vs Actual. Jam dan pembuat ID dapat disuntik. Interval memakai semantik `[start, end)` sehingga blok bersebelahan sah.

API: `/api/time-blocks`, `/api/tags`, `/api/tag-categories` dan varian `/{id}`. Kontrak dan contoh di `docs/API.md`. Jalankan `npm run db:migrate` sebelum memakai API. Tidak ada endpoint timer/template/bulk pada tahap ini; operasinya baru tersedia sebagai fungsi domain. `task_id`, `project_id`, dan `area_id` adalah kolom ULID nullable tanpa tabel target; validasi relasi menunggu tahap PARA/Tasks.

Fixture dibaca langsung dari `Inputs/sample-data.json` dan `Inputs/expected-stats.json`, tanpa memasukkannya ke database aplikasi. Hasil statistik mengecualikan hari ini; ringkasan hidup dapat memakai `aggregate` dengan batas waktu sekarang. Skor tidak terdefinisi direpresentasikan `null` untuk ditampilkan sebagai `-` pada UI mendatang.

## Kalender

Buka `/calendar`. Pilih Plan/Actual lalu seret area kosong, pilih satu tag dan Simpan (3 interaksi untuk satu jam). Klik blok untuk edit; tepi atas/bawah untuk resize. Enter menyimpan form dan Esc membatalkan. Waktu form dapat melewati tanggal: server memecahnya di tengah malam. Edit/hapus kelompok menawarkan **Terapkan ke kedua bagian** (default aktif). Penghapusan meminta konfirmasi karena Undo sengaja belum dibuat.

Realization menampilkan Plan penuh di bawah Actual yang rata kanan. Tidak ada mutasi dari layer ini; detail menyediakan **Buka di Plan/Actual**. Ubah lebar 50–90% melalui `/settings` (tersimpan di SQLite). Gap dan ringkasan Actual dapat disembunyikan. Ringkasan hari ini dihitung sampai jam server, disegarkan tiap 30 detik. Ringkasan task/aturan menunggu modul terkait, bukan angka simulasi.

`npm run test:e2e` otomatis membuat SQLite baru di `%LOCALAPPDATA%\Temp\opencode\calendar-e2e-*`, migrasi/seed dan mengimpor **time-block contoh saja** dari sample-data dengan pemetaan ULID baru. Server test memakai `SECOND_BRAIN_DB`; database `data/app.db` tidak disentuh. File test sementara dipertahankan untuk diagnosis. Tidak ada endpoint impor publik atau skrip seed sample ke database pribadi pada tahap ini.

Relasi Task/Project/Area di form memakai input ID nullable sementara tabel/pemilih entitasnya belum dibuat.

## Prompt 4 — Operasi kalender

- Header semua halaman menyediakan **Mulai timer**: pilih satu tag dulu, opsional ID Task/Project/Area. Timer disimpan di SQLite dan bertahan saat browser ditutup. Stop membuat Actual sesuai pembulatan domain; durasi terlalu singkat hanya membersihkan timer. Bila Stop gagal overlap, timer tetap berjalan agar data tidak hilang. Rentang terkunci merah berkedip (statis saat reduced motion) dan memblokir penulisan Actual.
- Pengingat browser tiap 60 menit ketika aplikasi terbuka. Indeks pengingat disimpan lokal per timer agar refresh tidak mengulang pengingat yang sudah diterima. Saat aplikasi ditutup tidak ada notifikasi OS/background; saat dibuka kembali pengingat tertinggal diringkas menjadi satu toast terbaru.
- Pilih banyak dengan **Shift+klik**. **Ctrl+D** menggandakan pilihan ke setelah durasi masing-masing; **Alt+drag** menggandakan ke offset drag. Pindah banyak atomik, satu pelanggaran membatalkan seluruh operasi. Duplikat/salin tanggal hanya mengisi bagian kosong.
- Menu **Salin & template**: tanggal tujuan dipisah koma, ubah tag/hapus pilihan, simpan hari sebagai template, pilih template dan pratinjau sebelum menerapkan. Default **Hanya isi bagian kosong**; **Timpa** memangkas/menghapus blok tertutup. Salin Plan ke Actual tersedia per hari dan pada popover Plan per blok, dengan Fill/Replace. Plan masa depan ditolak; hari ini dipotong floor10(now).
- **Ctrl+Z / Ctrl+Shift+Z** dan tombol Undo/Redo: 50 perubahan kalender per sesi tab selama proses server masih hidup. Replace/Timpa hanya bisa dibatalkan/diulang dalam jendela 10 detik; tombol Undo khusus muncul. Riwayat menolak konflik perubahan tab lain dan kunci timer, tidak mengembalikan snapshot seluruh DB. Timer mulai/berhenti bukan objek Undo (blok hasil Stop dapat di-Undo; timer tidak otomatis dimulai lagi).
- Settings menyediakan CRUD tag/kategori, aktivitas sebagai petunjuk/catatan, arsip, tag tidur, dan CRUD aturan harian/mingguan At Least/At Most. Panel kalender mengevaluasi hanya Actual sampai sekarang: hijau/merah tanpa kuning, At Least belum terpenuhi langsung merah.
- Tidak ada migrasi skema baru untuk Prompt 4; tabel Prompt 2 dipakai. Data pengguna tidak diimpor/ditimpa saat pengujian. E2E kini satu worker karena timer dan Settings merupakan singleton aplikasi single-user; test paralel pada satu DB dapat saling mengganggu.

Verifikasi Prompt 4: 82 Vitest, 3 pytest, 14 Playwright, TypeScript, ESLint dan build produksi. Semua TI-01–TI-13, CP-01–CP-05, TR-01–TR-05 menjadi test otomatis. Paritas golden TypeScript/Python tetap berjalan. Task auto-status menunggu modul Tasks; relasi saat ini berupa ID, bukan pemilih entitas.

### Catatan dependensi

`npm audit` saat scaffolding melaporkan 4 temuan moderate pada rantai dev-dependency Drizzle Kit/esbuild (satu advisory dev server). Runtime production tidak terdampak rantai ini. Jangan menjalankan `npm audit fix --force` tanpa meninjau migrasi versi: saran npm adalah downgrade mayor Drizzle Kit. Fondasi tidak menjalankan Drizzle Studio atau esbuild dev server.
# Calendar form refinement

Calendar block forms now use a three-column single-tag radio grid, separate stacked Start/End date and 24-hour time controls, and a subtle optional-links chevron. Timed task due dates use the same shared date/time controls. Long forms scroll vertically as a whole; tags have no separate scrollbar. Verification and screenshots: [calendar form review](docs/CALENDAR_FORM_REVIEW.md).
# Expenses and help layout

Expenses overview has three side-by-side flow totals with enlarged currency amounts and a named Transaction History card above category budgets. Context help uses centered page-only titles and aligned paragraphs. Review/screenshots: [Expenses layout review](docs/EXPENSES_LAYOUT_REVIEW.md).
