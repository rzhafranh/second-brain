# Keputusan teknis

## Tampilan Tasks dan warna — 5 Desember 2026

- Navigasi utama Tasks/Kanban di tengah; subview List/Grid atau Status/Priority berupa pill di kanan. Kalender disembunyikan. Semua status tetap dapat diakses, centang menyimpan Completed tanpa menghilangkan task dari daftar.
- Warna status/prioritas tersimpan sebagai JSON task_colors melalui API tervalidasi, tanpa migrasi. Settings Tasks mengubah warna pill dan border Kanban 50%. Kartu empat kolom, progres anak hanya List, deadline kosong berupa dash.
- Heatmap memakai container horizontal tanpa batas tinggi/scroll vertikal; tabel minimum 840px, melebar mengikuti container, tanpa ruang sesudah jam 23.

## Tasks dan penyederhanaan halaman — 5 Desember 2026

- Active memfilter Inbox/In progress/Hold, dengan layout List/Grid/Kanban/Kalender dekat Add. Completed dan All menjaga akses task lain. Centang menyimpan Completed dan membuka tab Completed agar hasil mutasi terlihat; buka kembali menuju Active.
- Kartu memisahkan checkbox/judul/menu, tiga pill, Detail, serta relasi parent dan anak langsung yang dapat dibuka. Grid empat kolom mengikuti referensi terbaru pengguna.
- Entries Journal dibatasi hari ini ±3 hari menurut zona waktu aplikasi; ringkasan otomatis disembunyikan. Data dan API tetap tersedia. Customize dipindahkan ke ujung kanan header bersama kontrol global.

## Penyempurnaan kontrol dan layout — Desember 2026

- Warna tag dibaca dari kategori; pembuatan/pemindahan tag menyimpan warna kategori dan pengubahan kategori menyelaraskan tag dalam transaksi. GET katalog mengelompokkan menurut urutan kategori, lalu waktu pembuatan dan ID. Tidak ada migrasi atau penulisan massal terhadap data pribadi saat startup.
- Tasks menyediakan Cards lima kolom dan Kanban dengan kolom fleksibel memenuhi konten. Form pendek dipasangkan dua kolom; Jurnal memakai editor kiri dan daftar entri/ringkasan kanan. Insights memakai tumpukan kartu independen dan tabel heatmap dengan sumbu hari sticky.
- Customize berada di footer halaman. Halaman tanpa pengaturan khusus (Tasks/PARA) menuju Umum; halaman lain menuju tab yang tersedia. Pesan sukses simpan memakai Saved sementara; indikator menyimpan dan kesalahan autosave tetap tersedia.
- Build dan restart produksi dijalankan setelah verifikasi. Audit tertunda Prompt 7/9/10/13/14 tetap terbuka.

## Analytics — Prompt 12

- Ruang lingkup layanan analytics, proxy dan data ringkasan lokal; tidak mengerjakan UI Dashboard/Insights/streak atau membuka kembali pekerjaan Prompt 9/10. `Inputs/requirements_1.md` tidak ada, sehingga memakai sumber final `Inputs/requirements.md` sesuai Inputs/AGENTS.md.
- Python membuka snapshot SQLite dengan URI mode=ro, query_only dan transaksi baca per request; tidak ada migrasi/seed/maintenance atau penulisan. Path DB dari SECOND_BRAIN_DB atau root/data/app.db. Pengujian impor memakai DB sementara di Temp/opencode, bukan data pribadi.
- Domain agregasi Python yang sebelumnya hanya diuji golden dipakai semua endpoint; padanan TS aggregate.ts tetap independen Python. Rentang API tanggal inklusif, default tujuh hari selesai sampai kemarin, akhir dibatasi kemarin, rentang murni masa depan kosong. Batas 3661 hari mencegah request tidak terbatas. Hari DST dihitung menurut elapsed UTC dan batas kalender zona IANA/tzdata.
- PVA memakai durasi penuh Actual cocok setelah pemotongan hari, deduplikasi per tag, status per blok Plan, Netral tanpa status; skor Good boleh >100%. Rata-rata minggu/bulan hanya hari dengan Plan per item, mengikuti week_start. Weekly rules hanya minggu lengkap dalam rentang; tidak menganggap minggu parsial gagal.
- Korelasi Pearson/Spearman dihitung deterministik dengan pustaka standar (average ranks untuk ties); tidak menambah dependensi pandas/numpy/scipy yang belum diperlukan oleh rumus ini. N<7 tidak mengeluarkan coefficient/scatter; seri konstan coefficient null. Mood hilang dikecualikan, bukan diisi nol; Outcome hari tanpa transaksi = 0. Tidur malam sebelumnya memakai jendela tengah hari sebelumnya sampai tengah hari tanggal mood, cocok golden 0.4462/n=29. Progres habit memakai target saat ini, jadwal aktif, tag Actual, manual 0/false mengalahkan otomatis, Journal hanya jika terisi.
- Insight >20% memakai tag Actual dibanding periode sebelumnya dengan panjang sama; baseline nol dilewati karena persentase tidak terdefinisi. Tidak menggunakan AI. Expenses memakai kategori primer, Reserved masuk used tetapi tidak donut Outcome; budget default berlaku mulai bulan pembuatannya sesuai service saat ini, override menang. Tidak memperluas utang finance Prompt 10.
- Proxy whitelist path/metode/parameter, loopback saja, timeout 10 detik dan no-store; saat Python mati respons 503 ANALYTICS_UNAVAILABLE. `/api/dashboard/time-summary` menghitung lokal sampai sekarang. UI Dashboard/Insights dan penyimpanan pasangan kustom melalui UI Settings belum bagian prompt layanan; Python membaca settings.correlation_pairs bila tersedia dan POST custom hanya menghitung, tidak menyimpan.
- E2E mematok ANALYTICS_PORT=18109 agar uji Python mati tidak memakai proses lama di port 8001. Tidak menghentikan proses pengguna. Verifikasi akhir npm test: 170 Vitest, 28 pytest, 27 E2E, typecheck dan lint lulus; build produksi lulus. Perbaikan terakhir insight turun ke nol juga lulus 28 pytest pada run terpisah. Tidak ada UI berubah sehingga gerbang visual tidak dijalankan ulang.

