# Requirements: Second Brain Lokal (Time Mapping + PARA + Habits + Journal + Expenses + Tasks + Resources)

**Klasifikasi: INTERNAL**

> Sumber kebenaran untuk coding agent. Baca seluruhnya sebelum menulis kode.
> Bahasa dokumen: Indonesia. Istilah teknis tetap Inggris. Nama tabel, kolom, dan kode ditulis dalam bahasa Inggris.
> Versi: **3 (FINAL)**. Seluruh keputusan produk sudah ditetapkan pemilik. **Tidak ada pertanyaan terbuka.** Hal yang sengaja ditunda ada di `FUTURE_CHANGES.md` dan tidak boleh dikerjakan.
> Bila dokumen berbeda, urutan yang menang: `requirements.md` > `ACCEPTANCE_TESTS.md` > `sample-data/expected-stats.json` > `UI_SPEC.md` (khusus tampilan/layout) > `WIREFRAMES.md` > `DESIGN_TOKENS.md` > `PROMPTS.md`.

---

## 0. Instruksi untuk Coding Agent

1. Bangun bertahap sesuai fase di Bagian 12. Satu fase selesai (kode, test, README) sebelum fase berikutnya.
2. **Tidak ada keputusan produk yang tertinggal.** Bila sebuah perilaku tampak tidak tertulis, pilih perilaku paling sederhana yang konsisten dengan Bagian 4, catat di `docs/DECISIONS.md`, lalu lanjutkan. Jangan menghentikan pekerjaan untuk bertanya. **Satu-satunya pertanyaan yang boleh diajukan ke pemilik**, dan hanya bila jawabannya belum tertulis di prompt awal sesi: (a) lokasi folder backup, (b) path file font Raela Grotesque.
3. Keputusan **teknis internal** (struktur modul, nama variabel, versi patch) diputuskan sendiri dan dicatat di `docs/DECISIONS.md`.
4. Prioritas: stabil di desktop (Windows) dulu.
5. Semua logika waktu wajib punya unit test. **Test penerimaan bersifat wajib**: setiap kasus di `ACCEPTANCE_TESTS.md` menjadi satu test otomatis, dan angka di `sample-data/expected-stats.json` menjadi test paritas (TypeScript dan Python harus sama).
6. Semua data lokal. Tanpa telemetri, tanpa layanan cloud wajib.
7. Item di `FUTURE_CHANGES.md` **tidak dikerjakan**: jangan menambah tabel, kolom, endpoint, atau elemen UI untuknya.

---

## 1. Ringkasan Produk

**Tujuan:** pengganti Notion "Second Brain" untuk satu pengguna, berjalan di komputer lokal, dengan kustomisasi penuh lewat kode. Pembeda utama: **Time Mapping** (catatan waktu per 10 menit, dengan tag, dalam tiga tampilan: **Plan, Actual, Realization**) dan insight statistik agar pengguna melihat ke mana waktunya pergi dan mana yang terbuang.

**Pengguna:** satu orang. Tanpa login pada MVP.

**Prinsip desain:** minimalis dan sederhana seperti Notion.

---

## 2. Keputusan yang Sudah Dikonfirmasi

| Topik | Keputusan |
|---|---|
| Bentuk aplikasi | Web app lokal di browser (`localhost`), komputer **Windows** |
| Stack | Next.js + SQLite, Python (FastAPI) untuk analytics, folder notebook |
| Library | Drizzle ORM, Tailwind + shadcn/ui, FullCalendar (atau kalender custom), Recharts, TipTap, next-intl, TanStack Query, ID bertipe **ULID**, port 3000 (web) dan 8001 (analytics) |
| Data Notion lama | Mulai dari nol, tanpa migrasi. Konektor Notion tidak diperlukan untuk membangun sistem |
| Layer time block | **Plan** dan **Actual** terpisah, plus tampilan **Realization** (gabungan, hanya-lihat) |
| Overlap blok | **Tidak boleh** dalam satu layer (Plan dan Actual masing-masing). Plan dan Actual boleh bersamaan pada waktu yang sama |
| Batas Actual | Blok Actual tidak boleh melewati waktu sekarang (batas dibulatkan ke bawah ke kelipatan 10 menit) |
| Tag per blok | **Tepat 1 tag**. Blok dapat ditautkan ke task/project/area |
| Statistik | Hanya layer Actual. Aturan di 4.2. Insights hanya memuat hari yang sudah berakhir |
| Plan vs Actual | Per hari kalender; aturan di 4.6 |
| Timer | Tag dipilih dulu (1 tag). Pembulatan ke 10 menit terdekat. Pengingat tiap 60 menit. Rentang timer berjalan terkunci |
| Aturan waktu | **At Least** dan **At Most**, dikonfigurasi di Settings |
| Polaritas Good/Bad | Mengikuti `kind` kategori tag: `productive` = Good, `wasted` = Bad, lainnya = Netral. Tidak ada kolom polaritas terpisah |
| Tag awal | Termasuk tag **Tidur** (tag tidur untuk statistik) |
| Hari | Kalender biasa 00.00-24.00, blok melewati tengah malam dipecah otomatis |
| Skor pemanfaatan | Menit produktif dibagi (menit periode dikurangi menit tidur) |
| Mood | 10 mood dengan skor numerik (5.5) |
| Korelasi | Minimal **7 hari** data, pasangan dapat ditambah pengguna |
| PARA | Penghubung semua data. Area contoh disediakan. Dapat di-CRUD |
| Hapus data | Halaman **Sampah** (tabel), 30 hari, dapat dipulihkan |
| Tasks | Subtask bertingkat tak terbatas; seri berulang dibuat di muka dengan cakupan edit (6.8); semua fitur Notion dipertahankan |
| Habits | 10 habit awal, dapat ditambah/dikurangi; habit durasi otomatis dari tag; progress dihitung ulang bila target berubah |
| Streak | Satu streak aplikasi, per hari kalender, dengan preset aturan (6.5) |
| Jurnal | Satu entri per hari; section tipe teks/daftar/checklist (6.6) |
| Expenses | Flow Income, Outcome, **Reserved**; budget per kategori (tanpa budget total, tanpa carry-over); Reserved otomatis; bulan lampau terkunci (6.7) |
| Resources | **Pin** terpisah dari status; URL otomatis jadi judul; Date = tanggal ditambahkan (otomatis, dapat diubah) |
| Tampilan | Isi **Inter**, judul dan subjudul **Raela Grotesque** (file dari pemilik di `apps/web/public/fonts/`; fallback Inter sampai tersedia), aksen biru-abu netral, tema ikut sistem |
| Sidebar | Dashboard, Kalender, Insights, Habits, Jurnal, Expenses, Tasks, Resources, PARA di atas; **Settings menempel di bawah** |
| Nama aplikasi | "Second Brain" (dapat diubah di Settings) |
| Shortcut | Default + dapat dikustomisasi (Fase 1) |
| Backup | Retensi 14 salinan harian; lokasi folder ditanyakan sekali bila belum ada di prompt awal |
| Ditunda | Local AI, mobile, fitur internet, pembacaan struk: lihat `FUTURE_CHANGES.md`. Jangan dikerjakan |

---

## 3. Arsitektur dan Tech Stack

### 3.1 Komponen

```
┌──────────────────────────┐        ┌──────────────────────────────┐
│ Browser (localhost:3000) │ <────> │ Next.js (App Router, TS)     │
└──────────────────────────┘        │  UI + Route Handlers (REST)  │
                                    │  Drizzle ORM (read/write)    │
                                    └───────┬───────────┬──────────┘
                                            │           │ HTTP 127.0.0.1:8001
                                   SQLite   │           ▼
                              (data/app.db) │   ┌─────────────────────────┐
                                            └──>│ Python FastAPI analytics│
                                                │ (SQLite read-only)      │
                                                └─────────────────────────┘
                       data/uploads/   data/backups/   notebooks/
```

### 3.2 Teknologi

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js (stable terbaru), App Router, TypeScript `strict` |
| UI | Tailwind CSS + shadcn/ui (Radix), ikon `lucide-react` |
| Database | SQLite via `better-sqlite3`, mode **WAL**, foreign keys ON |
| ORM/Migrasi | Drizzle ORM + Drizzle Kit |
| Validasi | Zod pada semua route handler |
| Data fetching | TanStack Query |
| Kalender | FullCalendar (paket MIT: `timegrid`, `daygrid`, `interaction`) atau kalender custom. Wajib memenuhi Bagian 6.1 |
| Chart | Recharts, dengan tooltip hover dan label aksesibel |
| Editor | TipTap (simpan Markdown) |
| Pencarian | SQLite FTS5 |
| i18n | `next-intl` (default `id`) |
| Analytics | Python 3.11+, FastAPI, pandas, numpy, scipy, uvicorn, **tzdata** (wajib di Windows) |
| Notebook | Jupyter di `notebooks/`, SQLite read-only |
| Test | Vitest, Playwright, pytest |

### 3.3 Aturan lintas-komponen
- Python **hanya membaca** SQLite (`file:...?mode=ro`). Semua penulisan lewat Next.js.
- Satu perintah menjalankan semuanya: `npm run dev` (Next.js + FastAPI via `concurrently`). Sediakan `npm run start` untuk produksi lokal.
- Server bind ke `127.0.0.1`. Port 3000 dan 8001, dapat diubah lewat `.env`.
- Next.js memanggil Python lewat route handler proxy `/api/analytics/*`.
- **Ketahanan:** bila Python mati, semua halaman selain Insights tetap berfungsi penuh. Insights menampilkan status "layanan analitik tidak aktif" dengan tombol coba lagi. Ringkasan sederhana di Dashboard (waktu per tag hari ini, progres habit, total pengeluaran) dihitung langsung oleh Next.js lewat SQL.
- Zona waktu default `Asia/Jakarta`, dapat diubah. Simpan timestamp sebagai UTC ISO-8601, konversi saat tampil dan saat menentukan batas hari.

