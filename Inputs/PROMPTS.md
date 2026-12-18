# PROMPTS.md: Prompt Siap Tempel per Langkah (Fase 1)

**Klasifikasi: INTERNAL**

Cara pakai:
1. Letakkan `requirements.md`, `AGENTS.md`, `WIREFRAMES.md`, `DESIGN_TOKENS.md`, `UI_SPEC.md`, `ACCEPTANCE_TESTS.md`, `FUTURE_CHANGES.md`, `OPEN_QUESTIONS.md`, `docs/mockups/calendar.html`, dan folder `sample-data/` di root repo.
2. **Satu prompt = satu sesi/PR.** Jangan menggabungkan prompt. Tunggu hasilnya hijau (test lulus) sebelum lanjut.
3. Tempel **Prompt 0** di awal setiap sesi baru, lalu prompt langkahnya.
4. Tidak ada prompt yang terblokir: seluruh keputusan produk sudah final. Urutan prompt tetap mengikuti prasyaratnya.
5. Isi dua baris di Prompt 0 (folder backup, path font) agar agent tidak perlu bertanya. Bila dikosongkan, agent hanya akan bertanya soal dua hal itu.

---

## Prompt 0: Pembuka sesi (tempel di awal setiap sesi)

```
Baca AGENTS.md dan requirements.md (v3, final) sampai habis, lalu WIREFRAMES.md, DESIGN_TOKENS.md,
UI_SPEC.md (wajib untuk semua tampilan), ACCEPTANCE_TESTS.md, dan FUTURE_CHANGES.md. Tidak ada keputusan produk yang terbuka. Jika sebuah
perilaku tampak tidak tertulis, pilih yang paling sederhana dan konsisten dengan requirements.md
Bagian 4, catat di docs/DECISIONS.md, lalu lanjutkan tanpa bertanya. Item di FUTURE_CHANGES.md
JANGAN dikerjakan. Komputer saya Windows (PowerShell), jangan buat skrip bash.
Folder backup: [ISI path, atau kosongkan agar kamu bertanya sekali]
File font Raela Grotesque: [ISI path file OTF/TTF, atau kosongkan; sampai ada, pakai Inter]
Kerjakan HANYA ruang lingkup yang saya sebut di bawah. Di akhir: jalankan semua test, perbarui
README dan bagian Perintah di AGENTS.md, lalu laporkan (1) apa yang selesai, (2) apa yang
belum dan kenapa, (3) keputusan teknis yang kamu catat di docs/DECISIONS.md.
```

---

## Prompt 1: Fondasi

Prasyarat: tidak ada.

```
Ruang lingkup: Fase 1 langkah 1 (Fondasi).
- Scaffold monorepo sesuai requirements.md 3.4: apps/web (Next.js App Router, TypeScript strict,
  Tailwind, shadcn/ui), services/analytics (FastAPI kosong dengan GET /health), notebooks/, data/.
- SQLite (better-sqlite3, WAL, foreign keys ON) + Drizzle + Drizzle Kit. Migrasi awal HANYA untuk
  tabel inti 5.1 (settings, attachments). Tabel fitur menyusul di prompt berikutnya.
- Layout: sidebar collapsible (urutan menu FR-83, Settings menempel di bawah), halaman kosong untuk
  setiap route, tema ikut sistem/terang/gelap, token dari DESIGN_TOKENS.md (--font-body Inter,
  --font-heading dengan fallback Inter), i18n next-intl (id), command palette dasar (Ctrl+K).
- Skrip lintas platform: `npm run dev` menjalankan Next.js dan FastAPI bersamaan; peluncur Node
  mencari .venv\Scripts\python.exe; pasang tzdata. Sediakan `npm run test`.
- README untuk Windows (PowerShell): prasyarat, instal, jalankan.
Jangan membangun fitur apa pun selain kerangka. Tampilan mengikuti WIREFRAMES.md bagian 0.
```

---

## Prompt 2: Domain waktu dan skema time mapping

Prasyarat: Prompt 1 selesai.