## Importer sample — Prompt 11

- Pemilik mengizinkan melanjutkan setelah menghentikan Prompt 9; prasyarat lengkap Prompt 7/9/10 tidak diklaim terpenuhi. Tidak ada migrasi pribadi selama pengembangan.
- Fixture asli berada di Inputs, bukan direktori sample-data; cari path kanonis dahulu lalu fallback tanpa menyalin/mengubah input. rules_version wajib 3.
- Migrasi 0007 menambah sidecar sample_rows: table/source ID → ULID/row key, owned dan fingerprint row. Ini penanda sample eksplisit tanpa menambah kolom di semua tabel. Seed vocabulary/default yang dipakai bersama dipetakan owned=false; reset tidak menghapusnya. Settings pengguna tidak ditimpa, bahkan dengan force.
- Semua impor (termasuk reset+reimport), FTS dan relasi berlangsung dalam transaksi immediate. Seri recurrence fixture dipetakan task_series, split-group dipetakan ULID, primary category dan auto_reserved_log disimpan. Import langsung SQLite diperlukan untuk tanggal historis fixture; tetap validasi referensi, batas reference_now, single-tag/overlap dan constraint SQL. Tidak menjalankan catch-up dengan jam nyata selama impor.
- Reset standalone juga transaksional; hanya owned=true dapat dihapus. Jika row sample berubah atau data non-sample mulai merujuk sample, reset ditolak seluruhnya (termasuk force). Ini sengaja lebih konservatif daripada mencabut relasi pengguna. Konflik unik tidak memakai REPLACE/overwrite.
- Deteksi data nyata memeriksa tabel konten/aktivitas dan vocabulary kustom; default bawaan tidak dianggap data nyata. Edit vocabulary bawaan dengan nama tetap tidak selalu bisa dibedakan dari seed karena skema lama tidak punya provenance. Settings yang sudah ada tetap dipertahankan.
- CLI menolak DB belum dimigrasi, opsi tidak dikenal dan non-TTY; konfirmasi literal IMPOR tetap wajib saat force. Backup VACUUM INTO di folder Backups dilakukan setelah konfirmasi sebelum transaksi. Tidak ada flag --yes.
- Verifikasi: npm test 167 Vitest, 3 pytest, TypeScript/ESLint dan 26 E2E lulus; build produksi lulus. Tidak ada perubahan UI pada Prompt 11 sehingga tidak menambah gerbang screenshot baru.

## Expenses — Prompt 10 (berjalan)

- Migrasi 0006 maju-saja menambah lima tabel finance dan indeks unik kategori primer/Reserved sumber bulan. Migrasi hanya diuji pada SQLite sementara, bukan data pribadi. Indeks ekspresi budget hasil generator diperbaiki karena generator menghasilkan kutipan nama kolom yang salah.
- Reserved otomatis bertanggal tanggal 1 bulan berikutnya; semua Reserved otomatis dikecualikan dari rumus sumber bulan. Log `user_deleted` tetap disimpan setelah purge agar catch-up tidak membuat transaksi kembali. Pengubahan jumlah otomatis mengunci hitung ulang; bidang lain tetap boleh diedit. Sumber bulan lampau dapat diedit non-tanggal.
- Default budget mempertahankan nilai bulan lampau yang sudah berjalan melalui snapshot override sebelum default diganti; default baru tidak diterapkan sebelum bulan pembuatannya. Override eksplisit selalu menang. Tidak ada budget total atau carry-over.
- Purge Sampah 30 hari diperbolehkan walaupun bulan transaksi sudah lampau; FR-91 menolak soft-delete/restore, bukan pembersihan permanen item yang sudah dihapus. Lampiran transaksi ikut dibersihkan. Penulisan DB transaksional; operasi filesystem belum atomik terhadap rollback SQLite dan perlu diperkuat sebelum status selesai.
- Bukti disimpan dengan nama ULID, bukan nama pengguna. Nama tampilan disanitasi Windows, retrieval hanya melalui ID dan filename ULID berekstensi yang diizinkan, header nosniff/sandbox. Validasi magic header bukan decoding gambar penuh; audit upload belum ditutup.
- App-open dan akses Expenses menjalankan catch-up. Penjadwalan pergantian hari ketika aplikasi terus terbuka belum ditutup. Ringkasan jurnal memasukkan total Outcome dan relasi transaksi yang disentuh.
- Recharts ditambahkan untuk donut lokal tanpa layanan eksternal; animasi donut dimatikan untuk hasil stabil dan reduced-motion. Instalasi masih melaporkan empat kerentanan moderate yang perlu dianalisis, tanpa menjalankan force-upgrade.