### 3.4 Struktur repo

```
/
├─ apps/web/                 # Next.js
│  ├─ src/app/               # /, /calendar, /insights, /habits, /journal, /expenses, /tasks, /resources, /para, /trash, /settings
│  ├─ src/db/                # schema Drizzle, migrasi, seed
│  ├─ src/lib/time/          # snapping, overlap, split midnight, agregasi (unit-tested)
│  ├─ public/fonts/          # file font (Raela Grotesque, Inter)
│  └─ src/components/
├─ services/analytics/       # FastAPI
├─ notebooks/
├─ sample-data/              # data contoh (lihat Bagian 14)
├─ data/                     # app.db, uploads/, backups/  (di-.gitignore)
├─ docs/                     # DECISIONS.md, API.md, mockups/calendar.html
├─ AGENTS.md, requirements.md, WIREFRAMES.md, DESIGN_TOKENS.md, UI_SPEC.md, ACCEPTANCE_TESTS.md, PROMPTS.md, FUTURE_CHANGES.md, OPEN_QUESTIONS.md (kosong)
└─ README.md
```

### 3.5 Catatan Windows
- **Jangan** memakai skrip bash. Semua skrip pembantu ditulis dengan Node.js atau Python (lintas platform) dan perintah README harus berjalan di PowerShell.
- `better-sqlite3` menggunakan binary bawaan. Gunakan Node.js LTS yang punya prebuilt binary. Jika perlu build dari sumber, dokumentasikan prasyaratnya di README.
- Python: buat venv di `services/analytics/.venv`. Skrip Node peluncur harus mencari interpreter venv (`.venv\Scripts\python.exe`), bukan mengandalkan `python` global. Pasang `tzdata`.
- Path: gunakan `path.join`/`pathlib`, tangani spasi di path (lokasi backup bisa di folder berspasi). Nama file unggahan di-*sanitize* dari karakter terlarang Windows (`<>:"/\|?*`) dan nama reservasi (`CON`, `NUL`, dan sejenisnya). Hindari path sangat panjang.
- Hindari symlink. Pastikan fitur backup memakai `VACUUM INTO` atau API backup SQLite, bukan menyalin file `.db` mentah saat berjalan (WAL).
- Windows Firewall bisa memunculkan peringatan pada run pertama. Bind ke `127.0.0.1` mengurangi hal ini.

---

## 4. Konsep Inti dan Aturan Domain

### 4.1 Time Mapping
- **Granularitas 10 menit.** `start_at` dan `end_at` selalu kelipatan 10 menit, `end_at > start_at`.
- **Dua layer** (`layer`):
  - **Plan:** rencana. Dapat dibuat untuk hari lampau, hari ini, dan hari mendatang. Task yang dijadwalkan ke kalender menjadi blok Plan.
  - **Actual:** realisasi. Dibuat lewat drag, form, timer, template, duplikat, salin ke hari lain, atau Salin Plan ke Actual.
- **Satu tag per blok**, wajib. Blok dapat ditautkan ke Task, Project, dan/atau Area (opsional).
- **Tanpa overlap dalam satu layer.** Dua blok Plan tidak boleh beririsan, dua blok Actual tidak boleh beririsan. Plan dan Actual boleh menempati waktu yang sama (itulah yang dibandingkan di Realization). Upaya membuat, memindah, atau mengubah ukuran blok hingga beririsan ditolak dengan error `BLOCK_OVERLAP`: "Blok tidak boleh overlap. Hanya bagian yang kosong yang dapat diisi." Aksi massal dan template hanya mengisi bagian yang kosong (pengecualian: Replace dan Timpa, lihat 6.1).
- **Actual tidak boleh melewati waktu sekarang.** Batas = waktu sekarang **dibulatkan ke bawah** ke kelipatan 10 menit (11.46 menjadi 11.40). Berlaku di semua jalur: drag, form, pindah, ubah ukuran, template, duplikat, salin ke hari lain, aksi massal, Salin Plan ke Actual. Hari mendatang tidak dapat diisi Actual. Error `ACTUAL_IN_FUTURE`: "Blok Actual tidak boleh melewati waktu sekarang (batas: 11.40)." Untuk aksi massal dan template, bagian yang melewati batas dilewati (tidak dibuat) dan toast melaporkan jumlahnya. Blok Actual hari lampau yang melewati tengah malam dan seluruhnya sudah berlalu dipecah otomatis.
- **Blok melewati tengah malam:** hari adalah kalender biasa. Blok yang melewati 00.00 (mis. tidur 22.00-04.10) **dipecah otomatis** menjadi blok-blok per hari yang berbagi `split_group_id`. Mengedit atau menghapus salah satu menawarkan "terapkan ke kedua bagian" (pilihan awal: ya). Validasi overlap dan batas "sekarang" berlaku per potongan.
- **Waktu tak tercatat (gap):** bagian hari yang tidak tertutup blok **Actual**.
- **Hari berjalan:** pada panel yang hidup (Dashboard, panel samping kalender, warna aturan waktu hari ini), perhitungan hanya sampai waktu sekarang. Halaman **Insights tidak memuat hari ini** (4.2).
- Hari lampau dapat diubah bebas (selama aturan di atas terpenuhi). Perubahan pada hari lampau mengubah angka Insights karena Insights dihitung ulang, bukan snapshot.
- **Timer berjalan** mengunci rentangnya terhadap penulisan Actual (FR-14).

### 4.2 Aturan perhitungan statistik (FINAL)

Karena tidak ada overlap dan satu blok hanya satu tag, penjumlahan sama dengan gabungan interval; modul agregasi cukup menjumlahkan durasi.

1. **Waktu per tag** = jumlah durasi blok Actual bertag itu pada periode (dipotong batas hari).
2. **Waktu per kategori** = jumlah waktu semua tag dalam kategori itu.
3. **Total waktu terlacak** = jumlah durasi seluruh blok Actual.
4. **Waktu terbuang** = jumlah waktu kategori ber-`kind = wasted`.
5. **Waktu tak tercatat** = menit periode dikurangi total terlacak (hari lengkap = 1440 menit).
6. **Skor pemanfaatan** = menit kategori `productive` dibagi (menit periode dikurangi menit tag tidur). Bila penyebut <= 0, tampil "-".
7. Toggle di Settings: "Anggap waktu tak tercatat sebagai terbuang" (default **mati**).
8. **Kapan statistik dihitung:** seluruh statistik di **Insights** hanya memuat hari yang **sudah berakhir**; yang terbaru adalah **kemarin**. Hari ini menunggu sampai berakhir. **Tetap hidup (sampai sekarang):** Dashboard, panel samping kalender, dan warna aturan waktu hari ini.
9. Tulis seluruh agregasi di satu modul (`src/lib/time/aggregate.ts` dan padanannya di Python). Hasil keduanya wajib sama persis dengan `sample-data/expected-stats.json`.

### 4.3 PARA sebagai penghubung semua data
- **Projects**, **Areas**, **Resources**, **Archives**.
- Entitas berikut punya relasi opsional `project_id` dan `area_id`: **task, blok waktu, resource, entri jurnal, transaksi**. Habit memiliki `area_id` opsional.
- **Archives** adalah penanda `archived_at` pada project/area/resource. Halaman Archives mengagregasi item berarsip dengan tombol Pulihkan.
- Mengarsipkan Project yang masih punya task terbuka: **tanya** (ikut diarsipkan atau tidak), tidak otomatis.
- Memilih Project mengisi Area induknya otomatis (dapat diubah).
- Halaman detail Project/Area: semua item tertaut dan **total waktu** (jumlah durasi blok Actual tertaut, per minggu dan total; dijumlahkan dari blok Actual tertaut).
- Status Project: Planning, Active, On Hold, Completed.
- **Area contoh** (seed, dapat di-CRUD): Karier, Kuliah, Kesehatan, Keuangan.

### 4.4 Sampah (soft delete)
- Task, resource, entri jurnal, dan transaksi yang dihapus masuk **Sampah** (`deleted_at`), disimpan **30 hari**, lalu dihapus permanen otomatis (job saat startup dan harian).
- Halaman `/trash`: tabel (jenis, nama, tanggal dihapus, sisa hari) dengan **Pulihkan** dan **Hapus permanen**. Dapat dibuka dari Settings dan command palette.
- **Hapus task bertingkat:** menghapus sebuah node menghapus seluruh turunannya di semua tingkat. Setiap node masuk Sampah sebagai **barisnya sendiri**. Memulihkan induk memulihkan seluruh turunan yang ikut terhapus bersamanya. Memulihkan turunan saat induknya masih di Sampah ditolak dengan error `TRASH_PARENT_DELETED`: "Pulihkan task induk terlebih dahulu."
- Transaksi pada bulan lampau tidak dapat dihapus maupun dipulihkan (6.7, `MONTH_LOCKED`).
- Blok waktu tidak masuk Sampah (cukup Undo).

### 4.5 Satuan dan format
- Mata uang **IDR**, integer, tampil `Rp 1.250.000`.
- Tanggal `DD MMM YYYY`, waktu 24 jam (`07.00`), minggu mulai **Senin** (dapat diubah).

