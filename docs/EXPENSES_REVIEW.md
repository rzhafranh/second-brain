# Expenses — Prompt 10: belum selesai

## Tersedia

- Migrasi 0006, 16 kategori seed, transaksi multi-kategori/primer, Income/Outcome/Reserved, budget default/override, batas bulan lampau, Reserved otomatis catch-up dan opt-out pengguna.
- REST transaksi, kategori, budget dan upload bukti lokal; tabel/Overview/filter/urut/kalender, Settings budget, integrasi Sampah global dan total Outcome pada jurnal.
- Uji penerimaan EX-01–17 saat ini dikelompokkan dalam delapan test; EX-18 memeriksa paritas flow, kategori, budget/source/status dan Reserved fixture. Belum memenuhi instruksi satu kasus penerimaan per test terpisah.

## Hasil sementara

- 158/158 Vitest, 3/3 pytest, TypeScript dan ESLint lulus dalam eksekusi lengkap terakhir.
- E2E Expenses terarah 1/1 lulus: tambah multi-kategori, PDF, budget, ringkasan jurnal, Sampah/pulihkan.
- Visual Expenses 4/4 lulus, menghasilkan 16 screenshot `docs/ui-shots/expenses-{overview,form,calendar,settings}-{light,dark}-{1024,1280}.png`.
- Screenshot overview dark 1280, calendar light 1024, form light/dark 1024 dibaca langsung. Ditemukan donut tertangkap saat animasi, label persentase pada tanpa budget, serta kalender judul panjang; perubahan perbaikan sudah dibuat tetapi screenshot belum diregenerasi setelahnya.
- `npm test` lengkap mencapai 21/22 E2E: Journal gagal karena locator Hapus ambigu setelah test template checklist menambah tombol Hapus lain. Locator diarahkan ke aksi destruktif; rerun berurutan Expenses + Journal Settings + Journal lulus 3/3. Belum rerun seluruh 22 setelah koreksi locator.
- Build produksi lulus setelah memperbaiki ekspor runtime route month-table (Next.js melarang re-export konfigurasi runtime).
- Screenshot diregenerasi sesudah perbaikan donut/budget/kalender: 4/4 test visual lulus. Overview dark 1280 diperiksa ulang: donut sekarang penuh dan kategori tanpa budget tidak memiliki indikator persen palsu. Settings light 1024 juga diperiksa; tidak ada overflow halaman.
- Satu eksekusi typecheck bersamaan dev E2E sebelumnya gagal karena file tipe `.next-test` sedang diganti; pemeriksaan berurutan dalam `npm test` kemudian lulus.

## Sisa penting

- Jalankan ulang functional/type/lint/build dan screenshot setelah edit terakhir; periksa seluruh matriks, bukan hanya empat gambar.
- Tutup lifecycle harian saat aplikasi terus terbuka dan integrasi maintenance global Sampah.
- Perkuat atomisitas cleanup file, audit isi gambar/PDF, uji upload salah tipe/ukuran/path traversal lewat HTTP.
- UI kategori baru tersedia; edit/hapus/urutan melalui API belum punya UI manajemen lengkap.
- Budget autosave belum antre per field; perubahan default/override beruntun dan error recovery perlu diuji.
- Perlu audit kategori Savings tanpa budget, kegagalan request, primary switch, dropdown filter, semua flow, empty/error/loading, tooltip/legend chart (persen/sisa budget), tanggal dan referensi blok waktu.
- Paritas Python finance belum ditambahkan; angka TypeScript diuji dari fixture, belum melalui impor SQLite service lengkap.
- Pisahkan setiap EX menjadi test sendiri; perlu uji zero/positive-again, restore/purge automatic opt-out, batas zona waktu dan bulan yang tidak memiliki transaksi.

## UI_SPEC §12 — status sementara

| Butir | Status |
|---|---|
| Satu judul di header | Lulus pada gambar dibaca |
| Padding 24/32, tanpa overflow halaman | Lulus otomatis pada matriks, tinjauan akhir tertunda |
| Toolbar satu baris, tiga kelompok, satu utama | Lulus pada gambar dibaca |
| Kontrol bergaya | Belum lulus; checkbox native masih perlu konsistensi shared |
| Format durasi/uang/tanggal bersama | Digunakan; audit seluruh state tertunda |
| Baris/menu/hapus konfirmasi | Digunakan; label jenis Sampah belum lengkap |
| Selected/kontras AA | Belum diaudit lengkap |
| Empty state daftar/grafik | Ada; seluruh state belum diuji |
| Settings langsung berlaku, toast | Ada; race/error recovery tertunda |
| Skala jarak/font | Belum diaudit lengkap |
| Fokus/aria-label | Shared controls digunakan; audit keyboard tertunda |
| Gerak/hover/reduced-motion | Donut tanpa animasi; audit lengkap tertunda |
| Layout shift/skeleton/angka | Belum ada pengujian slow-data Expenses |
| Screenshot kedua ukuran/tema diperiksa | Belum; 16 file dibuat, hanya sebagian diperiksa |

Prompt 7 dan Prompt 9 tetap berstatus belum selesai. Tidak ada migrasi pada database pribadi.