## Daily Journal — penguatan Prompt 9

- Autosave entri dan refleksi berbagi antrean single-flight: snapshot lama hanya mengakui versi yang dikirim; perubahan selama request dikirim berikutnya. Form entri memakai key tanggal stabil agar respons pembuatan entri tidak me-remount editor dan membuang ketikan baru.
- Draft disimpan lokal sebelum debounce (termasuk sebelum mood dipilih), dipulihkan saat reload dan dihapus hanya setelah save terkonfirmasi. Link, kontrol tanggal/periode/pencarian dan command palette menahan navigasi jika ada draft atau request aktif; pengguna mengulang navigasi setelah status Tersimpan. Browser unload memberi peringatan; Back/Forward atau penghentian proses tidak dijamin mengirim request, sehingga draft lokal menjadi jalur pemulihan. Ini bukan mekanisme sinkronisasi multitab.
- Refleksi memakai antrean dan retry yang sama. Error refresh ringkasan setelah save tidak mengubah save sukses menjadi gagal. Template yang dihapus tidak menghapus nilai section lama.
- Create menerima ULID stabil klien pada query `id`; retry POST setelah commit dengan respons hilang memperbarui ID sama melalui validasi service biasa. ID yang tidak ada dibuat baru, tanggal tetap unik, dan entri Sampah tidak dapat diubah. E2E mensimulasikan server commit lalu transport abort sebelum retry.
- Purge jurnal menghapus metadata lampiran dalam transaksi DB. File yatim dibersihkan sesudah commit oleh maintenance; grace satu hari menghindari race upload antara write-file dan INSERT. File Windows terkunci dicoba kembali; hanya nama ULID PNG/JPG/WebP dalam folder uploads yang dapat dihapus. Tidak menghapus file di dalam transaksi SQLite yang bisa rollback.
- Shell menjalankan maintenance app-open, setiap 60 detik dan ketika window fokus. Server membatasi startup/harian dengan tanggal lokal per instance DB; Journal service juga menjalankan maintenance saat diakses. Catch-up membuat periode selesai dari entri pertama, tidak menimpa refleksi.
- Upload jurnal mengharuskan MIME sesuai magic header dan decode Sharp dengan batas 40 juta piksel; nama tampilan disanitasi Windows. Markdown ditokenisasi (termasuk referensi): HTML mentah, gambar eksternal/lintas entri dan skema tautan selain HTTP/HTTPS/mailto ditolak; kode berisi HTML tetap boleh sebagai teks.
- Audit dependency: empat moderate berasal dari rantai tooling dev drizzle-kit → esbuild-kit → esbuild; `npm audit --omit=dev` melaporkan nol. Tidak menjalankan downgrade/force-fix yang ditawarkan npm.

## Daily Journal — implementasi awal

- Migrasi 0005 menambah jurnal, template, review dan FTS5. Tidak memigrasikan data pribadi selama pengembangan. Ringkasan pengeluaran ditandai belum tersedia sampai modul Expenses, bukan nol.
- Mood wajib dipilih eksplisit sebelum autosave entri baru. Mood tersimpan cukup untuk menandai entri terisi; habit Journal membaca entri non-Sampah, override manual tetap lebih kuat.
- Draf review catch-up dimulai periode entri pertama, minggu Senin tanpa mengikuti week_start kalender; reflection disimpan terpisah, statistik dihitung saat dibaca. Ketahanan autosave dan lifecycle maintenance masih perlu dituntaskan.
- Status rinci dan pekerjaan tersisa: `JOURNAL_REVIEW.md`; belum dinyatakan selesai.

## Habits — Prompt 8 (selesai)

- Penuntasan: validasi per kolom di form habit, awal minggu mengikuti konteks, refresh berkala, reset no-op tidak membuat aktivitas, dan hanya tipe duration mengambil menit tag. Bukti/test akhir serta checklist visual ada di `HABITS_REVIEW.md`. Integrasi jurnal/transaksi tetap menunggu modul masing-masing; Prompt 9 belum dimulai.

- Pemilik mengizinkan melanjutkan Prompt 8 sebelum Prompt 7 tuntas. Utang visual Prompt 7 tidak dianggap selesai.
- Migrasi 0004 hanya menambah habits/habit_tags/habit_logs/activity_log, tanpa menjalankan migrasi pada data pribadi. Seed 10 habit satu kali ditandai settings; habit yang dihapus tidak dibuat ulang. `builtin=journal` menjaga identitas habit Journal saat nama diedit; integrasi entri ditunda sampai Prompt 9, evaluator menerima flag jurnal terisi.
- Nilai otomatis dihitung langsung dari Actual saat baca, bukan snapshot log otomatis. Manual termasuk nol/false mengalahkan otomatis; reset log mengembalikan otomatis. Number/duration menyimpan completed NULL dan memakai target terkini untuk seluruh tanggal. Arsip mengecualikan habit dari progres; perubahan jadwal juga diterapkan pada pembacaan hari lampau karena belum ada riwayat jadwal di model.
- Activity mencatat waktu aksi lokal, bukan tanggal catatan yang dimundurkan. Jenis delapan aktivitas dibatasi CHECK; journal_save dan transaction_add baru dipanggil saat modulnya dibuat. Streak bukan ruang lingkup Prompt 8.