### 4.6 Plan vs Actual (FINAL)

Membandingkan blok Plan dan Actual **pada hari kalender yang sama**, hanya untuk hari yang sudah berakhir. Blok hasil pecah tengah malam diperlakukan sebagai blok terpisah per hari.

**Pencocokan:** blok Actual A cocok dengan blok Plan P bila **tag sama** dan waktunya **beririsan** (irisan > 0 menit, seberapa pun).

**Per tag, per hari:**
- `plan_min` = jumlah menit blok Plan bertag itu.
- `matched_min` = jumlah menit **penuh** dari blok Actual **berbeda** bertag itu yang beririsan dengan minimal satu blok Plan bertag itu. Menit di luar jendela Plan **ikut dihitung**. Satu blok Actual yang beririsan dengan dua blok Plan hanya dihitung sekali.
- `pct` = `matched_min / plan_min`. `diff_min` = `matched_min - plan_min`.
- **Per kategori** = penjumlahan seluruh tag dalam kategori (tag tanpa Plan hari itu tidak ikut).

**Polaritas** mengikuti `kind` kategori:

| `kind` | Polaritas | Status per blok Plan |
|---|---|---|
| `productive` | Good (At Least) | Berhasil bila menit Actual yang cocok untuk blok itu >= durasi blok Plan. Di bawah 100% = **gagal** (hanya status; seluruh menit tetap dihitung). Kelebihan di atas 100% = bagus |
| `wasted` | Bad (At Most) | Berhasil bila menit Actual yang cocok <= durasi blok Plan. Di atas 100% = **overtime** |
| `maintenance`, `rest`, `neutral` | **Netral** | Persen dan selisih menit tetap dihitung dan ditampilkan, **tanpa** status berhasil/gagal, tanpa label surplus/overtime, dan tidak masuk metrik (d) dan (e) |

**Metrik harian:**
- (a) persen terealisasi per tag dan per kategori.
- (b) selisih menit per tag dan per kategori.
- (c) rata-rata keterlambatan mulai (menit; selisih antara mulai blok Actual cocok yang paling awal dan mulai blok Plan, bertanda: positif = terlambat, negatif = lebih awal; hanya blok Plan yang punya blok Actual cocok). **Hanya informasi**; tidak memengaruhi berhasil/gagal.
- (d) persen blok Plan yang berhasil = blok berhasil dibagi blok berstatus (Good dan Bad saja). Tanpa blok berstatus: tampil "-".
- (e) **skor kepatuhan harian** = jumlah `matched_min` tag Good dibagi jumlah `plan_min` tag Good. Boleh melebihi 100%. Tag Bad dilihat lewat status berhasil/gagalnya, tidak masuk skor.

**Mingguan dan bulanan:** rata-rata dari persen harian per item (tag atau kategori). Hari tanpa Plan untuk item itu **dikecualikan** dari rata-rata (pembagian tidak terdefinisi). Hari ini dikecualikan. Tampilkan jumlah hari yang dihitung. Minggu mengikuti `week_start`.

Contoh hitung: Plan Deep Work 08.00-12.00 (240 menit). Actual Deep Work 07.30-12.00 (270 menit) beririsan dengan Plan: `matched_min` = 270, `pct` = 112,5% (surplus, bagus). Actual 08.00-12.00: 100% (berhasil). Actual hanya 09.00-10.00 (60 menit): 25% (gagal).

---

## 5. Model Data (SQLite)

> Kerangka. Agent boleh menambah kolom/indeks selama konsisten. Semua tabel memiliki `id` (ULID teks), `created_at`, `updated_at`. Tabel yang dapat dihapus (task, resource, journal_entries, transactions) memiliki `deleted_at`.

### 5.1 Inti
| Tabel | Kolom penting |
|---|---|
| `settings` | `key` PK, `value` JSON (timezone, week_start, theme, accent, language, app_name, sleep_tag_id, waste_counts_untracked, realization_actual_width_pct=75, timer_reminder_min=60, mood_scores, shortcuts, streak (preset aktif), backup) |
| `attachments` | `entity_type`, `entity_id`, `file_path`, `original_name`, `mime`, `size_bytes` |

### 5.2 Time mapping
| Tabel | Kolom penting |
|---|---|
| `tag_categories` | `name`, `kind` ENUM(`productive`,`maintenance`,`rest`,`wasted`,`neutral`), `color`, `sort_order` |
| `tags` | `name` UNIQUE, `category_id`, `color`, `icon`, `description`, `activities` JSON array string, `default_duration_min` NULL, `archived_at` |
| `time_rules` | `subject_type` ENUM(`tag`,`category`), `subject_id`, `rule` ENUM(`at_least`,`at_most`), `minutes`, `period` ENUM(`day`,`week`), `active` |
| `time_blocks` | `layer` ENUM(`plan`,`actual`), `tag_id` NOT NULL (**satu tag**), `start_at`, `end_at` (UTC ISO), `title` NULL, `note` NULL, `task_id`, `project_id`, `area_id`, `split_group_id` NULL, `source` ENUM(`manual`,`timer`,`template`,`copy`) |
| `day_templates` | `name`, `blocks` JSON `[{start_min,end_min,tag_id,title?}]` |
| `active_timer` | satu baris: `started_at`, `tag_id`, `task_id`, `project_id`, `area_id`, `note` |

Indeks: `time_blocks(layer,start_at)`, `time_blocks(end_at)`, `time_blocks(tag_id)`, `time_blocks(task_id)`, `time_blocks(project_id)`.
Integritas: CHECK menit kelipatan 10 dan `end_at > start_at`; trigger `BEFORE INSERT/UPDATE` menolak irisan pada `layer` yang sama (cadangan di bawah pemeriksaan modul domain, yang tetap menjadi sumber pesan error).

### 5.3 PARA, task, resource
| Tabel | Kolom penting |
|---|---|
| `areas` | `name`, `description`, `icon`, `archived_at` |
| `projects` | `name`, `description`, `status` ENUM(`planning`,`active`,`on_hold`,`completed`), `area_id`, `start_date`, `due_date`, `archived_at` |
| `tasks` | `title`, `notes` (Markdown, = "Text" Notion), `status` ENUM(`inbox`,`in_progress`,`hold`,`completed`,`canceled`), `priority` ENUM(`low`,`medium`,`high`), `due_date` (tanggal atau tanggal+jam), `completed_at`, `parent_task_id` NULL (**bertingkat tak terbatas**), `estimate_min` NULL (kelipatan 10), `project_id`, `area_id`, `series_id` NULL (FK `task_series`), `sort_order` |
| `task_series` | `frequency` ENUM(`daily`,`weekly`), `weekdays` JSON (0=Senin; untuk `weekly` boleh lebih dari satu), `until` DATE NULL (NULL = tanpa batas, dibuat per 3 bulan), `generated_through` DATE, `ended_at` NULL (diisi bila seri diakhiri lewat "Task ini dan seterusnya"), `template` JSON (judul, prioritas, estimasi, catatan, project/area, subtask, checklist) |
| `task_checklist_items` | `task_id`, `text`, `done`, `position` |
| `resource_types` | `name`, `color` |
| `resources` | `name`, `url` NULL, `domain` NULL, `description` NULL, `type_id`, `status` ENUM(`inbox`,`not_reviewed`,`in_reviewing`,`reviewed`), `pinned` BOOL, `notes_md`, `added_date` DATE (otomatis = tanggal dibuat, dapat diubah), `project_id`, `area_id`, `archived_at` |
| `tags_free`, `resource_tags` | tag bebas dan relasi many-to-many |
| `resources_fts` | FTS5 atas `name`, `description`, `notes_md`, tag |

Catatan: `status = completed` ⇔ `completed_at` terisi ⇔ checkbox "Complete" tercentang (disinkronkan).

### 5.4 Habit dan streak
| Tabel | Kolom penting |
|---|---|
| `habits` | `name`, `type` ENUM(`check`,`number`,`duration`), `target_value` NULL, `unit` NULL, `schedule_days` JSON (0=Senin, default semua hari), `area_id` NULL, `sort_order`, `archived_at` |
| `habit_tags` | `habit_id`, `tag_id` (tag yang otomatis mengisi habit tipe `duration`) |
| `habit_logs` | `habit_id`, `date`, `value`, `source` ENUM(`manual`,`auto`), `completed` (hanya untuk tipe `check`). UNIQUE(`habit_id`,`date`) |
| `activity_log` | `at`, `local_date`, `type` ENUM(`time_block`,`timer`,`task_done`,`habit_log`,`journal_save`,`transaction_add`,`resource_change`,`app_open`), `entity_type`, `entity_id` |
| `streak_presets` | `name` (dapat diganti nama), `gate` ENUM(`and`,`or`), `is_on` BOOL (paling banyak satu `true`) |
| `streak_conditions` | `preset_id`, `type` ENUM(`habits_done_count`,`habits_specific`,`transaction_min1`,`journal_saved`,`actual_minutes_tags`,`tasks_done_count`), `params` JSON (mis. `{n:3}`, `{habit_ids:[..]}`, `{n:120,tag_ids:[..]}`) |
| `streak_rule_history` | `effective_from` DATE, `preset_id` NULL (NULL = aturan default), `snapshot` JSON |
| `streak_days` | `date` PK, `qualified` BOOL, `qualified_at`, `rule_preset_id` NULL |
| `streak_state` | `current_count`, `best_count`, `status` ENUM(`active`,`broken_recoverable`,`reset`), `last_counted_date`, `missed_date` NULL, `recover_until` NULL (UTC, = 24.00 lokal hari sesudah `missed_date`) |