```
Ruang lingkup: Fase 1 langkah 2, bagian DOMAIN dan DATABASE (belum UI kalender).
- Tabel 5.2: tag_categories, tags, time_rules, time_blocks (satu kolom tag_id, layer plan/actual),
  day_templates, active_timer. Indeks, CHECK, dan trigger tolak-irisan sesuai 5.2.
- Modul domain src/lib/time/ (murni, jam dapat disuntik): snapping 10 menit; validasi blok (kelipatan 10,
  end > start, tepat 1 tag); TOLAK overlap dalam satu layer (BLOCK_OVERLAP) sementara Plan dan Actual
  boleh sewaktu; batas Actual <= floor10(sekarang) (ACTUAL_IN_FUTURE); kunci rentang timer
  (TIMER_LOCKED_SPAN); pecah tengah malam (split_group_id, validasi per potongan); konversi
  Asia/Jakarta <-> UTC. Pesan error persis requirements.md 9.1.
- Operasi massal murni: "hanya isi bagian kosong" (potong ke ruang kosong dan batas sekarang, laporkan
  jumlah yang dilewati) dan "Replace/Timpa" (hapus blok yang tertutup penuh, pangkas yang tertutup sebagian).
- Route handler CRUD time-blocks (GET ?layer&from&to), tags, tag-categories dengan Zod.
- Seed kategori tag dan tag awal dari 5.7 (termasuk tag Tidur). Setting sleep_tag_id mengarah ke Tidur.
- Unit test (Vitest): semua kasus bagian "Time Mapping" di ACCEPTANCE_TESTS.md.
- Modul agregasi 4.2 dan Plan vs Actual 4.6 (src/lib/time/aggregate.ts, planVsActual.ts) dengan test
  paritas terhadap sample-data/expected-stats.json (impor data contoh lewat fixture test).
```

---

## Prompt 3: UI Kalender

Prasyarat: Prompt 2 selesai. Lihat `WIREFRAMES.md` bagian 3-5 dan `docs/mockups/calendar.html`.

```
Ruang lingkup: Fase 1 langkah 2, bagian UI KALENDER (/calendar).
- Tampilan Hari/Minggu/Bulan dan pemilih layer Plan | Actual | Realization (FR-01 s.d. FR-08).
- Realization HANYA-LIHAT (FR-02): Plan di bawah (lebar penuh), Actual di atas (default 75%, rata kanan,
  setting realization_actual_width_pct 50-90). Klik blok = detail baca-saja + "Buka di Plan/Actual".
- Grid 10 menit, garis jam tebal, auto-scroll ke sekarang, garis "sekarang", area setelah sekarang
  diarsir di Actual, gap Actual yang bisa di-toggle.
- Input pada layer aktif: drag membuat blok pada waktu kosong + popover form cepat dengan 1 tag
  (FR-09, FR-10), pindah/resize dengan snapping dan penolakan error domain (FR-11), klik untuk edit.
- Blok melewati tengah malam dipecah otomatis; edit/hapus menawarkan "terapkan ke kedua bagian".
- Gunakan sample-data untuk menguji tampilan (impor sementara bila skrip seed belum ada).
Jangan membuat timer, template, undo, atau aturan waktu di prompt ini.
Test Playwright: drag membuat blok 1 jam (<=3 interaksi), resize, tolak overlap, tolak melewati sekarang,
tengah malam, tiga tampilan.
```

---

## Prompt 4: Timer, template, salin, undo, aturan waktu

Prasyarat: Prompt 3 selesai.

```
Ruang lingkup: Fase 1 langkah 2, sisa fitur kalender.
- Timer (FR-14): pilih 1 tag DULU; opsional task/project/area; satu timer; bertahan saat halaman ditutup;
  pengingat tiap 60 menit; Stop: start dibulatkan terdekat, end terdekat tetapi ke bawah bila melewati
  sekarang, end <= start = tidak membuat blok + pesan; rentang timer terkunci (merah berkedip) untuk
  semua penulisan Actual. Tombol timer di header semua halaman.
- Duplikat (Ctrl+D, Alt+drag), salin ke hari lain, pilih banyak, aksi massal (FR-12, FR-17): hanya bagian kosong.
- Day template (FR-13): simpan, terapkan ke layer aktif, pratinjau, "Hanya isi bagian kosong" atau "Timpa".
- Salin Plan ke Actual (FR-90): per blok dan per hari, Fill the Gap dan Replace dengan Undo 10 detik,
  Plan setelah hari ini ditolak (PLAN_IN_FUTURE), Plan hari ini dipotong sampai sekarang.
- Undo/Redo minimal 20 langkah (FR-16).
- Settings: CRUD tag dan kategori (FR-20 s.d. FR-22) dan Aturan Waktu At Least/At Most (FR-23) dengan
  warna hijau/merah (tanpa kuning; At Least hari berjalan langsung merah) di panel samping kalender.
Test: semua kasus "Timer", "Salin Plan ke Actual", dan "Aturan waktu" di ACCEPTANCE_TESTS.md.
```