## Perombakan UI — Prompt 7 (masih berjalan)

- Laci ringkasan memakai primitive Dialog Radix pada viewport <1100px, bukan panel fixed tanpa focus trap. Desktop mempertahankan aside. Escape/overlay/tombol tutup menutup laci dan fokus dikembalikan ke pemicu. Pemilihan viewport memakai `useSyncExternalStore` agar snapshot server konsisten.
- Teks kontrol bersama (menu, dialog hapus, navigasi tanggal) dipusatkan di namespace i18n `controls`; label Indonesia dan kontrak API tidak diubah.

- Test browser mengikuti kontrol UI_SPEC (tanggal popover, menu tema, slider autosave) dengan mempertahankan pemeriksaan domain yang sama, bukan mengembalikan kontrol lama agar locator lulus.
- Inter lokal memakai `next/font/local` dengan display optional untuk menghindari font swap yang terbukti menghasilkan layout shift. Tidak ada pengambilan font dari internet.
- `playwright.ui.config.ts` memakai database sementara seperti E2E. Data contoh ditulis lewat API, termasuk Resources agar indeks FTS tetap konsisten. Test jaringan lambat menunda API 600ms dan menggunakan PerformanceObserver; assertion layout shift tetap nol, tidak dilonggarkan.
- Pengelolaan tipe Resource berada di tab Settings; halaman Resources tidak mengulang form administrasi.
- Kelulusan otomatis tidak menggantikan tinjauan visual. Status desain dan bagian 12 tetap belum lulus sampai seluruh state yang relevan ditinjau; lihat `docs/UI_REVIEW.md`.

## Resources — Prompt 6

1. Migrasi maju 0003 menambah resources/resource_types/tags_free/resource_tags serta FTS5 unicode61. FTS terpisah menyimpan ID + nama/deskripsi/Markdown/tag; semua penulisan ResourceService memperbaruinya dalam transaksi. Soft-delete menghapus indeks, restore mengindeks ulang. Seed 14 tipe sekali dengan marker Settings agar tipe yang sengaja dihapus tidak muncul kembali.
2. Metadata server-only best-effort, batas lima detik menyeluruh termasuk DNS. HTML maksimal 512KB; judul OG/title dan deskripsi OG/meta, entity dasar didekode. Redirect divalidasi ulang, koneksi DNS dipatok IP publik, kredensial/port nonstandar ditolak. Tidak menjalankan HTML/JavaScript dari situs. Nama manual dipertahankan; fallback URL bila offline.
3. Duplikat URL tidak unik di DB, fragment dinormalisasi keluar, peringatan setelah simpan. Date mengikuti timezone app saat create, bukan timestamp created_at. Status default Not reviewed dan pin tidak mengubah status. To Review berisi not_reviewed dan in_reviewing.
4. Pencarian token AND prefix (bukan sintaks FTS arbitrer) dengan highlight marker, dirender React text+mark untuk menghindari XSS. Catatan Markdown disimpan utuh dan diedit textarea pada halaman sendiri; tidak menambah renderer HTML atau rich-text dependency.
5. Resource trash berbagi UI task dengan discriminator kind, retensi 30 hari pada job startup/harian dan akses API resource. Arsip terpisah dari trash dan tampil pada PARA. Delete tipe/Project/Area yang masih direferensikan ditolak; data waktu/task tidak diubah.

## PARA/Tasks — Prompt 5

- Lima tabel baru lewat migrasi maju 0002, tanpa mengubah tabel waktu lama. Tambahan archived_at pada tasks membedakan arsip PARA dari soft-delete. Seed area sekali memakai marker Settings sehingga area yang dihapus tidak muncul lagi tiap seed.
- Pohon domain ditelusuri iteratif, tanpa batas kedalaman produk; parent cycle ditolak. Canceled memutus propagasi Complete/reopen. Restore memakai deleted_at yang sama dengan induk untuk memulihkan hanya turunan yang terhapus bersama. Purge mengosongkan referensi task pada blok/timer, mempertahankan catatan waktu.
- Seri dibuat di muka, horizon kalender tiga bulan menggunakan Temporal. Edit following metadata memisahkan seri untuk template masa depan, dan mengakhiri seri lama. Pola baru membuat ulang occurrence belum selesai secara soft-delete; occurrence selesai tidak diganti. Status tidak dirambatkan.
- Job startup/24 jam melalui instrumentation Node, melewati DB yang belum dimigrasikan; lazy maintenance pada akses API pertama setiap hari untuk menangani startup sebelum setup DB. Build tidak menjalankan maintenance atau migrasi.
- Plan dari task memakai native drag/drop, meminta tag lewat form kalender, mempertahankan validasi overlap server dan Undo. Estimasi kosong memakai 60 menit. Timer start dan manual Actual creation melakukan auto-status dalam transaksi yang sama; copy/template/Plan tidak memicu.
- Arsip Project/Area meminta pilihan task terbuka; task ikut arsip bukan Sampah. Resources tetap placeholder sesuai scope. Editor catatan berupa Markdown textarea. UI seri dapat memilih pola dan cakupan; template pohon/checklist pada pembuatan seri disediakan API.