**Aturan penyelesaian:** habit `number`/`duration` dianggap selesai bila `value >= target_value` **menurut target saat ini**. Karena itu `completed` untuk tipe ini **dihitung, tidak disimpan**, sehingga mengubah target **menghitung ulang** hari-hari lampau.

### 5.5 Jurnal
| Tabel | Kolom penting |
|---|---|
| `journal_templates` | `sections` JSON `[{id,label,type,position,builtin}]` dengan `type` ENUM(`text`,`list`,`checklist`). Bawaan: Pencapaian/Wins (`list`), Pelajaran (`text`), Rencana besok (`text`). Section bawaan **boleh dihapus dan diurutkan ulang**. **Mood selalu ada dan tidak dapat dihapus** (bukan bagian dari `sections`) |
| `journal_entries` | `date` UNIQUE, `title`, `mood`, `sections` JSON `{section_id: value}` (`text` = string, `list` = array string, `checklist` = array `{text,done}`), `body_md`, `project_id`, `area_id` |
| `reviews` | `type` ENUM(`week`,`month`), `period_start`, `period_end`, `reflection_md` |

**Mood (10) dan skor numerik** (untuk korelasi; dapat diubah di Settings):

| Mood | Skor | Mood | Skor |
|---|---|---|---|
| Angry | 1 | Normal | 3 |
| Sad | 1 | Calm | 4 |
| Anxious | 2 | Motivated | 4 |
| Stressed | 2 | Happy | 5 |
| Low Energy | 2 | Excited | 5 |

### 5.6 Keuangan
| Tabel | Kolom penting |
|---|---|
| `expense_categories` | `name`, `color`, `sort_order` (kategori tidak terikat tipe flow) |
| `budgets` | `category_id`, `year_month` NULL (NULL = default bulanan), `amount_idr`. Tanpa budget total |
| `transactions` | `name`, `date`, `flow` ENUM(`income`,`outcome`,`reserved`), `amount_idr`, `description`, `project_id`, `area_id`, `time_block_id` NULL, `is_auto_reserved` BOOL, `auto_reserved_for_month` TEXT NULL (`YYYY-MM`) |
| `transaction_categories` | `transaction_id`, `category_id`, `is_primary` |

- Transaksi boleh multi-kategori, **kategori primer** dipakai untuk budget dan donut chart.
- **Reserved** = dana tersedia tetapi disimpan. Reserved **dihitung sebagai pemakaian budget kategorinya** (Reserved manual berkategori X mengurangi budget X) dan **tidak muncul di donut Outcome**.
- Tidak ada carry-over sisa budget dan tidak ada budget total.
- Bukti disimpan di `attachments` (`entity_type='transaction'`), lokal di `data/uploads/`.
- `auto_reserved_log`: `month` PK (`YYYY-MM`), `status` ENUM(`active`,`skipped`,`user_deleted`), `amount_edited_by_user` BOOL.

### 5.7 Seed default
- **Task status:** Inbox, In progress, Hold, Completed, Canceled. **Priority:** Low, Medium, High.
- **Resource status:** Inbox, Not reviewed (default), In reviewing, Reviewed. (Pinned = tombol pin terpisah.)
- **Resource type (14):** Movies & TV Series, Video, Documents, AI, Article, Programming, Design, Art, Photography, Music, Computer & Digital, Relationship, Study, Self Development.
- **Kategori transaksi (16):** Food & Drinks, Transport, Shopping, Bills & Utilities, Health, Education, Entertainment, Personal Care, Home, Travel, Gifts & Donations, Other, Salary, Freelance, Investment, Savings.
- **Habit awal (10):** Deep work 5h (durasi, 300 mnt, tag Deep Work), Light work 3h (durasi, 180 mnt, tag Light Work), Self Learn 1h (durasi, 60 mnt, tag Belajar), Daily Reflection 15m (durasi, 15 mnt, manual), Read 10p (angka, 10 halaman), 8k Steps (angka, 8000 langkah), Water 1.5L (angka, 1,5 liter), Tidy Up (centang), Tomorrow's Scheduling (centang), Journal (centang, otomatis bila entri jurnal hari itu terisi).
- **Kategori tag:** Produktif (`productive`), Perawatan & Rutin (`maintenance`), Istirahat (`rest`), Terbuang (`wasted`), Lainnya (`neutral`). **Tag awal:** Deep Work, Light Work, Belajar, Kuliah, Perjalanan, Makan, Mandi & Rapi, **Tidur**, Istirahat, Olahraga, Sosial, Hiburan, Scroll/Terbuang. Seluruhnya dapat dikonfigurasi.
- **Aturan waktu contoh:** tidak ada (kosong), pengguna membuat sendiri.
- **Preset streak:** tidak ada (kosong); aturan default FR-44 berlaku sampai pengguna membuat dan mengaktifkan preset.
- **Area contoh:** Karier, Kuliah, Kesehatan, Keuangan.

---

## 6. Kebutuhan Fungsional

### 6.1 Time Mapping dan Kalender (`/calendar`)

**Tampilan**
- **FR-01** Pemilih layer (segmented control): **Plan | Actual | Realization**. Pemilih rentang: **Hari | Minggu | Bulan**. Navigasi sebelumnya/berikutnya/hari ini dan pemilih tanggal.
- **FR-02 Realization (hanya-lihat):** Plan di bawah dengan lebar penuh. Actual di atas dengan **lebar sedikit lebih kecil** (default 75%, rata kanan, dapat diatur 50-90% di Settings) agar Plan terlihat di sisi kirinya. Tidak ada pembuatan, perubahan, pemindahan, atau penghapusan di Realization; drag di grid tidak membuat blok. Klik blok membuka detail baca-saja dengan tombol "Buka di Plan" atau "Buka di Actual". Edit hanya di tampilan Plan atau Actual.
- **FR-03** Grid 00.00-24.00 dengan baris tiap 10 menit (garis tebal tiap jam). Auto-scroll ke waktu sekarang. Garis "sekarang" di hari ini. Di layer Actual, area setelah "sekarang" diarsir dan tidak dapat diisi.
- **FR-04** Tidak ada overlap dalam satu layer (4.1), sehingga blok dalam satu layer tidak pernah berdampingan. Plan dan Actual hanya bertumpuk di Realization (FR-02).
- **FR-05** Setiap blok menampilkan: warna kategori tag, satu chip tag, judul/catatan singkat, durasi, ikon tautan task/project. Blok pendek tetap terbaca (teks terpotong dengan tooltip).
- **FR-06** Gap (waktu Actual tak tercatat) tampil halus (garis putus-putus) dan dapat di-toggle.
- **FR-07** Panel samping opsional: ringkasan hari (total terlacak, tak tercatat, donut mini per kategori, task jatuh tempo, status aturan waktu hari ini, semuanya hidup sampai sekarang).
- **FR-08** Tampilan Bulan: tiap hari menampilkan strip warna distribusi kategori (Actual pada mode Actual dan Realization, Plan pada mode Plan).

**Input** (pada layer aktif Plan atau Actual)
- **FR-09 Drag membuat blok** dengan snapping 10 menit, hanya pada waktu yang kosong (rentang drag terpotong di blok tetangga; di Actual terpotong di batas "sekarang"). Setelah drag muncul popover form cepat. AC: blok 1 jam butuh <= 3 interaksi.
- **FR-10 Form cepat:** pilih **1 tag** (pencarian + tag yang sering dipakai, wajib), judul/catatan opsional, tautkan Task/Project/Area, jam mulai/selesai editable. Enter simpan, Esc batal. Pelanggaran aturan (4.1) tampil sebagai pesan error di form.
- **FR-11 Ubah blok:** drag untuk memindah, seret tepi untuk durasi, snapping 10 menit. Klik membuka popover edit. Hasil yang beririsan (`BLOCK_OVERLAP`), melewati sekarang (`ACTUAL_IN_FUTURE`), atau memotong rentang timer (`TIMER_LOCKED_SPAN`) ditolak: blok kembali ke posisi semula dan toast menampilkan pesan. Hapus dengan Undo.
- **FR-12 Duplikat/salin:** `Ctrl+D` atau `Alt+drag`; "Salin ke hari lain" memilih satu/beberapa tanggal. Hanya mengisi bagian yang kosong; bagian Actual yang melewati sekarang dilewati; toast melaporkan jumlah bagian yang dilewati.
- **FR-13 Day template:** simpan hari sebagai template; terapkan ke tanggal tertentu atau beberapa hari kerja pada layer aktif. Pada hari yang sudah berisi tampil pratinjau dan dua pilihan: **Hanya isi bagian kosong** (default) atau **Timpa**. **Timpa** adalah pengecualian eksplisit dan memakai semantik Replace: blok yang tertutup penuh oleh template dihapus, blok yang tertutup sebagian dipangkas; ada Undo 10 detik dan blok tidak masuk Sampah.
- **FR-14 Timer (membuat blok Actual):**
  1. Tombol di header (semua halaman). Sebelum mulai, pengguna **memilih 1 tag terlebih dulu** (wajib), opsional task/project/area.
  2. Saat berjalan, blok "berjalan" tampil di kalender dan elapsed time di header. Timer bertahan saat halaman ditutup (`active_timer`). Hanya satu timer aktif.
  3. **Pengingat setiap 60 menit** selama berjalan (interval di Settings).
  4. **Stop:** `start` dibulatkan ke kelipatan 10 menit **terdekat**. `end` dibulatkan ke kelipatan 10 menit terdekat, tetapi **dibulatkan ke bawah bila hasil terdekat melewati sekarang**. Hasilnya blok Actual (`source = timer`). Bila setelah pembulatan `end <= start`, blok **tidak dibuat** dan tampil pesan "Durasi terlalu singkat, tidak ada blok dibuat."
  5. **Rentang terkunci:** selama timer berjalan, rentang `[start dibulatkan terdekat, sekarang]` terkunci. Setiap penulisan Actual yang beririsan dengannya (buat, pindah, ubah ukuran, template, duplikat/salin, Salin Plan ke Actual, Replace, Timpa) **ditolak seluruhnya** dengan `TIMER_LOCKED_SPAN`: "Rentang ini sedang dipakai timer." Aksi "Hanya isi bagian kosong" memperlakukan rentang itu sebagai terisi (dilewati tanpa error). Layer Plan tidak terpengaruh. Rentang tampil **merah berkedip** (hormati `prefers-reduced-motion`: merah statis dengan label).
  6. Bila timer tertaut task, berlaku FR-69.
