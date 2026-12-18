# AGENTS.md

**Klasifikasi: INTERNAL**

Brief singkat untuk coding agent. Dibaca otomatis di awal sesi. Detail produk ada di `requirements.md` (v3, FINAL, sumber kebenaran). Bila dokumen berbeda, yang menang: `requirements.md` > `ACCEPTANCE_TESTS.md` > `sample-data/expected-stats.json` > `UI_SPEC.md` > `WIREFRAMES.md` > `DESIGN_TOKENS.md` > `PROMPTS.md` (untuk urusan tampilan/layout, `UI_SPEC.md` menang atas `WIREFRAMES.md` dan `DESIGN_TOKENS.md`). Dokumen pendukung: `FUTURE_CHANGES.md` (ditunda, jangan dikerjakan), `sample-data/` (data uji dan angka acuan), `docs/mockups/calendar.html` (mockup kalender mandiri). **Aturan UI:** semua tampilan wajib mengikuti `UI_SPEC.md` (app shell, toolbar, komponen dasar, format angka, gerbang visual); jangan menulis gaya ad-hoc per halaman, dan sebelum melapor UI selesai, ambil tangkapan layar (`npm run ui:shots`), lihat, dan cocokkan dengan daftar centang bagian 12.

> Salin file ini sebagai `CLAUDE.md` bila agent Anda mencari nama itu.

## Proyek

Second Brain lokal, single-user, pengganti Notion: Time Mapping (blok 10 menit, tiga tampilan Plan/Actual/Realization), PARA, Habits + Streak, Daily Journal, Expenses, Tasks, Resources, Dashboard, Insights. Berjalan di komputer **Windows** pemilik, dibuka lewat browser di `localhost`.

## Keputusan tetap

- Stack: **Next.js + SQLite (Drizzle)** untuk aplikasi, **Python (FastAPI)** untuk analytics, ditambah notebook. UI: Tailwind + shadcn/ui. Kalender: FullCalendar atau custom. Chart: Recharts. Editor: TipTap. i18n: next-intl. Data fetching: TanStack Query. ID: ULID. Port 3000 (web) dan 8001 (analytics).
- Semua data lokal. Tanpa telemetri dan tanpa layanan cloud wajib. Mulai dari nol: tanpa migrasi Notion, tanpa konektor Notion.
- Blok waktu: kelipatan **10 menit**, **tepat 1 tag**, layer **plan** atau **actual**, **tanpa overlap dalam satu layer** (Plan dan Actual boleh sewaktu), dipecah otomatis di tengah malam. Dapat ditautkan ke task/project/area.
- **Actual tidak boleh melewati sekarang** (batas dibulatkan ke bawah ke 10 menit). Plan boleh untuk hari mana pun.
- **Realization hanya-lihat.** Edit hanya di Plan atau Actual.
- Timer: tag dipilih dulu, Stop membulatkan ke 10 menit terdekat (end ke bawah bila melewati sekarang), pengingat tiap 60 menit, rentang timer berjalan **terkunci** untuk penulisan Actual.
- **Statistik hanya memakai layer Actual** dan Insights hanya memuat hari yang sudah berakhir (terbaru = kemarin). Aturan di `requirements.md` 4.2 dan 4.6.
- Polaritas Good/Bad/Netral berasal dari `kind` kategori tag (`productive` Good, `wasted` Bad, lainnya Netral). Tidak ada kolom polaritas terpisah.
- Streak: satu streak aplikasi per hari kalender, preset aturan, pemulihan sampai 24.00 hari berikutnya (`requirements.md` 6.5).
- Expenses: Income, Outcome, **Reserved**; budget per kategori, tanpa carry-over, Reserved otomatis, bulan lampau terkunci.
- PARA menghubungkan semua data. Hapus lewat Sampah 30 hari (task, resource, jurnal, transaksi).
- Habit number/duration: selesai dihitung dari target **saat ini** (tidak disimpan).
- Local AI, mobile, internet, dan OCR struk **ditunda** (`FUTURE_CHANGES.md`): jangan menambah tabel, kolom, endpoint, Settings, atau UI untuknya.
- UI berbahasa Indonesia, minimalis seperti Notion, tema ikut sistem, sidebar collapsible, Settings menempel di bawah. Font isi Inter, judul Raela Grotesque (fallback Inter sampai file font tersedia).