---

## Prompt 5: PARA dan Tasks

Prasyarat: Prompt 2 selesai (kalender untuk penjadwalan: Prompt 3-4).

```
Ruang lingkup: Fase 1 langkah 3, bagian PARA dan TASKS.
- Tabel 5.3 untuk areas, projects, tasks, task_series, task_checklist_items. Seed area contoh. Semua bisa di-CRUD.
- PARA (/para): tab Projects, Areas, Resources (placeholder), Archives; detail project/area; arsip dengan
  pertanyaan untuk task terbuka; memilih Project mengisi Area otomatis (4.3).
- Tasks (/tasks): Name, Due Date, Status, Priority, Complete, Text; List, Kanban (by Status/Priority),
  Kalender; default Inbox/Medium; due date tanggal atau tanggal+jam; sinkron status <-> Complete <-> completed_at.
- Subtask bertingkat tak terbatas + checklist; progres induk rekursif; kaskade selesai/buka-kembali/hapus
  persis FR-64 (Canceled berhenti di node itu; hapus = tiap node baris Sampah sendiri; pulihkan turunan
  saat induk di Sampah = TRASH_PARENT_DELETED).
- Task berulang (FR-67, FR-93, FR-94): Everyday/Every Week (multi-hari), Repeat until opsional (kosong = 3 bulan,
  perpanjang otomatis bila sisa < 1 bulan lewat job startup/harian), cakupan Task ini / dan seterusnya / Semua,
  geser due date dengan selisih hari, salin subtask+checklist, hapus "dan seterusnya" mengakhiri seri.
- Status otomatis In progress (FR-69): dari Inbox/Hold saat timer mulai atau blok Actual tertaut dibuat manual
  (termasuk mundur); Plan tidak memicu.
- Estimasi durasi (kelipatan 10) dan seret task ke kalender membuat blok PLAN tertaut (FR-68, FR-19).
- Soft delete + Sampah (/trash) 30 hari untuk task (4.4); job penghapusan permanen.
Test: kasus "Tasks" di ACCEPTANCE_TESTS.md.
```

---

## Prompt 6: Resources

Prasyarat: Prompt 5 selesai.

```
Ruang lingkup: Fase 1 langkah 3, bagian RESOURCES (/resources).
- Tabel resources (termasuk added_date), resource_types, tags_free, resource_tags, FTS5 (5.3); seed 14 tipe (5.7).
- Tampilan: galeri Pinned (tombol pin terpisah), Overview (board by status), Reviewed, To Review, Inbox, tabel.
- Status: Inbox, Not reviewed (default), In reviewing, Reviewed. Pin independen dari status.
- Field Date = tanggal ditambahkan: terisi otomatis saat dibuat, dapat diubah (FR-78).
- Tempel URL: judul/deskripsi server-side (timeout 5 detik, gagal tidak memblokir); resource tanpa URL boleh;
  peringatan URL duplikat; catatan Markdown per resource; tag bebas; pencarian FTS dengan sorot kata.
- Sampah untuk resource.
Test: fetch gagal tetap tersimpan, duplikat URL, FTS, added_date otomatis dan dapat diubah.
```

---

## Prompt 7: Perombakan desain seluruh halaman

Prasyarat: Prompt 6 selesai. Lihat `UI_SPEC.md` (wajib, menang atas `WIREFRAMES.md` untuk urusan tampilan), `DESIGN_TOKENS.md`, `docs/mockups/calendar.html`.