- **FR-15 Blok melewati tengah malam** dipecah otomatis (4.1). AC: blok 22.00 → 04.10 lewat form menjadi dua blok dan tampil benar di tampilan Minggu.
- **FR-16 Undo/Redo** (`Ctrl+Z`, `Ctrl+Shift+Z`) untuk aksi kalender, minimal 20 langkah per sesi.
- **FR-17 Pilih banyak blok** (shift-klik / seret kotak) untuk menghapus atau mengubah tag massal. Pindah massal ditolak seluruhnya bila ada satu pelanggaran.
- **FR-18 Overlay opsional:** task jatuh tempo dan penanda entri jurnal.
- **FR-19** Menjadwalkan task ke kalender membuat blok **Plan** tertaut pada waktu yang kosong (pengguna memilih 1 tag; irisan ditolak dengan `BLOCK_OVERLAP`).
- **FR-90 Salin Plan ke Actual:** tersedia **per blok** (tombol di popover blok Plan) dan **per hari** (tombol di toolbar tampilan Actual).
  - Sumber: blok Plan pada hari itu. Plan setelah hari ini **tidak dapat disalin**. Plan hari ini dipotong sampai batas "sekarang" (dibulatkan ke bawah).
  - **Fill the Gap** (default): hanya mengisi bagian Actual yang kosong.
  - **Replace:** blok Actual yang tertutup penuh oleh hasil salinan dihapus, yang tertutup sebagian dipangkas; ada Undo 10 detik; blok tidak masuk Sampah.
  - Berlaku aturan timer (FR-14 butir 5) dan aturan 4.1. Blok hasil salinan: `source = copy`.

**Tag, kategori, dan aturan waktu (Settings)**
- **FR-20 CRUD tag:** nama, warna, ikon, kategori, deskripsi, daftar aktivitas yang diwakili, durasi default opsional. Dapat diarsipkan. Tag yang dipakai tidak bisa dihapus permanen, hanya diarsipkan. Tag **Tidur** ditetapkan sebagai tag tidur (dapat diganti).
- **FR-21 CRUD kategori tag:** nama, `kind`, warna, urutan. `kind` menentukan polaritas Good/Bad/Netral untuk Plan vs Actual (4.6).
- **FR-22** Aktivitas yang diwakili tag muncul sebagai petunjuk/autocomplete di kolom catatan.
- **FR-23 Aturan waktu (Settings → Aturan Waktu):** aturan per **tag atau kategori** dengan jenis **At Least** (minimum) atau **At Most** (maksimum), nilai menit, periode **harian atau mingguan**. Satu tag/kategori boleh punya beberapa aturan. Evaluasi memakai Actual. Warna: **At Most** hijau bila <= target dan merah bila > target. **At Least** merah bila di bawah target dan hijau bila mencapai target; **hari berjalan langsung merah selama belum tercapai**. Tidak ada warna kuning. Dapat diaktif/nonaktifkan.

### 6.2 Dashboard (`/`)
- **FR-24** Kartu/kolom yang rapi:
  1. Navigasi PARA: **Projects, Areas, Resources, Archives** dengan jumlah.
  2. **Habits hari ini** dengan progress bar.
  3. **Streak** (6.5).
  4. **Jurnal hari ini.**
  5. **Expenses bulan ini:** donut (hover detail), total, sisa budget.
  6. **Tasks:** terlambat, hari ini, mendatang.
  7. **Resources:** Inbox dan Pinned.
  8. **Time map hari ini:** strip 24 jam (Actual), total terlacak, tak tercatat, status aturan waktu, tombol "Mulai timer".
- **FR-25** Widget dapat ditampilkan/disembunyikan lewat Settings. Urutan tetap seperti daftar di atas.
- **FR-26** Dashboard memuat < 1 detik dengan data 1 tahun.

### 6.3 Insights (`/insights`)
Filter rentang: **Kemarin**, **7 hari (default; tujuh hari lengkap yang berakhir kemarin)**, 30 hari, Bulan ini (tanggal 1 sampai kemarin), Kustom (tanggal akhir maksimal kemarin), dengan opsi bandingkan periode sebelumnya. **Hari ini tidak pernah ikut** (4.2 butir 8). Semua chart punya tooltip hover dan teks alternatif. Seluruh statistik waktu memakai layer **Actual**.

- **FR-27 Distribusi waktu:** donut/bar per tag dan per kategori (toggle) dengan keterangan "1 blok = 1 tag; total tag sama dengan total terlacak".
- **FR-28 Tren harian:** stacked bar per hari per kategori; garis tren per tag.
- **FR-29 Pemanfaatan:** total terlacak, tak tercatat, produktif, terbuang, **skor pemanfaatan** (4.2 butir 6), dan "Top penyedot waktu" dengan hari/jam tersering.
- **FR-30 Heatmap** hari-dalam-minggu × jam.
- **FR-31 Aturan waktu:** kepatuhan At Least dan At Most per hari/minggu (hanya hari dan minggu yang sudah berakhir), selisih, jumlah hari terpenuhi. Warna sesuai FR-23.
- **FR-32 Korelasi** (Python): pasangan default: mood vs durasi tidur (malam sebelumnya), mood vs menit deep work, progres habit vs menit produktif, pengeluaran vs waktu Hiburan. Tampilkan Pearson dan Spearman, `n`, dan scatter. **Tampilkan hanya bila n ≥ 7 hari**, selain itu "data belum cukup". Sertakan catatan "korelasi bukan sebab-akibat". **Pengguna dapat menambah pasangan sendiri** (memilih dua metrik dari daftar: mood, durasi tidur, menit per tag/kategori, progres habit, pengeluaran, jumlah task selesai, dst.) yang tersimpan di Settings.
- **FR-33 Insight teks berbasis aturan** (bukan AI): muncul bila perubahan **> 20%** dibanding periode sebelumnya, mis. "Scroll/Terbuang naik 35% dibanding minggu lalu, terutama Selasa malam."
- **FR-34 Plan vs Actual:** kartu harian, mingguan, dan bulanan sesuai 4.6: persen dan selisih menit per tag/kategori, rata-rata keterlambatan mulai (informasi), persen blok Plan berhasil, skor kepatuhan harian. Kategori Netral tampil dengan label "Netral" tanpa status. Endpoint `GET /analytics/plan-vs-actual`.
- **FR-35 Statistik keuangan:** donut pengeluaran (Outcome) per kategori dengan hover (nama, jumlah, persen, sisa budget) dan tren pemasukan vs pengeluaran per bulan.
- **FR-36** Ekspor chart ke CSV dan PNG.

### 6.4 Habits (`/habits`)
- **FR-37** Halaman penuh: **Hari ini**, **Mingguan** (tabel hari × habit), **Heatmap**.
- **FR-38 CRUD habit** (tambah dan kurangi): nama, tipe (`check`/`number`/`duration`), target, satuan, hari berlaku, urutan, arsip. Dimulai dari 10 habit di 5.7.
- **FR-39 Penautan tag langsung di form habit:** di form tambah/ubah habit (dan di Settings) tersedia bagian untuk **memilih tag yang sudah ada atau membuat tag baru langsung** (dengan kategori), sehingga habit dan time mapping terisi serentak. Nilai habit durasi otomatis = menit per tag tertaut pada hari itu (penjumlahan durasi blok Actual bertag itu, 4.2).
- **FR-40** Nilai manual **mengalahkan** nilai otomatis (`source = manual`). Habit "Journal" otomatis selesai bila entri jurnal hari itu terisi.
- **FR-41 Penyelesaian dan penghitungan ulang:** lihat 5.4. Mengubah target menghitung ulang hari lampau.
- **FR-42 Progress bar harian:** `selesai / jumlah habit yang berlaku hari itu`. AC: 10 berlaku dan 6 selesai ⇒ **60%**. Habit yang tidak berlaku tidak dihitung.
- **FR-43 Heatmap** per habit dan untuk progres gabungan harian.

### 6.5 Streak (dashboard)
Satu **streak aplikasi**, dihitung **per hari kalender** (zona waktu pengguna), ditampilkan di Dashboard: jumlah runtutan, status, rekor terbaik, dan sisa waktu pemulihan bila ada.

