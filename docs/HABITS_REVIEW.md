# Prompt 8 — Habits dan activity_log

Status: **selesai untuk ruang lingkup Prompt 8**, 3 Desember 2026. Prompt 9 belum dimulai. Ini tidak menutup utang redesign Prompt 7 yang tercatat di `UI_REVIEW.md`.

## Cakupan dan penerimaan

- Migrasi maju 0004: habits, habit_tags, habit_logs, activity_log; seed 10 habit satu kali dan idempoten. Database pribadi belum dimigrasikan; aktivasi memakai `npm run db:migrate` dengan backup otomatis ke `Backups`.
- CRUD nama/tipe/target/satuan/jadwal/area/urutan, arsip dan pulihkan; hapus dikonfirmasi. Pilih tag yang ada atau buat tag dengan kategori dalam transaksi habit.
- HB-01: 6/10 = 60%. HB-02: hari tidak berlaku dikeluarkan dari pembagi. HB-03: target saat ini menghitung ulang sejarah tanpa menyimpan completed angka/durasi. HB-04: menit Actual tag dijumlahkan, manual termasuk nol menggantikan otomatis; reset memulihkan otomatis. HB-05: penghubung domain Journal diuji, pemasangan ke entri jurnal secara eksplisit menunggu Prompt 9.
- Hari ini, Mingguan sesuai week_start, Heatmap 28 hari per habit dan gabungan. Pengambilan ulang berkala memperbarui hari/nilai ketika aplikasi tetap terbuka.
- Activity log memakai waktu aksi lokal: app_open, time_block, timer, task_done, habit_log, resource_change dipanggil oleh modul yang tersedia. journal_save/transaction_add sudah termasuk kontrak delapan jenis dan menunggu modul jurnal/transaksi. Penolakan transaksi tidak meninggalkan aktivitas; task completed berulang tidak membuat task_done tambahan.
- Pilihan paling sederhana yang didokumentasikan: jadwal/arsip berlaku pada seluruh tanggal saat dibaca; tidak ada versi riwayat jadwal. Nilai otomatis dihitung langsung dari Actual, bukan snapshot log otomatis.

## Hasil verifikasi

- `npm test`: 140 Vitest, 3 pytest, TypeScript, ESLint, 19 E2E lulus. Satu regresi tambahan (angka tidak boleh mengambil menit tag) ditambahkan setelahnya; `npm run test:unit` terakhir **141/141 lulus**.
- `npm run ui:shots`: **68/68 lulus**, termasuk loading Habits di dua lebar, state kosong/gagal, validasi form, Settings, serta tiga tampilan berisi fixture progres 60%.
- `npm run build`: lulus sesudah suite visual, tanpa mengubah data pribadi.
- E2E arsip/pulihkan/hapus, batal hapus, target, catatan manual dan tag inline lulus. Unit tambahan meliputi multi-tag, tengah malam, batas sekarang, week_start lintas tahun, cascade, seed, dan aktivitas lintas layanan.
- Warning yang bukan baru dari Habits: React script tag pada pengujian rute tidak ditemukan; deprecation anyio dari Python. Tidak mengklaim seluruh konsol aplikasi bersih.

## Gerbang UI_SPEC §12

Halaman yang dinilai: `/habits` dan Settings → Habit. Empat kombinasi 1024×768/1280×800 × terang/gelap diperiksa lewat contact sheet; detail Heatmap terang 1024, tabel gelap 1024, form gelap 1280, dan Settings terang 1024 juga dibuka ukuran penuh. Screenshot menunggu data selesai, bukan skeleton. Form panjang menggulir di dalam dialog agar semua kolom dan aksi tetap terjangkau.

| Butir §12 | Hasil / bukti |
|---|---|
| Satu judul halaman di header | Sesuai; heading kartu hanya konteks tanggal/tampilan |
| Padding 24/32; tanpa scroll horizontal halaman | Sesuai pada dua lebar; test mengukur lebar dokumen; tabel punya wadah scroll sendiri |
| Toolbar satu baris, ≤3 kelompok, satu utama | Sesuai; pencarian, pilihan tampilan/tanggal, Tambah habit; navigasi tanggal di menu; tombol ikon mendapat title/aria-label dari Button |
| Kontrol diberi gaya | Input/select/checkbox memakai aturan bersama; DatePicker bersama, bukan date browser polos |
| Format | formatDate/formatDuration dan Intl id-ID untuk angka, tidak ada uang di modul ini |
| Struktur daftar, menu, konfirmasi hapus | ListRow, Menu, DeleteButton bersama; batal dan hapus diuji E2E |
| Selected dan kontras | Selected memakai token --selected; teks --text/--text-muted pada surface/selected terang dan gelap; angka heatmap tetap terlihat selain warna |
| Empty state | Kosong dan gagal punya pesan/aksi; screenshot keduanya di empat kombinasi |
| Simpan/toast | Form CRUD memakai Simpan; log/check/reset/arsip langsung memakai toast tanpa Simpan tambahan |
| Jarak dan tipografi | Komponen grid/form/card memakai skala bersama; label dan angka ≥12px, bobot 400/500/600 |
| Fokus dan ikon | Fokus terlihat dari CSS bersama; Radix Dialog, Escape, input invalid dijelaskan; aria-label tombol ikon tersedia |
| Gerak/hover | Tidak menambah transition all; mewarisi Button active .97 dan hover media query bersama. Audit CSS lama di luar modul tetap utang Prompt 7 |
| Layout shift | Loading Habits API 600ms lulus dua lebar; skeleton dipesan, angka progres stabil. Ini bukan jaminan CLS semua halaman/semua data |
| Screenshot diperiksa | Contact sheet dan detail di atas; seluruh matriks state tersedia di direktori berikut |

## Bukti visual

`docs/ui-shots/habits-contact.png` — ringkasan matriks yang diperiksa.

`docs/ui-shots/habits-{today,week,heatmap,form,settings,empty,error}-{light,dark}-{1024,1280}.png` — 28 screenshot state terbaru. `habits-{light,dark}-{1024,1280}.png` adalah screenshot halaman dari suite utama.

## Batas berikutnya

Prompt 9 memasang penyelesaian Journal dari entri nyata dan event journal_save. Modul transaksi memasang transaction_add. Streak bukan ruang lingkup Prompt 8. Tidak ada migrasi data pribadi, commit atau push yang dilakukan dalam penuntasan ini.