## Fondasi — Prompt 1

1. Root implementasi adalah `second-brain/`; `Inputs/` tetap dipertahankan sebagai sumber asli. Berkas `Inputs/requirements_1.md` adalah requirements v3 FINAL yang dimaksud; tidak menggandakan atau mengganti namanya.
2. Catatan teknis kanonik di `docs/DECISIONS.md`. `Inputs/DECISIONS.md` menunjuk ke sini; belum ada perilaku domain baru yang perlu ditetapkan pada tahap kerangka.
3. Next.js stable 16.5, React 19, Node 24 LTS, Tailwind 4, npm workspaces. Versi Node dikunci secara dokumentasi dan dependensi JS melalui package-lock. Tidak menambahkan library kalender/chart/editor sebelum tahap fiturnya.
4. Fondasi shadcn/ui memakai konfigurasi `components.json`, helper `cn`, dan Button berpola shadcn berbasis Radix Slot/CVA. Command palette memakai cmdk/Radix; hanya navigasi halaman, tanpa aksi fitur.
5. Halaman placeholder berbagi route dinamis dengan daftar route yang diizinkan; route tak dikenal menghasilkan 404. Semua string UI melalui next-intl `id.json`.
6. Preferensi tema dan collapse disimpan di localStorage; belum ada API Settings produk. Timer di header hanya ikon nonaktif agar tidak mengimplementasikan fitur di luar lingkup.
7. Migrasi awal hanya tabel inti. `settings.key` menjadi primary key sesuai 5.1; tidak ditambah id kedua. Timestamp UTC akan diberikan oleh penulis data. Tidak ada seed fitur maupun endpoint penulisan. Metadata migrasi dikelola Drizzle.
8. Migrasi berjalan eksplisit lewat `npm run db:migrate`; tidak otomatis menulis database saat render/build. SQLite WAL, foreign keys ON, busy timeout 5 detik. Uji rollback dan migrasi idempoten memakai database sementara terisolasi.
9. Raela Grotesque tersedia, sehingga dipakai langsung (Regular 400, SemiBold 600), dengan fallback Inter lokal dari @fontsource. Tidak menggunakan CDN.
10. Node meluncurkan Next dan interpreter venv dengan argumen terpisah (aman untuk spasi path); concurrently mengelola dua proses. Telemetri Next dinonaktifkan dalam peluncur dev/start/build. Port diambil dari `.env`, host tetap loopback.
11. FastAPI tahap ini hanya health check tanpa akses SQLite. Pin Starlette ke versi kompatibel agar TestClient stabil. Pandas/numpy/scipy belum diperlukan sebelum analytics produk.
12. Test fondasi terpisah dari kasus penerimaan fitur: Vitest memverifikasi migrasi dan navigasi, pytest health/tzdata, Playwright seluruh placeholder, collapse, tema, command palette, dan web tanpa Python. Tidak mengklaim AP-01 penuh karena Dashboard/Insights produk belum dibangun.
13. Audit npm melaporkan 4 temuan moderate dari satu rantai dev-dependency drizzle-kit → @esbuild-kit → esbuild lama (GHSA-67mh-4wv8-2f99). Tidak memakai `audit fix --force` karena menyarankan downgrade mayor Drizzle Kit. Tidak menjalankan esbuild dev server maupun Drizzle Studio; migrasi/generate lokal saja. Dicatat sebagai keterbatasan dependency tooling, bukan mengklaim audit bersih.

## Domain waktu dan skema — Prompt 2

## Kalender — Prompt 3

## Operasi kalender — Prompt 4

1. Memakai enam tabel Prompt 2 tanpa migrasi. CalendarService melapisi domain dengan transaksi immediate, jam repository injectable, dan endpoint command strict. Semua jalur UI penciptaan/edit/hapus kini command agar memiliki riwayat.
2. Timer singleton SQLite, ID Stop wajib (retry tidak menghentikan timer baru). Stop gagal overlap tidak menghapus timer. Timer pendek dibersihkan dengan pesan §9.1. Pembulatan murni di timer.ts; berhenti melewati tengah malam memakai split domain. Task auto-status ditunda sampai tabel Tasks tersedia, tidak membuat tabel fase berikutnya.
3. Pengingat default 60 menit saat aplikasi terbuka; penghitung lokal per timer menghindari ulang setelah reload. Pengingat tertinggal diringkas satu toast terbaru. Tidak mengklaim notifikasi OS ketika browser tertutup. Tab jam memakai elapsed dari now server plus waktu sejak respons.
4. Riwayat maksimal 50 aksi per sesi tab (UUID), proses server menyimpan before/after hanya baris berubah. Undo mengecek versi row persis, timer, cutoff, referensi dan overlap; perubahan tab lain yang tak terkait dipertahankan. Tidak ada snapshot DB yang diterima dari browser. History restart server hilang; timer tidak. Replace/Timpa dibatasi 10 detik termasuk Redo; entri expired ditolak, tidak dilewati diam-diam.
5. Pemilihan banyak Shift+klik; alternatif kotak seret tidak dibuat karena FR-17 memperbolehkan salah satunya. Ctrl+D offset durasi blok; Alt+drag offset drag. Copy tanggal mempertahankan jam lokal dan durasi; fill-only; duplicate yang beririsan timer ditolak penuh. Pindah banyak atomik, retag/hapus juga memeriksa kunci lama.
6. Template memakai menit lokal, per hari, menyimpan tag/title. Preview tidak menulis; Apply menghitung ulang terhadap keadaan terkini, tidak mempercayai hasil preview client. Timpa memeriksa kunci kandidat dan blok lama yang dipangkas/dihapus. Label catatan aktivitas memakai tombol saran.
7. Evaluasi aturan murni rules.ts memakai Actual dipotong batas hari/minggu dan now, hanya red/green. Tidak memakai kuning atau snapshot status. Settings CRUD memvalidasi referensi subjek; seed aturan tetap kosong.
8. E2E diubah satu worker karena singleton timer dan pengaturan global saling memengaruhi jika satu SQLite diuji paralel. Unit/integration tetap terisolasi dan paralel. Optimasi perbandingan history menggunakan Map ID untuk menghindari O(n²) pada sample 30 hari.