- **FR-44 Aturan aktif default:** hari dihitung bila ada **aktivitas apa pun** pada hari itu (baris `activity_log` dengan `local_date` hari itu), termasuk sekadar **membuka aplikasi** (`app_open`). Delapan jenis aktivitas: `time_block`, `timer`, `task_done`, `habit_log`, `journal_save`, `transaction_add`, `resource_change`, `app_open`.
- **FR-45 Preset aturan (Settings → Streak):** enam **jenis kondisi** tetap: (1) minimal N habit selesai, (2) habit tertentu selesai, (3) minimal 1 transaksi, (4) jurnal tersimpan, (5) minimal N menit Actual pada tag yang dipilih (hanya tag itu), (6) minimal N task selesai. Pengguna dapat **menambah dan mengubah instans** kondisi (mis. "Habit selesai >= 3", "Deep Work >= 120 menit") tetapi **tidak dapat membuat jenis kondisi baru**. Setiap preset punya **nama yang dapat diganti** dan gerbang **AND** atau **OR** atas kondisinya. **Paling banyak satu preset aktif**: mengaktifkan satu mematikan yang lain. Tanpa preset aktif, berlaku aturan default (FR-44).
- **FR-46 Perubahan aturan** berlaku **sejak saat itu**: hari lampau tidak dievaluasi ulang (hasilnya dibekukan di `streak_days` saat hari berakhir). Aturan baru berlaku untuk hari ini dan seterusnya (`streak_rule_history`).
- **FR-47 Mesin status** (`advance(now)`, dievaluasi saat ada aktivitas, saat aplikasi dibuka, dan saat hari berganti; jam harus dapat disuntik untuk test):
  1. Hari D **memenuhi** aturan yang berlaku pada D: bila `status = active` dan hari sebelumnya sudah dihitung (atau streak belum pernah mulai), `current_count + 1` (atau 1).
  2. Hari D berakhir (24.00 lokal) **tanpa** memenuhi aturan dan `status = active`: streak **terputus sementara** (`broken_recoverable`), `missed_date = D`, `recover_until` = **24.00 hari D+1**. Hitungan tidak berubah.
  3. **Hari pemulihan** = D+1. Bila aturan aktif yang berlaku **terpenuhi** pada hari itu, streak **berlanjut**: `current_count + 1` (contoh 10 menjadi 11), `status = active`. Hari D tidak ikut dihitung.
  4. Bila D+1 berakhir tanpa memenuhi aturan: `current_count = 0`, `status = reset`. **Rekor terbaik (`best_count`) tetap tersimpan dan ditampilkan.**
  5. Setelah `reset`, hari pertama yang memenuhi aturan memulai streak dari 1.
  6. `best_count = max(best_count, current_count)` setiap kali hitungan berubah.
  7. Dashboard saat `broken_recoverable`: "Pulihkan sebelum 24.00" dengan hitung mundur.
- Kasus uji ada di `ACCEPTANCE_TESTS.md` (bagian Streak).

### 6.6 Daily Journal (`/journal`)
- **FR-48** Halaman penuh: kalender + daftar entri, dan editor. **Satu entri per tanggal.**
- **FR-49 Bagian terstruktur:** Mood (satu pilihan per hari dari 10 mood), lalu section dari template (default Pencapaian/Wins, Pelajaran, Rencana besok), dan **editor rich text/Markdown** bebas. Autosave (debounce) dengan indikator "Tersimpan".
- **FR-50 Template jurnal (Settings → Jurnal):** pengguna dapat **menambah section** bertipe **teks**, **daftar**, atau **checklist**. Section bawaan **boleh dihapus dan diurutkan ulang**. **Mood selalu ada dan tidak dapat dihapus**.
- **FR-51 Ringkasan otomatis (panel samping, baca saja):** time map hari itu (Actual), task selesai/dibuat, progres habit, total pengeluaran, project/area yang disentuh.
- **FR-52 Review mingguan/bulanan:** halaman periode berisi statistik waktu, habit, pengeluaran, mood rata-rata, wins terkumpul, dan kolom refleksi (Markdown). Draf dibuat otomatis tiap akhir periode (minggu mulai Senin).
- **FR-53** Gambar/lampiran di editor diperbolehkan, disimpan lokal.
- **FR-54** Pencarian teks penuh pada jurnal.

### 6.7 Expenses (`/expenses`)
- **FR-55** Tabel transaksi (Name, Date, Flow, Category, Amount, Proof, Description) dengan filter, urut, tambah cepat, dan tampilan **Overview / Income / Outcome / Reserved / Kalender**.
- **FR-56** Transaksi: nama, tanggal, **flow (Income / Outcome / Reserved)**, satu atau lebih kategori (satu primer), jumlah IDR, deskripsi, bukti (gambar/PDF, maks 10 MB, boleh lebih dari satu), tautan Project/Area, tautan opsional ke blok waktu.
- **FR-57 Budget:** hanya **per kategori** (tanpa budget total). Ada **default bulanan** dan **override per bulan**. Mengubah budget di halaman Expenses menimpa **bulan itu saja**. Mengubah default di Settings berlaku **langsung untuk bulan berjalan dan bulan-bulan berikutnya** (bukan bulan lampau); override bulan berjalan tetap. Settings memiliki **tabel budget per bulan**. Terpakai = Outcome + Reserved pada kategori itu. Indikator: >= 80% kuning, >= 100% merah. Awal bulan anggaran = tanggal 1.
- **FR-58** **Tidak ada carry-over** sisa budget. Reserved berkategori X **mengurangi budget X**.
- **FR-59** Donut pengeluaran hanya untuk **Outcome**. Income dan Reserved tampil terpisah.
- **FR-60** Upload bukti disimpan lokal di `data/uploads/` dengan pratinjau.
- **FR-61** Tidak ada dompet/rekening, transaksi berulang, atau transfer (di luar lingkup).
- **FR-91 Kunci bulan lampau:** bulan sebelum bulan berjalan (zona waktu pengguna) **terkunci**. Ditolak dengan `MONTH_LOCKED` ("Bulan {nama bulan} sudah terkunci."): (a) menambah transaksi bertanggal bulan lampau, (b) menghapusnya, (c) memulihkannya dari Sampah, (d) mengubah tanggal transaksi **ke** atau **dari** bulan lampau, (e) mengubah budget bulan lampau di tabel budget Settings. Mengubah kolom lain pada transaksi bulan lampau (nama, deskripsi, kategori, jumlah) tetap boleh dan memicu hitung ulang Reserved otomatis.
- **FR-92 Reserved otomatis:** pada tanggal 1 tiap bulan (atau saat aplikasi pertama kali dibuka sesudahnya, bertanggal 1) dibuat satu transaksi Reserved untuk **bulan sebelumnya** dengan jumlah = **Income - Outcome - Reserved manual** bulan itu. Transaksi Reserved otomatis bulan itu sendiri **tidak ikut** dalam rumus. Kategori **Savings** (tanpa budget). **Dilewati bila hasil nol atau negatif.** Untuk beberapa bulan yang terlewat dibuat satu per bulan secara berurutan. Pengguna boleh mengubah atau menghapusnya; yang **dihapus pengguna tidak pernah dibuat ulang** untuk bulan itu. Selama belum diubah pengguna, jumlahnya **dihitung ulang** bila transaksi bulan sumber berubah (hasil <= 0 menghapusnya sementara; positif lagi membuatnya kembali, kecuali sudah dihapus pengguna). Pencatatan status per bulan di tabel `auto_reserved_log`.

### 6.8 Tasks (`/tasks`)
- **FR-62 Semua fitur Notion dipertahankan:** Name, Due Date, Status, Priority, Complete, Text (catatan); tampilan **Task** (belum selesai), **Board by Priority**, **Board by Status**.
- **FR-63 Tampilan:** List, Kanban (grup by Status atau Priority, drag antar kolom), Kalender (due date). Filter: status, prioritas, project, area, tenggat, pencarian.
- **FR-64 Subtask bertingkat tak terbatas** dan checklist. Progres induk dihitung rekursif dari turunan.
  - **Menyelesaikan induk** menyelesaikan **semua turunan di semua tingkat**. Node berstatus **Canceled tetap Canceled** dan penurunan berhenti di node itu (cabang di bawahnya tidak disentuh).
  - **Membuka kembali induk** membuka kembali semua turunan di semua tingkat kecuali yang Canceled.
  - Menyelesaikan semua anak **tidak** menyelesaikan induk otomatis.
  - Menghapus node menghapus seluruh turunannya (4.4).
- **FR-65 Default task baru:** Status Inbox, Prioritas Medium.
- **FR-66 Due date:** tanggal saja atau tanggal + jam.
- **FR-67 Task berulang (dibuat di muka):** frekuensi **Everyday** atau **Every Week** (boleh memilih **beberapa hari** dalam minggu; bawaan = hari pada due date) dan **Repeat until [tanggal]** (opsional). Seluruh kemunculan dibuat di muka sampai tanggal itu sebagai task terpisah dengan `series_id`. Bila Repeat until kosong, dibuat **3 bulan** ke depan dan **diperpanjang otomatis** bila sisa kurang dari 1 bulan (job saat startup dan harian). Setiap kemunculan menyalin subtask dan checklist dari template seri.
- **FR-93 Edit seri:** dialog cakupan **Task ini / Task ini dan seterusnya / Semua task**. Perubahan berlaku untuk semua kolom **kecuali status dan Complete** (status tidak pernah dirambatkan). Mengubah due date **menggeser** tiap target dengan selisih hari yang sama. Frekuensi, hari, dan Repeat until dapat diubah lewat ketiga cakupan: pada **Task ini dan seterusnya** serta **Semua task**, kemunculan yang belum selesai dalam cakupan dibuat ulang sesuai pola baru (kemunculan selesai tetap); pada **Task ini**, hanya baris task itu yang berubah dan tidak ada kemunculan lain yang dibuat, dihapus, atau digeser. **Semua task** juga mengubah kemunculan lampau yang sudah selesai (kolom non-status).
- **FR-94 Hapus seri:** cakupan yang sama. **Task ini dan seterusnya** mengakhiri seri (`ended_at`), sehingga perpanjangan otomatis tidak membuatnya lagi. Setiap task yang dihapus masuk Sampah sebagai barisnya sendiri (4.4).
- **FR-68 Estimasi durasi** (kelipatan 10 menit) dan **jadwalkan ke kalender:** seret task dari panel samping ke kalender membuat blok **Plan** tertaut (pengguna memilih tag). Waktu aktual per task = jumlah blok Actual tertaut, dibandingkan dengan estimasi.
- **FR-69 Status otomatis "In progress":** task berstatus **Inbox** atau **Hold** menjadi **In progress** saat **Timer dimulai** dengan task itu, atau saat blok **Actual** tertaut task itu **dibuat manual** (termasuk blok yang tanggalnya mundur). Blok Plan tidak memicu. Status lain tidak diubah.
- **FR-70** `completed` ⇔ checkbox Complete ⇔ `completed_at` (disinkronkan). Membuka kembali task (Complete dilepas) mengembalikan status ke **Inbox**.

