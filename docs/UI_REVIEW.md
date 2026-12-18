# Prompt 7 — pemeriksaan sementara (belum lulus desain final)

UI_SPEC.md dibaca seluruhnya (bagian 0–12). Referensi mockup tersedia sebagai `Inputs/calendar.html`, bukan `docs/mockups/calendar.html`.

## Status verifikasi

### Pembaruan sesi lanjutan

- Verifikasi terbaru: `npm test` lulus (126 Vitest, 3 pytest, TypeScript, ESLint, 18 E2E). Suite visual lengkap pertama menghasilkan **60/62 lulus**: dua kegagalan 1024px mengungkap overlay z-index 90 menutupi laci z-index 80. CSS diperbaiki menjadi 91 dan aturan panel fixed lama dihapus. Pengulangan terarah `states.spec.ts`: **4/4 lulus**, termasuk focus trap, Escape, tombol Tutup dan fokus kembali ke pemicu. **Belum ada pengulangan 62/62 lengkap setelah koreksi CSS ini.** Build produksi terbaru lulus.
- Screenshot laci terbaru terang/gelap 1024 dilihat setelah koreksi. Tombol tutup dan konten tampil jelas; teks ringkasan masih mengandung keterangan tahap lama dan perlu diperbarui pada penyelesaian final.
- Teks kontrol bersama dipindahkan ke i18n; laci ringkasan kini memakai Radix Dialog. Catatan kekurangan focus trap di baseline bawah sudah diperbaiki.

- Setelah penambahan tombol ringkasan layar kecil: suite 58/58 kembali lulus. Ditambahkan pula empat test `states.spec.ts` (terang/gelap × dua lebar), seluruhnya lulus, menghasilkan 12 screenshot tab Settings dan dua screenshot laci. Laci bisa ditutup dengan tombol pemicu atau Escape; belum menggunakan dialog/focus trap sehingga perlu penyempurnaan aksesibilitas.
- Screenshot state yang dilihat: settings-catalog-dark-1024, settings-rules-light-1280, calendar-drawer-light-1024. Temuan nyata: lencana tidur masih bertuliskan aksi "Jadikan tag tidur", deskripsi kartu bukan kalimat, aturan kosong terlalu generik. Jangan menandai butir terkait lulus.
- Build produksi diulang setelah perubahan ResourceTypes/nama baris dan lulus; penambahan laci sesudahnya belum dibuild ulang.

- `npm test` terakhir: **126 Vitest, 3 pytest, 18 Playwright lulus**, TypeScript dan ESLint lulus. Locator diperbarui untuk popover tanggal, menu tema, navigasi Settings, menu Resources/PARA/Sampah, serta dialog hapus task/resource; assertion domain dipertahankan.
- `npm run ui:shots` terakhir: **58/58 lulus** (44 screenshot + 14 test jaringan lambat 600ms per API). Target klik >=32px untuk elemen yang dirender, overflow halaman, galat konsol dan format durasi diperiksa. Layout shift terukur nol pada tujuh route utama × dua lebar, **dengan fixture awal kosong**; belum memadai untuk membuktikan seluruh keadaan berisi data.
- `npm run build` lulus sebelum perubahan terakhir pada PARA/Resources. Perlu diulang setelah seluruh perombakan final.
- Fixture screenshot kini menambah task, project, resource dan item Sampah melalui API pada SQLite sementara. Calendar masih membuka hari berjalan kosong, bukan tanggal fixture golden.
- Screenshot tambahan yang benar-benar dilihat: calendar-light-1024, settings-dark-1280, resources-dark-1024, para-light-1024, tasks-dark-1280, trash-dark-1024, dashboard-light-1280. **Belum seluruh 44 gambar ditinjau.**
- Perbaikan terbaru sesudah screenshot: nama baris rata kiri, hapus tipe Resource menggunakan dialog bersama. Screenshot perlu diambil ulang.
- `next/font/local` dengan Inter lokal menghilangkan pergeseran akibat font; path font diverifikasi melalui test setelah koreksi path monorepo. Pengelola tipe Resource dipindahkan dari halaman daftar ke tab Settings yang sudah tersedia.
- Form tanggal Tasks, PARA, Resources dan blok sekarang menggunakan DatePicker. Dialog hapus task/resource/PARA/Sampah/tipe Resource ditambahkan; checklist dan konfirmasi inline blok masih perlu konsistensi akhir.