### Catatan Prompt 3 (sebelumnya)

- Kalender custom React memakai pointer capture dan grid 10 menit (12 px/slot), terpisah dari domain murni `calendar.ts`. Hari/Minggu menyediakan input; Bulan menyediakan strip kategori dan navigasi ke Hari. Pengelompokan blok per tanggal dimemoisasi agar tampilan bulan tidak menghitung konversi Temporal untuk setiap kombinasi hari/blok.
- TanStack Query memuat semua layer rentang aktif; server tetap otoritatif untuk waktu/validasi. Drag membuat blok dipotong tetangga dan floor10(now), sedangkan pindah/resize divalidasi server tanpa optimistik sehingga kegagalan mempertahankan posisi lama dan menampilkan toast.
- Realization menonaktifkan pointer mutasi dan form edit; Plan penuh di bawah Actual rata kanan. Detail menyediakan pintu masuk ke layer asli. Lebar disimpan lewat setting SQLite tervalidasi 50–90; Settings dibangun hanya untuk kontrol kalender ini, bukan seluruh FR-82.
- Popover Radix menangani fokus/Esc, satu radio tag wajib, Enter submit; tag diurut frekuensi pada rentang termuat. Tautan entitas sementara berupa ULID nullable karena tabel Task/PARA belum berada dalam scope. Panel ringkasan tidak menampilkan task/aturan palsu.
- Kelompok tengah malam dimuat melalui `include_group=true` agar edit Hari juga mendapat batas hari sebelah. Menonaktifkan kedua bagian mengembalikan jam potongan asal. Drag kelompok membuka form cakupan untuk konfirmasi, bukan langsung menulis.
- Jam konteks/ringkasan disegarkan tiap 30 detik. Auto-scroll terjadi saat tanggal/rentang berubah, tidak pada setiap refetch. Gap dibatasi sekarang; strip Bulan memakai Actual pada Realization, Plan pada Plan.
- Tidak menambahkan timer, template, Undo, aturan waktu. Hapus meminta konfirmasi eksplisit bahwa belum ada Undo. FR-07 task/aturan menunggu modulnya; FR-10 pemilih relasi menunggu tabel target.
- E2E mengimpor time-block sample melalui setup internal ke SQLite sementara baru; memetakan ID fixture ke ULID, menghapus referensi entitas di luar scope pada salinan test saja. Database pribadi tidak disentuh. Tidak menambah endpoint impor atau jam test khusus pada server produk.

### Rincian keputusan Prompt 2 (sebelumnya)