### 6.9 Resources (`/resources`)
- **FR-71 Tampilan Notion dipertahankan:** galeri **Pinned** (berdasarkan tombol pin), **Overview** (board by status), **Reviewed**, **To Review**, **Inbox**, plus tabel.
- **FR-72 URL:** tempel link, judul dan deskripsi diambil otomatis (server-side, timeout 5 detik) bila ada internet. Jika gagal, simpan URL dan izinkan isi manual. Gagal fetch tidak boleh memblokir penyimpanan.
- **FR-73** Resource **tanpa URL** (hanya catatan) diperbolehkan.
- **FR-74 URL duplikat:** tampil peringatan (boleh tetap menyimpan).
- **FR-75 Catatan per resource:** halaman catatan Markdown sendiri.
- **FR-76 Alur status:** Inbox → Not reviewed → In reviewing → Reviewed. **Pin** adalah tombol terpisah, independen dari status.
- **FR-77 Tag bebas + pencarian** teks penuh (FTS5) dengan penyorotan.
- **FR-78 Field Date:** berarti **tanggal ditambahkan** (`added_date`), terisi otomatis saat resource dibuat dan dapat diubah pengguna.

### 6.10 PARA (`/para`)
- **FR-79** Tab **Projects, Areas, Resources, Archives**; halaman detail project/area (4.3).
- **FR-80** Penautan Project/Area dari form task, blok waktu, resource, jurnal, dan transaksi lewat pencarian cepat.
- **FR-81 Archives:** daftar semua item berarsip dengan filter dan Pulihkan.

### 6.11 Settings (`/settings`, menempel di bawah sidebar)
- **FR-82** Tab: **Umum** (nama aplikasi, zona waktu, awal minggu, bahasa), **Tampilan** (tema, aksen, lebar blok Actual pada Realization), **Tag & Kategori**, **Aturan Waktu**, **Habit**, **Streak**, **Jurnal** (template), **Kategori transaksi & Budget**, **Tipe Resource**, **Dashboard** (widget), **Korelasi** (pasangan kustom), **Pintasan keyboard** (dapat diubah), **Backup & Export**, **Sampah**, **Tentang**.

### 6.12 Lintas halaman
- **FR-83 Sidebar collapsible.** Urutan: Dashboard, Kalender, Insights, Habits, Jurnal, Expenses, Tasks, Resources, PARA di atas; **Settings menempel di bawah**. Status collapse diingat; saat ciut menampilkan ikon.
- **FR-84 Command palette** (`Ctrl+K`): pindah halaman, buat task/transaksi/entri jurnal/blok, mulai/stop timer, cari semua entitas, ganti tema, buka Sampah.
- **FR-85 Shortcut default:** `C` buat cepat, `T` hari ini, `1`/`7`/`M` ganti rentang, `Ctrl+Z` urungkan, `?` bantuan, `G` lalu huruf untuk pindah halaman. **Semua shortcut dapat dikustomisasi** di Settings (dengan deteksi bentrok).
- **FR-86 Pencarian global** lintas task, resource, jurnal, transaksi, project, area.
- **FR-87 Backup:** salinan otomatis harian memakai `VACUUM INTO`/API backup SQLite, retensi **14 salinan**. **Lokasi folder backup** diambil dari prompt awal; bila belum ada, ditanyakan sekali kepada pemilik (default sementara `data/backups/`). Tombol "Backup sekarang" dan "Pulihkan" (konfirmasi dan backup otomatis sebelum pemulihan).
- **FR-88 Export:** CSV per entitas, JSON penuh, Markdown (jurnal, catatan resource, halaman PARA), ZIP database + `uploads/`. **Impor JSON** hasil export.
- **FR-89** Toast untuk: pengingat timer, backup gagal.

---

## 7. Desain dan UX

- **Gaya:** minimalis seperti Notion. Latar putih/abu muda (terang) dan abu gelap (gelap), garis tipis, hampir tanpa bayangan, sudut membulat 6-8px, ruang kosong lega.
- **Tipografi:** teks isi **Inter**. **Judul dan subjudul memakai Raela Grotesque** Definisikan token font (`--font-body`, `--font-heading`). File font disediakan pemilik di `apps/web/public/fonts/` (self-host, tanpa CDN); path-nya diminta ke pemilik hanya bila belum ada di prompt awal. **Sampai file tersedia, `--font-heading` memakai Inter** sehingga aplikasi tetap berjalan. Token lengkap di `DESIGN_TOKENS.md`.
- **Warna:** netral; warna hanya untuk makna (kategori tag, status, budget, aturan waktu). Aksen **biru-abu netral**, dapat diubah. Palet pastel konsisten untuk tag/kategori.
- **Tema:** ikut sistem (default), terang, gelap. Kontras AA di semua chart dan kalender.
- **Layout:** sidebar kiri collapsible + konten lebar penuh. Teks panjang memiliki lebar baca maksimum.
- **Kalender:** terasa seperti Google Calendar (drag, resize, popover), dengan estetika Notion.
- **Interaksi:** keyboard-first, transisi ≤ 150 ms, skeleton loading, empty state ramah, konfirmasi hanya untuk aksi destruktif, "Urungkan" bila mungkin.
- **Bahasa UI:** Indonesia (default), semua string di file i18n.
- **Aksesibilitas:** fokus terlihat, navigasi keyboard, `aria-label` dan ringkasan teks untuk chart, target klik ≥ 32px.
- **Responsif:** MVP dioptimalkan desktop (≥ 1024px), tetapi layout ditulis responsif sejak awal agar Fase 3 tidak menulis ulang.
- **Wireframe:** lihat `WIREFRAMES.md`; layout dan komponen mengikat: `UI_SPEC.md`.

---

## 8. Fitur yang Ditunda

Local AI, akses mobile, fitur berbasis internet, dan pembacaan struk (OCR/vision) **ditunda** dan dirinci di `FUTURE_CHANGES.md`. **Jangan dikerjakan, dan jangan menambah tabel, kolom, endpoint, tab Settings, atau elemen UI untuknya.**

---

## 9. Kontrak API (garis besar)

REST via Next.js Route Handlers, JSON, validasi Zod, error seragam `{ error: { code, message, details? } }`.

**Next.js (`/api/...`)**: `time-blocks` (GET `?layer&from&to`, POST, PATCH, DELETE, `POST /bulk`, `POST /copy-plan` dengan `{date, block_id?, mode: "fill"|"replace"}`), `timer` (`start`, `stop`),  `day-templates` (+ `/apply`), `tags`, `tag-categories`, `time-rules`, `tasks` (+ `/schedule`, `/series` dengan `scope: "this"|"following"|"all"`), `habits`, `habit-logs`, `streak` (+ `/presets`, `/advance`),  `journal`, `journal-template`, `reviews`, `transactions` (+ `/upload`), `expense-categories`, `budgets` (+ `/month-table`),  `resources` (+ `/fetch-meta`), `areas`, `projects`, `archives`, `trash` (+ `/restore`), `search`, `settings`, `backup`, `export`, `import`.

**Python (`services/analytics`, lewat `/api/analytics/*`)**, menerima `from`, `to`, `tz`, opsional `compare=previous`:

| Endpoint | Keluaran |
|---|---|
| `GET /analytics/time-distribution?group_by=tag\|category` | menit per tag/kategori (4.2), persen, perbandingan |
| `GET /analytics/daily-breakdown` | per hari: menit per kategori, terlacak, tak tercatat, terbuang |
| `GET /analytics/utilization` | terlacak/tak tercatat/produktif/terbuang, skor, top penyedot waktu |
| `GET /analytics/heatmap` | matriks hari × jam |
| `GET /analytics/time-rules` | kepatuhan At Least/At Most |
| `GET /analytics/correlations` | pasangan metrik: `r_pearson`, `r_spearman`, `n`, `sufficient` (n ≥ 7) |
| `POST /analytics/correlations/custom` | hitung pasangan metrik kustom |
| `GET /analytics/insights` | teks insight berbasis aturan |
| `GET /analytics/plan-vs-actual` | metrik (a) sampai (e) harian, mingguan, bulanan (4.6) |
| `GET /analytics/expenses` | pengeluaran per kategori vs budget (termasuk Reserved), tren |
| `GET /health` | status layanan |