## Aturan kerja

1. **Tidak ada keputusan produk yang terbuka.** Bila sebuah perilaku tampak tidak tertulis, pilih yang paling sederhana dan konsisten dengan `requirements.md` Bagian 4, catat di `docs/DECISIONS.md`, lalu lanjutkan. Jangan berhenti untuk bertanya.
2. **Satu-satunya pertanyaan yang boleh Anda ajukan ke pemilik**, hanya bila jawabannya belum ada di prompt awal sesi: (a) lokasi folder backup, (b) path file font Raela Grotesque.
3. Keputusan **teknis internal** diputuskan sendiri dan dicatat di `docs/DECISIONS.md`.
4. Kerjakan **per fase** (`requirements.md` Bagian 12) dan ikuti urutan di `PROMPTS.md`. Selesaikan kode, test, dan README sebelum lanjut.
5. Setiap kasus di `ACCEPTANCE_TESTS.md` menjadi satu test otomatis. Angka di `sample-data/expected-stats.json` menjadi test paritas TypeScript dan Python.
6. Perubahan yang menyentuh data pengguna (skema, migrasi, hapus) harus **maju-saja, ber-transaksi, dapat dipulihkan lewat backup**. Jangan pernah menghapus atau menimpa folder `data/`. Folder `data/` tidak pernah di-commit.
7. Nilai rahasia (kunci API, token, kata sandi) tidak boleh ditulis ke kode, log, atau dokumen. Aplikasi ini tidak membutuhkannya; bila ada yang muncul di input, laporkan dan jangan disalin.

## Windows

- Tanpa skrip bash. Skrip pembantu memakai Node.js atau Python, perintah README harus jalan di PowerShell.
- Python venv di `services/analytics/.venv`; peluncur Node memakai `.venv\Scripts\python.exe`. Pasang paket `tzdata`.
- Gunakan `path.join`/`pathlib`, tangani spasi di path, sanitize nama file dari karakter dan nama reservasi Windows.
- Backup memakai `VACUUM INTO` atau API backup SQLite, bukan menyalin file `.db` mentah (WAL).
- Bind server ke `127.0.0.1`.

## Konvensi kode

- TypeScript `strict`. Hindari `any`. Validasi semua input route handler dengan Zod.
- Logika waktu (snapping, overlap, batas "sekarang", kunci timer, pecah tengah malam, agregasi, Plan vs Actual, aturan waktu, streak) di modul domain terpisah dari UI, memakai jam yang dapat disuntik, dan **wajib unit test**.
- Python hanya **membaca** SQLite (read-only). Semua penulisan lewat Next.js.
- Tidak ada teks UI hardcode; semua lewat i18n. Kode error domain memakai pesan di `requirements.md` 9.1.
- Penulisan multi-langkah dalam satu transaksi.
- Komentar hanya untuk logika yang tidak jelas dari kodenya.

## Perintah

Diisi agent saat scaffolding (install, dev, test, migrasi, seed sample, backup). Perbarui setiap kali berubah. Target: satu perintah (`npm run dev`) menjalankan aplikasi dan layanan analitik.

## Selesai berarti

- Fitur sesuai kriteria penerimaan (FR) di `requirements.md` dan kasus di `ACCEPTANCE_TESTS.md`.
- Test relevan ditambahkan dan seluruh test hijau (termasuk paritas `expected-stats.json`).
- README dan bagian Perintah mutakhir.
- Aplikasi tetap berfungsi saat layanan Python mati.
- Keputusan teknis baru dicatat di `docs/DECISIONS.md`.