1. Menambah enam tabel 5.2 saja; relasi task/project/area berupa ULID nullable tanpa FK sampai tabel fiturnya tersedia. Tidak menambah tabel fitur tertunda. Satu timer dibatasi unique expression index, bukan ID singleton non-ULID.
2. Timestamp disimpan kanonik UTC `YYYY-MM-DDTHH:mm:ss.sssZ`; CHECK SQLite memvalidasi bentuk, urutan, dan kelipatan 600 detik. Domain memakai zona IANA dan Temporal polyfill untuk batas hari/snapping; konversi waktu lokal ambigu/tidak ada karena DST ditolak. Interval `[start,end)`.
3. Trigger SQL INSERT/UPDATE menolak overlap layer yang sama. Pemeriksaan domain tetap sumber pesan berbahasa Indonesia; transaksi immediate menjaga validasi dan penulisan satu operasi atomik. Trigger ditambahkan eksplisit pada migrasi yang dihasilkan Drizzle.
4. Seluruh operasi waktu murni menerima jam dan pembuat ID. Fill mengurangi interval yang terisi, rentang timer, dan masa depan; jumlah dilewati adalah jumlah komponen terhalang ditambah ekor masa depan per kandidat. Replace memangkas/menghapus hanya layer yang sama. Undo domain menyimpan salinan sebelum operasi, berlaku 0–10 detik; belum ada toolbar atau endpoint Undo.
5. Grup tengah malam: PATCH default `apply_to_group=true` mengambil batas luar kelompok, menerapkan patch, lalu membelah ulang dengan group ID sama. `false` hanya mengubah potongan itu. DELETE default menghapus kelompok; pilihan UI menyusul. Penulisan/hapus blok lama yang bersinggungan rentang timer ditolak juga.
6. API memakai snake_case, ID ULID, satu `tag_id`, dan payload strict Zod. Metadata source/split/ID/timestamp dibuat server. CRUD collection dan item terpisah; error validasi umum 400, domain 422, konflik 409, tidak ditemukan 404. Error internal tidak membocorkan path/SQL. Pesan domain dari i18n. Belum ada endpoint bulk, template, timer, atau statistik.
7. DELETE tag terpakai ditolak, termasuk tag tidur/template/rule/timer; arsip melalui PATCH. Kategori yang masih memiliki tag/rule tidak dapat dihapus. Seed idempoten 5 kategori dan 13 tag mengikuti pemetaan fixture: Hiburan/Sosial netral, Olahraga maintenance. Seed tidak menimpa setting tidur yang sudah dipilih pengguna.
8. Sebelum migrasi DB yang sudah ada, buat backup SQLite `VACUUM INTO` di folder Backups pemilik. Backup ini pengaman perubahan skema, bukan implementasi fitur backup harian/retensi/pemulihan UI. Migrasi maju-saja transaksional, seed transaksi terpisah yang aman diulang bila gagal.
9. Fixture contoh tetap di Inputs (tidak digandakan atau diimpor ke DB aplikasi). Test memetakan `tag_ids[0]` fixture ke `tag_id` internal. Hasil `days`, `weeks`, `months` dibandingkan penuh di TypeScript dan Python. Python hanya modul murni, tanpa akses DB/endpoint fitur baru.
10. Rasio dibulatkan 4 desimal; keterlambatan 1 desimal sesuai golden file. Rata-rata mingguan/bulanan memakai rasio harian yang sudah dibulatkan, mengikuti acuan. Penyebut tidak valid menghasilkan null, bukan NaN; UI mendatang menampilkan '-'. Periode DST memakai durasi aktual antar tengah malam lokal.
11. TM-19 diuji pada batas domain penolakan layer Realization; detail baca-saja/interaksi grid masih menunggu Prompt 3. TM-16 Undo diuji sebagai fungsi domain, bukan tombol UI. Tidak mengklaim seluruh penerimaan UI selesai.
12. Port 3000 ditemukan sedang dipakai saat test; tidak menghentikan proses tersebut. E2E dipindah ke 3100 dengan `.next-test` agar output terisolasi. Peluncur web mengirim root absolut ke server untuk path SQLite stabil tanpa menelusuri seluruh filesystem saat build.
# Prompt 13 — Dashboard/streak

- Kondisi preset disimpan sebagai JSON tervalidasi pada baris preset (bukan tabel anak) agar edit multi-kondisi atomik. Unique partial index menjamin paling banyak satu preset aktif.
- State persisten menyimpan hasil hingga kemarin. Hari ini dihitung sebagai proyeksi, sehingga polling dan perubahan aturan tidak menggandakan hitungan. Aktivasi/edit membekukan hari selesai terlebih dahulu dalam transaksi immediate, kemudian menulis snapshot aturan baru. Hasil hari selesai tidak ditulis ulang.
- Recovery menggunakan batas hari kalender zona waktu pengguna, bukan penambahan 24 jam UTC (termasuk DST). Catch-up memproses hari secara berurutan. Default hanya memeriksa activity_log; preset memuat bukti domain terkait.
- Dashboard dihitung oleh Next.js/SQLite, bukan proxy Python; refresh berkala 15 detik dan countdown per detik. Uji performa saat ini adalah snapshot SQL hangat dengan satu tahun blok/task, belum bukti waktu muat browser dingin.
- Snapshot aturan menyimpan tanggal lokal dengan sufiks timestamp UTC untuk urutan perubahan dalam hari yang sama. Resolusi per hari mengambil snapshot terakhir hari itu; sesuai SK-11, preset baru berlaku untuk hari ini.
- Seluruh migrasi/test Prompt 13 memakai SQLite sementara. Database serta uploads pribadi tidak dimigrasikan atau dimodifikasi selama implementasi.
# Insights — Prompt 14

## Bantuan, mood dan bahasa

- Permintaan pemilik menambah bantuan halaman, katalog mood dinamis dan English menggantikan batas awal mood tetap/UI Indonesia. Bantuan adalah Radix popover opt-in dari ikon sebelum timer dan tidak muncul otomatis.
- Gunakan settings mood_scores/mood_active/mood_colors, tanpa skema baru. Retire mood mempertahankan skor historis untuk analytics; rename memutakhirkan semua referensi jurnal secara transaksional. Warna mengikuti pembulatan skor untuk kompatibilitas skor pecahan lama, default sesuai lima warna yang diminta.
- Bahasa ditentukan cookie locale id/en (default id), dibaca next-intl server, html lang mengikuti locale. Berlaku per browser dan tidak menerjemahkan data pengguna. Reload menghormati journal:navigate. Katalog English lengkap diuji terhadap seluruh key dan placeholder Indonesia. Konten dinamis Python/error server dan formatter bersama masih memakai bahasa/konvensi sumber; batas dicatat di review.

## Aktivasi instalasi pribadi — 4 Desember 2026