Catatan di bawah adalah baseline sesi sebelumnya; bukan hasil test terbaru.

- `npm run ui:shots`: 44 test awal lulus, screenshot 11 route × 2 tema × 2 lebar di `docs/ui-shots/`.
- Screenshot awal yang dilihat: calendar-dark-1024, calendar-light-1280, settings-dark-1280, resources-light-1024.
- Screenshot tersebut **belum bukti kelulusan final**: toolbar kalender bertabrakan pada 1024, Resources membungkus; perbaikan berikutnya belum diambil ulang. Fixture hanya memuat data waktu, belum task/resource. Belum ada pemeriksaan target klik atau layout shift jaringan lambat.
- `npm test`: 126 Vitest, 3 pytest, TypeScript dan ESLint lulus; 4/18 Playwright lulus, 14 gagal. Sebagian locator mengasumsikan kontrol lama yang dilarang spesifikasi (date input, select tema, Simpan slider, sidebar 240px), sebagian perlu perbaikan UI. Tidak boleh menyebut suite hijau.
- Build setelah perubahan Prompt 7 belum dijalankan.

## Bagian 12 — status setiap halaman

Angka merujuk urutan 14 butir bagian 12. `P` = parsial/belum diverifikasi, `B` = belum lulus. Belum ada butir yang dinyatakan lulus tanpa pemeriksaan akhir di dua tema/lebar.

| Halaman | 1 Judul | 2 Padding | 3 Toolbar | 4 Kontrol | 5 Format | 6 Baris/hapus | 7 Selected/AA | 8 Kosong | 9 Autosave | 10 Skala | 11 Fokus | 12 Gerak | 13 Shift | 14 Shots |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Kalender | P | P | B | B | P | B | P | P | P | B | P | B | B | B |
| Settings | P | P | P | P | P | P | P | P | P | B | P | B | B | B |
| Tasks | P | P | P | B | P | B | P | P | P | B | P | B | B | B |
| PARA | P | P | B | B | B | B | P | B | P | B | P | B | B | B |
| Resources | P | P | P | B | B | B | P | P | P | B | P | B | B | B |
| Sampah | P | P | B | P | B | B | P | B | P | B | P | B | B | B |
| Dashboard kerangka | P | P | P | P | P | P | P | P | P | B | P | B | B | B |

## Sisa wajib

1. Selesaikan penggantian kontrol tanggal seluruh formulir menjadi DatePicker, format tanggal/durasi PARA/Resources/Sampah/block-form.
2. Migrasikan semua halaman ke komponen bersama, hapus aturan CSS lama yang bertentangan (bukan sekadar override). Tambahkan konfirmasi Radix pada semua hapus, toast, tooltip 300ms, switch, skeleton dan empty state konsisten.
3. Kalender: selesaikan toolbar 1024, task panel dan ringkasan 280px/laci di bawah 1100; label jam dan target blok pendek/resize, format aksesibilitas. Tampilan awal Hari/Actual dipertahankan.
4. Settings: label Tidur (bukan Jadikan tag tidur), deskripsi kartu, dialog editor, footer Batal/Simpan, navigasi semua tab tanpa menambah fitur fase mendatang.
5. Adaptasikan test browser ke kontrol yang diminta spesifikasi tanpa mengurangi assertion domain: pemilih tanggal popover, menu tema, autosave debounce, tab Settings/menu ⋯, menu tampilan Resources. Perbaiki label menu task yang duplikat dengan judul.
6. Tambah fixture task/resource/PARA/trash terisolasi, route catatan resource serta keadaan tab/form/menu, target klik >=32, console, layout shift jaringan lambat dan dua lebar; ambil ulang dan lihat semua screenshot.
7. Jalankan npm test dan build, lalu revisi tabel bagian 12 serta bukti cacat 1–13 dengan hasil sebenarnya.

Tidak ada perubahan skema, migrasi, API atau domain yang dibuat untuk Prompt 7. Database pribadi tidak disentuh. Implementasi masih **belum selesai**, jangan lanjut ke prompt berikutnya sebelum gerbang final hijau.