```
Tambahan wajib untuk sesi ini dan semua sesi berikutnya: baca UI_SPEC.md sampai habis. Untuk urusan
tampilan/layout, UI_SPEC.md menang atas WIREFRAMES.md dan DESIGN_TOKENS.md. Dilarang gaya ad-hoc per halaman;
pakai komponen dasar dan fungsi format dari UI_SPEC.md.

Ruang lingkup: perombakan TAMPILAN semua halaman yang sudah ada (Kalender, Settings, Tasks, PARA,
Resources, Sampah, kerangka Dashboard, app shell). Perilaku, data, API, dan skema TIDAK boleh berubah;
semua test yang ada harus tetap hijau. Baca UI_SPEC.md sampai habis dan ikuti angkanya persis.
Urutan (UI_SPEC.md bagian 10):
1. Tambah token baru (bagian 4) ke CSS variables terang dan gelap; bangun app shell (bagian 2): sidebar 232px
   (ciut 56px), header 48px dengan judul halaman SATU-SATUNYA, padding konten 24/32px, pengalih tema berupa ikon.
2. Bangun komponen dasar di src/components/ui (bagian 5): Button (varian primary/secondary/ghost/destructive/icon),
   Segmented control, Input/Select, pemilih tanggal berbasis Popover + kalender (dilarang input date bawaan),
   Slider simpan-otomatis, Tabs, Badge, Card, Baris daftar, Tabel, Dialog, Konfirmasi hapus, Toast, Tooltip,
   Empty state, Skeleton. Tambah komponen layout bersama: PageHeader, Toolbar (3 zona, maks. 3 kelompok),
   SectionCard, ListRow. Hapus gaya ad-hoc di halaman; semua halaman memakainya.
3. Buat src/lib/format.ts: formatDuration (bilangan bulat; 190 -> "3j10m"), formatRupiah, formatDate ("03 Des 2026"),
   formatClock; unit test. Ganti SEMUA tampilan durasi/uang/tanggal mentah (mis. "984.0482 mnt") dengan fungsi ini.
4. Settings (bagian 6.3): navigasi tab kiri 200px sesuai FR-82, satu tab satu bagian, kartu berjudul, baris
   kategori/tag berstruktur (titik warna, nama, lencana kind, lencana "Tidur", menu "⋯" untuk Edit, Jadikan tag tidur,
   Arsipkan, Hapus dengan dialog konfirmasi), tabel aturan waktu, slider tanpa tombol Simpan.
5. Kalender (bagian 6.2): toolbar satu baris 3 zona (Layer | Rentang, navigasi tanggal dengan pemilih, aksi ikon +
   menu "Salin & template" + "Tampilan" + tombol utama), default tampilan Hari layer Actual, grid dan header
   hari sesuai angka bagian 6.2, panel samping 280px, empty state donut, teks bantuan pindah ke tooltip.
6. Tasks, PARA, Resources, Sampah, kerangka Dashboard (bagian 6.4-6.5): toolbar, baris/tabel/kanban sesuai spesifikasi.
7. Perbaiki seluruh 13 cacat di UI_SPEC.md bagian 1 dan beri bukti per butir.
Gerbang visual (bagian 11): buat `npm run ui:shots` (Playwright; semua route; 1024x768 dan 1280x800; terang dan
gelap; data contoh; hasil ke docs/ui-shots/) dan test otomatis: tanpa scroll horizontal halaman, tanpa galat konsol,
target klik >= 32px, tanpa teks "NaN"/"undefined", durasi tanpa desimal. LIHAT tangkapan layarnya, bandingkan dengan
UI_SPEC.md dan docs/mockups/calendar.html, perbaiki selisih sampai bersih. Laporkan daftar centang bagian 12 per
halaman (lulus/tidak per butir) dan lokasi tangkapan layar.

GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan npm run ui:shots untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 8: Habits dan activity_log

Prasyarat: Prompt 4 dan Prompt 7 selesai (tag; komponen dan gaya dasar).

```
Ruang lingkup: Fase 1 langkah 4, bagian HABITS (/habits).
- Tabel habits, habit_tags, habit_logs, activity_log (5.4, delapan jenis aktivitas termasuk app_open). Seed 10 habit.
- CRUD habit. Di form habit: bagian "Tautkan tag" untuk memilih tag yang ada ATAU membuat tag baru (FR-39).
- Aturan penyelesaian (5.4): number/duration selesai bila value >= target SAAT INI; completed tidak disimpan;
  mengubah target menghitung ulang hari lampau. Tipe check menyimpan completed.
- Nilai OTOMATIS habit durasi = menit Actual per tag tertaut (4.2), nilai manual mengalahkan otomatis.
- Progress bar harian = selesai / habit yang berlaku hari itu (10 berlaku, 6 selesai = 60%).
- Tampilan Hari ini, Mingguan, Heatmap. Habit Journal otomatis dari entri jurnal (terhubung setelah Prompt 9).
- Catat aktivitas ke activity_log pada setiap aksi bermakna dan saat aplikasi dibuka.
Test: progres 60%, hitung ulang saat target diubah, hari tidak berlaku diabaikan, nilai otomatis dari tag.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 9: Daily Journal