- Permintaan perbaikan sistem yang tidak dapat dipakai ditelusuri pada layanan nyata: database pribadi hanya sampai migrasi 0001; Dashboard/Tasks HTTP 500 dan analytics 503. Dengan backup resmi `Backups/before-migration-1796345685956.db`, migrasi maju-saja diterapkan sampai 0008. SQLite integrity ok dan foreign_key_check kosong; endpoint kembali 200. Tidak memasukkan sample.
- Startup web/analytics sekarang memeriksa journal migrasi secara read-only. Tidak melakukan migrasi otomatis pada startup: bila tertinggal, hentikan dengan instruksi eksplisit agar perubahan skema tetap terkontrol dan dibackup. `npm run doctor` memeriksa schema, venv dan endpoint layanan dengan timeout.
- Migrator memakai konfigurasi database yang sama dengan aplikasi (`.env`, SECOND_BRAIN_DB), bukan selalu menulis database pribadi. Playwright memigrasikan database sementara sebelum server dimulai karena globalSetup berjalan setelah fase webServer. Unit test melindungi preflight DB hilang/tertinggal/siap tanpa mengubah file yang diperiksa.

- Rentang UI inklusif memakai tanggal lokal dari calendar-context; akhir maksimal kemarin. Bulan ini pada tanggal 1 tidak mempunyai hari lengkap dan menampilkan pesan, bukan diam-diam mengambil bulan lalu.
- Pasangan korelasi disimpan sebagai JSON setting yang sudah tersedia, tanpa skema baru. Validasi metrik dan penulisan transaksional dilakukan di Next.js; analytics Python tetap membaca read-only. Maksimal 30 pasangan, tidak menerima pasangan diri sendiri atau duplikasi terbalik.
- Chart dibungkus komponen UI bersama Recharts, animasi dimatikan, disediakan tabel alternatif. PNG meraster SVG lokal tanpa dependensi layanan internet; cakupan heatmap/tabel belum selesai. CSV memberi quoting serta mitigasi formula spreadsheet.
- UI/fitur Prompt 14 belum dinyatakan tuntas: lihat `docs/INSIGHTS_REVIEW.md` untuk checklist dan batas pengujian. Tidak mengubah status utang Dashboard/Journal/Expenses.
# Calendar form refinement (4 December 2026)

Keep native single-selection radio semantics, styled as circles with an inset blue ring. Use a three-column expanding tag grid without its own scroll container; constrain only the whole popup vertically. Shared DatePicker shows date-only triggers and uses an explicit 24-hour HH:mm text control rather than OS-dependent native time rendering. Domain validation and UTC/timezone conversion remain unchanged. Evidence and limitations: `docs/CALENDAR_FORM_REVIEW.md`.
# Expenses and help layout (4 December 2026)

Owner-requested presentation: shared contextual help heading uses page name only, centered 18px, with aligned intro/instructions. Expenses summaries use three equal columns and 42px currency totals; wrapping preserves full values at desktop test widths. Transaction history is a named shared card before budgets; filtering and financial calculations remain unchanged. Verification: `docs/EXPENSES_LAYOUT_REVIEW.md`.
# Habit sources and card layout (4 December 2026)

Calendar block-form follow-up: owner requests Title as first field, no tag-search field, and stable tag order matching Settings rather than usage frequency. Form now consumes the same catalog order without re-sorting; tag borders use each tag's stored editable color, including selected tags, while the blue selected radio ring remains. No schema/data changes. Verification: 197 Vitest, 29 pytest, 34 E2E, type/lint/build passed; 4/4 block-form visual tests passed (light/dark 1024/1280), asserting catalog order, border colors, absent search and title-first order. Dark-1024/light-1280 screenshots inspected. Existing deferred audits remain open.

Dashboard layout owner follow-up: fixed widget ordering is replaced with persisted ordered full/half layout in existing settings JSON. Settings provides draggable preview cards and menu visibility/width/keyboard reorder actions. Half-width cards stack independently in alternating columns; full-width cards clear both stacks. Hidden cards retain their saved positions in the editor. PARA half-width metrics use 2×2. No schema migration; existing visibility preferences preserved. See `docs/DASHBOARD_REVIEW.md` for focused verification and remaining audit limitations.

Owner explicitly supersedes FR-40 manual overrides for automatic habits: only manual numbers/checks/untagged durations can be logged directly. Calendar-tagged durations derive only from Actual; Journal derives from nondeleted saved filled entries; Tomorrow's Scheduling derives from any overlapping Plan block on the next local day. Legacy manual logs are retained, not deleted, but ignored for automatic sources in both TypeScript and Python. Completed card actions are disabled; manual reset remains in the menu.

Source is derived, not a new schema column. Existing builtin text supports journal/tomorrow_plan with no SQLite schema migration. Old Tomorrow's Scheduling is recognized by its canonical check-habit name (straight/curly apostrophe); editing that recognized habit persists builtin tomorrow_plan so later renaming retains behavior. New seeds set it explicitly. Previously renamed legacy scheduling habits cannot be identified reliably without owner mapping and are not guessed. Personal database not migrated/rewritten for this change. Date/layer deep links are validated server-side before initializing Calendar/Journal. See `docs/HABIT_SOURCES_REVIEW.md`.
