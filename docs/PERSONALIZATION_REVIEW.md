# Bantuan, mood dan bahasa — review

Implementasi: bantuan kontekstual seluruh halaman navigasi, katalog mood yang dapat ditambah/diubah/dikeluarkan dari pilihan, warna berdasarkan skor 1–5, dan pilihan bahasa id/en. Tidak ada migrasi baru. Nama mood lama diperbarui transaksional saat rename; remove mempertahankan skor sejarah. Nama yang sudah dikeluarkan dapat diaktifkan kembali melalui Tambah. Warna bukan satu-satunya penanda: nama dan skor tetap tertulis.

Verifikasi: npm test lulus (195 Vitest, 28 pytest, 32 E2E, typecheck/lint); npm run build lulus. npm run ui:shots -- tests/ui/personalization.spec.ts lulus 4/4. Screenshot empat state pada 1024x768/1280x800 dan light/dark telah dilihat melalui contact sheet setelah perbaikan tombol Tambah mood dan label kolom. Lokasi: docs/ui-shots/{help,moods,mood-picker,language}-{light|dark}-{1024|1280}.png; contact sheet: {help,moods,mood-picker,language}-review.png.

## UI_SPEC §12

| Butir | Status | Bukti/batas |
|---|---|---|
| Satu judul halaman di header | Lulus | Empat matriks; judul popup merupakan judul bantuan. |
| Padding dan tanpa overflow halaman | Lulus pada state diuji | Shared shell/card; assertion scrollWidth pada akhir skenario. |
| Toolbar satu baris/maksimal tiga kelompok/aksi ikon | Lulus perubahan ini | Bantuan ikon 32px di kelompok header sebelum timer; toolbar halaman tidak ditambah. |
| Kontrol browser bergaya | Lulus | Shared Input/Select/Menu; color input bergaya shared. |
| Format tanggal/durasi/uang | Lulus perubahan ini | Tidak menambah format baru; skor integer 1–5. |
| Baris shared/menu sekunder/konfirmasi hapus | Lulus | ListRow, Menu dan ConfirmDelete untuk mood. |
| Selected token dan AA dua tema | Sebagian terverifikasi | Kontrol shared; dot memakai warna permintaan dan nama/skor sebagai penanda. Belum ada audit rasio AA terukur seluruh halaman. |
| Empty state | Lulus perubahan ini | Loading/error/retry; katalog mempertahankan minimal satu mood aktif. |
| Pengaturan langsung tanpa Simpan terpisah | Lulus | Bahasa/warna langsung; Simpan hanya formulir tambah/edit mood. Toast mood tersedia; bahasa memuat ulang langsung. |
| Skala jarak/font | Lulus visual perubahan ini | Shared tokens, 8/12/16px; diperiksa matriks. |
| Fokus keyboard/aria-label | Lulus pada kontrol baru | Radix popup, Escape, tombol berlabel dan dot dekoratif. Belum audit otomatis seluruh target lama. |
| Transisi/hover/keyboard | Lulus perubahan ini | Komponen shared tanpa animasi baru. |
| Layout shift | Belum diukur khusus | Popup memakai portal tanpa mendorong konten; belum menambah CLS slow-network khusus pengaturan mood/bahasa. |
| Screenshot dua lebar/tema dilihat | Lulus | 16 screenshot dan empat contact sheet di lokasi di atas. |

## Batas bahasa

Katalog UI id/en lengkap dan parameter interpolasinya diuji. Terjemahan tidak mengubah isi database, template journal, nama tag/mood, teks insight Python atau pesan error server literal. Format tanggal/durasi/uang bersama masih mengikuti konvensi Indonesia. Ini merupakan batas lokalisisasi yang masih ada, bukan klaim bahwa seluruh konten dinamis sudah berbahasa Inggris.