Prasyarat: Prompt 8 selesai.

```
Ruang lingkup: Fase 1 langkah 4, bagian JOURNAL (/journal).
- Tabel journal_templates, journal_entries, reviews (5.5). Seed 10 mood + skor (Angry 1, Sad 1, Anxious 2,
  Stressed 2, Low Energy 2, Normal 3, Calm 4, Motivated 4, Happy 5, Excited 5) di settings.mood_scores.
- Satu entri per tanggal. Mood (selalu ada, tidak dapat dihapus) + section template + editor TipTap (Markdown)
  + autosave dengan indikator "Tersimpan". Gambar lokal diperbolehkan.
- Template (Settings -> Jurnal): tambah section bertipe teks/daftar/checklist; section bawaan boleh dihapus
  dan diurutkan ulang (FR-50).
- Panel ringkasan otomatis (baca saja). Review mingguan/bulanan (draf otomatis akhir periode, minggu mulai
  Senin). Pencarian FTS. Sampah.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 10: Expenses

Prasyarat: Prompt 1 selesai (independen dari yang lain).

```
Ruang lingkup: Fase 1 langkah 4, bagian EXPENSES (/expenses).
- Tabel expense_categories, budgets, transactions (is_auto_reserved, auto_reserved_for_month),
  transaction_categories, auto_reserved_log (5.6). Seed 16 kategori.
- Flow Income/Outcome/Reserved; multi-kategori dengan satu primer. Tabel + tampilan Overview/Income/Outcome/
  Reserved/Kalender, filter, urut, tambah cepat. Upload bukti lokal (maks 10 MB, sanitize nama file Windows,
  cegah path traversal).
- Budget (FR-57): per kategori, default + override bulan; ubah di Expenses = bulan itu saja; ubah default di
  Settings = bulan berjalan dan berikutnya (override bulan berjalan tetap); tabel budget per bulan di Settings.
  Terpakai = Outcome + Reserved kategori. Tanpa carry-over, tanpa budget total. Indikator >=80% kuning, >=100% merah.
  Donut hanya Outcome.
- Kunci bulan lampau (FR-91, MONTH_LOCKED): tambah/hapus/pulihkan/ubah tanggal ke-atau-dari bulan lampau dan
  ubah budget bulan lampau ditolak.
- Reserved otomatis (FR-92): job tanggal 1 atau saat aplikasi dibuka pertama kali sesudahnya; satu per bulan
  terlewat; dilewati bila <= 0; dihapus pengguna = tidak dibuat ulang; hitung ulang selama belum diubah pengguna.
- Sampah untuk transaksi.
Test: kasus "Expenses" di ACCEPTANCE_TESTS.md dan bagian finance di expected-stats.json.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 11: Importer data contoh

Prasyarat: Prompt 2, 5, 8, 9, 10 selesai.

```
Ruang lingkup: skrip `npm run seed:sample`.
- Baca sample-data/sample-data.json (lihat sample-data/README.md) dan masukkan ke database lewat transaksi.
  Tolak berkas bila meta.rules_version bukan 3. Petakan ID contoh ke ULID baru; tandai baris sebagai sample.
- Idempoten dan punya opsi `--reset-sample` yang HANYA menghapus data bertanda sample.
- Konfirmasi di terminal sebelum menulis; tolak berjalan bila database memuat data nyata kecuali `--force`.
Test: impor dua kali = jumlah baris sama; reset tidak menyentuh data non-sample; jumlah blok per layer cocok
dengan sample-data/README.md.
```

---

## Prompt 12: Layanan analytics

Prasyarat: Prompt 11 selesai.

```
Ruang lingkup: Fase 1 langkah 5, bagian LAYANAN ANALYTICS (services/analytics).
- Implementasikan 4.2 dan 4.6 persis (penjumlahan per tag/kategori/total/terbuang, skor pemanfaatan, Plan vs
  Actual metrik (a)-(e), rata-rata mingguan/bulanan tanpa hari tanpa Plan). Semua statistik memakai Actual dan
  hanya hari yang sudah berakhir (terbaru = kemarin). Padanan di Next.js (src/lib/time/aggregate.ts) untuk
  ringkasan Dashboard agar hidup tanpa Python; test paritas terhadap sample-data/expected-stats.json.
- Endpoint requirements.md Bagian 9 (termasuk plan-vs-actual), zona waktu dengan tzdata.
- Insight teks berbasis aturan (perubahan > 20% dibanding periode sebelumnya). Korelasi hanya bila n >= 7.
- Habit otomatis dari tag (FR-39/FR-40).
- Pytest untuk semua endpoint dengan sample-data; sertakan blok lintas tengah malam dan hari ini dikecualikan.
```