Seluruh endpoint statistik waktu memakai layer **Actual** (kecuali `plan-vs-actual`, yang membandingkan Plan dan Actual) dan hanya memuat hari yang sudah berakhir (4.2 butir 8). Python menangani zona waktu (`tzdata`).

### 9.1 Kode error domain
Format `{ error: { code, message, details? } }`. Kode dan pesan UI (id) wajib seperti berikut:

| Kode | Kapan | Pesan |
|---|---|---|
| `BLOCK_OVERLAP` | blok beririsan dalam satu layer | Blok tidak boleh overlap. Hanya bagian yang kosong yang dapat diisi. |
| `ACTUAL_IN_FUTURE` | Actual melewati batas sekarang | Blok Actual tidak boleh melewati waktu sekarang (batas: HH.MM). |
| `TIMER_LOCKED_SPAN` | penulisan Actual beririsan dengan rentang timer | Rentang ini sedang dipakai timer. |
| `INVALID_TAG_COUNT` | blok tanpa tag atau lebih dari satu tag | Blok harus memiliki tepat satu tag. |
| `INVALID_GRANULARITY` | menit bukan kelipatan 10 atau end <= start | Waktu harus kelipatan 10 menit dan selesai setelah mulai. |
| `MONTH_LOCKED` | aksi terlarang pada bulan lampau (FR-91) | Bulan {nama bulan} sudah terkunci. |
| `TRASH_PARENT_DELETED` | memulihkan turunan saat induk di Sampah | Pulihkan task induk terlebih dahulu. |
| `TIMER_ALREADY_RUNNING` | memulai timer saat timer lain berjalan (HTTP 409) | Timer lain sedang berjalan. |
| `PLAN_IN_FUTURE` | Salin Plan ke Actual untuk Plan setelah hari ini | Plan setelah hari ini tidak dapat disalin ke Actual. |


---

## 10. Kebutuhan Non-Fungsional

- **Performa:** kalender minggu mulus (≥ 55 fps saat drag) dengan hingga 10.000 blok (dua layer). Kueri rentang berindeks. Insights 30 hari < 1,5 detik.
- **Integritas:** penulisan multi-langkah dalam transaksi (pecah tengah malam, template, bulk, jadwalkan task). Migrasi maju-saja tersimpan di repo.
- **Keamanan lokal:** bind `127.0.0.1`; validasi tipe/ukuran upload; nama file di-*sanitize* (aturan Windows di 3.5); cegah path traversal.
- **Privasi:** tanpa telemetri; seluruh data di `data/`.
- **Keandalan:** backup otomatis; aplikasi berfungsi saat Python atau internet tidak tersedia.
- **Kualitas kode:** TypeScript strict, ESLint + Prettier, modul domain waktu terpisah dari UI.
- **Pengujian minimum:**
  - Vitest: snapping, validasi 10 menit, penolakan overlap per layer, batas Actual <= sekarang, kunci rentang timer, pembulatan Stop timer, pemisahan layer Plan/Actual, Salin Plan ke Actual (Fill the Gap dan Replace), pecah tengah malam, aturan waktu At Least/At Most, progres habit (10 berlaku, 6 selesai ⇒ 60%), penghitungan ulang saat target diubah, budget, pembuatan task berulang di muka, subtask bertingkat dan kaskade selesai/buka/hapus, cakupan edit seri, Reserved otomatis, kunci bulan lampau, streak (mesin status), sampah 30 hari.
  - pytest: agregasi, korelasi (ambang n < 7), zona waktu, hari berjalan, skor pemanfaatan, Plan vs Actual. **Paritas:** hasil TypeScript dan Python harus sama dengan `sample-data/expected-stats.json`.
  - **Penerimaan:** setiap kasus di `ACCEPTANCE_TESTS.md` menjadi satu test otomatis dengan jam yang dapat disuntik (fake clock).
  - Playwright: drag membuat blok, edit/resize, tengah malam, tiga tampilan Plan/Actual/Realization, timer (pilih tag dulu), template, task → jadwalkan → blok Plan tertaut, upload bukti, backup/pulihkan, sampah/pulihkan.
- **Dokumentasi:** `README.md` (PowerShell), `docs/DECISIONS.md`, `docs/OPEN_QUESTIONS.md`, `docs/API.md`.
- **Portabilitas:** target utama Windows. Hindari ketergantungan OS-spesifik agar tetap dapat berjalan di macOS/Linux.

---

## 11. Di Luar Lingkup (MVP)

- Multi-pengguna, login, kolaborasi.
- Sinkronisasi Google Calendar atau Notion, serta migrasi data Notion.
- Dompet/rekening, transaksi berulang, transfer.
- Local AI dan pembacaan struk (ditunda, lihat `FUTURE_CHANGES.md`).
- Aplikasi mobile native dan notifikasi push OS.

---

## 12. Fase Pengembangan

### Fase 1 (MVP, desktop Windows)
1. **Fondasi:** repo, Next.js + Tailwind + shadcn/ui, tema, font (token + fallback), SQLite + Drizzle + migrasi + seed, sidebar, i18n, command palette dasar, skrip lintas platform.
2. **Time mapping inti:** modul domain waktu + unit test, tag/kategori, kalender Hari/Minggu/Bulan dengan layer Plan/Actual/Realization, drag/resize/popover, penolakan overlap per layer, batas Actual <= sekarang, pecah tengah malam, Salin Plan ke Actual, undo/redo, duplikat, day template, timer, aturan waktu.
3. **PARA + Tasks + Resources:** areas/projects, tasks (list/kanban/kalender, subtask bertingkat, checklist, berulang di muka, estimasi, jadwalkan ke kalender), resources (status, pin, tipe, tag, FTS, fetch URL, catatan, URL duplikat), penautan, Archives, Sampah.
4. **Habits + Streak + Journal + Expenses:** habit dinamis + tag tertaut + progres + heatmap; `activity_log`; jurnal + template section + ringkasan + review; expenses + budget + Reserved + bukti.
5. **Statistik dan Dashboard:** layanan FastAPI (agregasi 4.2 dan Plan vs Actual 4.6, paritas dengan `aggregate.ts`), dashboard, streak (mesin status 6.5), semua chart Insights, korelasi (termasuk kustom), insight teks.
6. **Penutup:** backup/export/impor, shortcut lengkap + kustomisasi, pencarian global, E2E, README, notebook awal (satu contoh koneksi dan satu analisis dasar).

**Definition of Done Fase 1:** seluruh FR terpenuhi, seluruh kasus `ACCEPTANCE_TESTS.md` dan paritas `expected-stats.json` hijau, semua test lain hijau, berjalan dengan `npm run dev` pada Windows bersih mengikuti README, Dashboard tetap berfungsi saat Python mati.

### Setelah Fase 1
Semua hal yang ditunda (Local AI, mobile/PWA, fitur internet, pembacaan struk, notebook lengkap) ada di `FUTURE_CHANGES.md` dan **bukan bagian dari pekerjaan ini**.

---

## 13. Log Keputusan (semua sudah dijawab)

**Tidak ada keputusan terbuka.** Tabel ini hanya catatan asal keputusan; isi final ada di bagian yang dirujuk.

| ID lama | Keputusan | Rujukan |
|---|---|---|
| Q-1 | Statistik: penjumlahan per tag/kategori/total/terbuang, skor pemanfaatan; Insights menunggu hari berakhir | 4.2 |
| Q-2 | In progress otomatis dari Inbox/Hold; pemicu timer atau blok Actual dibuat manual | FR-69 |
| Q-3 | Actual tidak melewati sekarang; Realization hanya-lihat; Salin Plan ke Actual; Plan vs Actual | 4.1, FR-02, FR-90, 4.6 |
| Q-4 | Streak per hari kalender, preset, pemulihan sampai 24.00 hari berikutnya | 6.5 |
| Q-5 | Budget per kategori, tanpa carry-over, Reserved mengurangi budget kategori, Reserved otomatis | FR-57 sampai FR-58, FR-92 |
| Q-6 | Every Week multi-hari, Repeat until opsional, cakupan edit, kaskade induk | FR-64, FR-67, FR-93, FR-94 |
| Q-7 | Resource Date = tanggal ditambahkan | FR-78 |
| Q-8 | Font Raela Grotesque dari pemilik, fallback Inter | Bagian 7 |
| Q-9 | Section jurnal teks/daftar/checklist, bawaan boleh dihapus/urut, Mood tetap | FR-50 |
| (lanjutan) | Satu tag per blok, tanpa overlap per layer, polaritas dari `kind` kategori, kategori lain Netral | 4.1, 4.6 |

---

## 14. Data Contoh dan Berkas Pendukung

Folder `sample-data/` berisi data fiktif 30 hari (aturan versi 3: satu tag per blok, tanpa overlap per layer, Actual tidak melewati `meta.reference_now`; blok Plan dan Actual dengan pemecahan tengah malam, habit, jurnal, expenses termasuk Reserved otomatis, task bersarang dan berulang) beserta `expected-stats.json` (angka acuan) dan `README.md`. Tambahkan skrip impor (`npm run seed:sample`) pada Fase 1 langkah 6.

Berkas lain di root: `ACCEPTANCE_TESTS.md` (kasus uji input/output), `DESIGN_TOKENS.md` (token visual), `docs/mockups/calendar.html` (mockup kalender mandiri, dapat dibuka tanpa server), `FUTURE_CHANGES.md` (ditunda), `OPEN_QUESTIONS.md` (kosong, hanya penanda bahwa tidak ada pertanyaan terbuka).