---

## Prompt 13: Dashboard dan streak

Prasyarat: Prompt 12 selesai.

```
Ruang lingkup: Fase 1 langkah 5, bagian DASHBOARD dan STREAK.
- Dashboard (/) sesuai FR-24 dan WIREFRAMES.md bagian 1. Widget dapat ditampilkan/disembunyikan. Muat < 1 detik
  pada data 1 tahun. Time map hari ini, panel kalender, dan warna aturan hari ini bersifat hidup sampai sekarang.
- Streak (FR-44 s.d. FR-47): aturan default aktivitas apa pun (termasuk app_open); preset dengan enam jenis
  kondisi, gerbang AND/OR, nama dapat diganti, paling banyak satu aktif, perubahan berlaku sejak saat itu;
  mesin status: terputus sementara, pemulihan sampai 24.00 hari berikutnya (10 -> 11), gagal = 0 dengan rekor
  terbaik tersimpan. Tampilkan jumlah, status, rekor, hitung mundur pemulihan.
- Unit test mesin status dengan jam yang dapat disuntik: semua kasus bagian "Streak" di ACCEPTANCE_TESTS.md.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 14: Insights UI

Prasyarat: Prompt 12 selesai.

```
Ruang lingkup: Fase 1 langkah 5, bagian INSIGHTS (/insights) sesuai WIREFRAMES.md bagian 6.
- Filter rentang: Kemarin, 7 hari (default), 30 hari, Bulan ini, Kustom; bandingkan periode sebelumnya.
  Hari ini tidak pernah ikut.
- Distribusi tag/kategori, tren harian, pemanfaatan, heatmap, kepatuhan aturan waktu, korelasi (termasuk
  pasangan kustom), insight teks, Plan vs Actual (harian, mingguan, bulanan; kategori Netral berlabel "Netral"
  tanpa status), statistik keuangan (donut Outcome hover, tren pemasukan vs pengeluaran).
- Status layanan analitik tidak aktif dengan tombol coba lagi. Ekspor CSV/PNG.
Aksesibilitas: tooltip hover, teks alternatif, kontras AA di tema gelap/terang.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt 15: Penutup Fase 1

Prasyarat: Prompt 1-14 selesai.

```
Ruang lingkup: Fase 1 langkah 6 (penutup).
- Backup harian (VACUUM INTO / API backup), retensi 14, tombol Backup sekarang dan Pulihkan (dengan backup
  otomatis sebelum pemulihan). Pakai folder dari prompt awal; bila kosong, tanyakan sekali.
- Export CSV/JSON/Markdown/ZIP dan impor JSON.
- Shortcut lengkap + kustomisasi di Settings dengan deteksi bentrok (FR-85). Pencarian global (FR-86).
- Halaman Sampah final dan notifikasi toast. Notebook awal: satu koneksi SQLite read-only dan satu analisis dasar.
- E2E Playwright untuk alur utama (requirements.md Bagian 10) dan audit akhir README untuk Windows.
Laporkan juga: hasil seluruh kasus ACCEPTANCE_TESTS.md dan paritas expected-stats.json.
GERBANG VISUAL (wajib, UI_SPEC.md bagian 11-12): pakai komponen dasar dan fungsi format dari Prompt 7,
dilarang gaya ad-hoc. Jalankan `npm run ui:shots` untuk halaman yang kamu buat/ubah (1024 dan 1280,
terang dan gelap), LIHAT tangkapan layarnya, bandingkan dengan UI_SPEC.md, perbaiki selisih, lalu
laporkan daftar centang bagian 12 per butir beserta lokasi tangkapan layar. Tanpa itu tugas belum selesai.
```

---

## Prompt Audit Akhir (opsional, setelah Prompt 15)

```
Audit kepatuhan: untuk setiap FR di requirements.md dan setiap kasus di ACCEPTANCE_TESTS.md, laporkan
(1) status terimplementasi/test hijau, (2) bagian yang menyimpang dan alasannya. Jangan mengubah perilaku
produk; hanya perbaiki bug yang membuat kasus gagal. Jangan mengerjakan item FUTURE_CHANGES.md.
```
