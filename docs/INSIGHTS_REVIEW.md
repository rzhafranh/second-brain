# Prompt 14 — Insights: implementasi tersedia, belum tuntas

## Cakupan dan verifikasi

`/insights` menyediakan rentang hari lengkap (default 7 hari), perbandingan periode, distribusi, tren, utilization, heatmap, aturan waktu, korelasi, insight teks, Plan vs Actual, keuangan, CSV dan PNG. Settings → Korelasi menyimpan pasangan melalui Next.js; Python tetap read-only.

- `npm test`: **191 Vitest, 28 pytest, 30 E2E**, TypeScript dan ESLint lulus.
- `npm run build`: lulus, dijalankan sesudah test.
- `npm run ui:shots -- tests/ui/insights.spec.ts`: **6 lulus**, termasuk CLS nol pada 1024 dan 1280 dengan analytics ditunda 600ms.
- E2E Insights memakai respons analytics terkontrol: filter, compare, label Netral, simpan pasangan/Settings, download CSV/PNG, dan offline/retry. Angka engine diuji terpisah oleh suite analytics Python; ini **bukan** pengujian browser menyeluruh terhadap FastAPI nyata.
- Tidak ada migrasi baru. Tidak memigrasikan atau mengimpor database pribadi; test/build menggunakan database terisolasi. `data/`, upload pribadi dan `Backups` dipertahankan.

## Bukti screenshot

Matriks dibuat untuk setiap kombinasi `{light,dark}` × `{1024,1280}`:

- `docs/ui-shots/insights-{light|dark}-{1024|1280}.png`
- `docs/ui-shots/insights-pair-{light|dark}-{1024|1280}.png`
- `docs/ui-shots/correlations-settings-{light|dark}-{1024|1280}.png`

Empat screenshot halaman Insights telah dibuka dan diperiksa setelah perbaikan header heatmap/legend. Dialog dark 1280 serta Settings light 1280/dark 1024 juga dibuka. **Belum seluruh screenshot dialog/Settings ditinjau setelah perubahan terakhir.** Bukti belum mencakup semua pilihan PVA, custom date dan hover finance.

## UI_SPEC §12 — per butir

| Butir | Status | Bukti / batas |
| --- | --- | --- |
| Satu judul di header | Lulus | Empat screenshot Insights; tidak ada judul halaman duplikat dalam konten. |
| Padding 24/32, tidak menyentuh tepi, tidak ada overflow halaman | Lulus | Matriks dua lebar; assertion scrollWidth. Heatmap scroll di kontainernya. |
| Toolbar satu baris, maksimal tiga kelompok, aksi ikon bertooltip | Belum lulus penuh | Tiga zona dan menu opsi tersedia, tetapi petunjuk hari lengkap masih berada di bawah toolbar, bukan tooltip. |
| Kontrol browser diberi gaya | Lulus | Select, DatePicker dan switch memakai komponen bersama. |
| Durasi, uang, tanggal memakai formatter | Lulus | `formatDuration`, `formatRupiah`, `formatDate`, `formatClock`; koefisien/persen dibatasi presisinya. |
| Baris bersama, aksi sekunder menu ⋯, konfirmasi destruktif | Belum lulus penuh | ListRow/Table dan ConfirmDelete dipakai, tetapi Hapus pasangan masih tombol langsung, bukan menu ⋯. |
| Selected token dan AA dua tema | Belum lulus penuh | Selected memakai komponen bersama; legend diperbaiki agar memakai warna teks. Belum ada pengukuran rasio kontras menyeluruh. |
| Empty state semua daftar/grafik | Belum lulus penuh | Banyak empty state tersedia; PVA hari tanpa Plan dapat tetap menampilkan detail kosong, perlu penyaringan/empty state lebih spesifik. |
| Pengaturan langsung tanpa Simpan, ada toast | Lulus | Filter langsung berlaku; Simpan hanya untuk formulir pasangan baru. Toast hasil simpan tersedia. |
| Skala jarak, teks ≥12, bobot 400/500/600 | Belum lulus penuh | Struktur shared dipakai; semua label SVG dan computed styles belum diaudit otomatis. |
| Fokus terlihat dan aria-label ikon | Belum lulus penuh | Kontrol bersama dan alternatif tabel tersedia; audit keyboard scatter/donut serta ukuran seluruh target belum selesai. |
| Aturan transisi/active/keyboard/hover | Belum lulus penuh | Animasi chart dinonaktifkan; kontrol bersama dipakai. Audit computed styles seluruh subtree belum selesai. |
| Tidak ada layout shift, skeleton/angka/label stabil | Lulus pada skenario diuji | Dua slow-network test CLS=0; kartu/grafik dan label rentang dicadangkan. State lainnya belum diukur. |
| Semua screenshot dua lebar/tema diperiksa | Belum lulus penuh | Empat halaman Insights dilihat, tetapi seluruh varian dialog/Settings belum dilihat dan state detail belum diambil. |

## Sisa sebelum menyatakan Prompt 14 selesai

1. Ganti palet indeks chart generik dengan warna tag/kategori dari katalog sesuai UI_SPEC §6.7; audit AA teks dan kontras grafik di dua tema.
2. Tampilkan total terlacak dalam kartu utilization (FR-29), bukan hanya dalam data/ekspor. Penyebut utilization sudah berasal dari analytics.
3. Perbaiki empty-state PVA tanpa Plan dan status bila persen tidak terdefinisi; jangan menganggap tidak ada data sebagai gagal. Tambah cakupan harian/mingguan/bulanan dengan data nyata dan kategori Netral.
4. Lengkapi perbandingan tren harian (respons sebelumnya tersedia, grafik belum menampilkannya); distribusi perlu union item saat suatu kategori hanya ada di periode sebelumnya. Rata-rata PVA saat tidak ada skor valid harus `—`, bukan 0%.
5. Uji browser dengan FastAPI nyata dan fixture terisolasi, termasuk setelah penyimpanan pasangan. Saat ini E2E browser memakai mock analytics; validasi response schema runtime nyata belum diuji end-to-end.
6. PNG saat ini merender SVG grafik Recharts, **tidak mencakup heatmap HTML, kartu metrik, atau tabel PVA**. Tentukan cakupan ekspor per chart dan tambah ekspor heatmap serta tes konten berkas (sekarang tes nama download).
7. Pindahkan bantuan di bawah toolbar ke tooltip, aksi Hapus pasangan ke menu, dan lengkapi audit target ≥32px, keyboard, screenshot expanded PVA/hover/custom/offline serta Settings CLS.
8. Tinjau dan rapikan komponen Insights yang saat ini padat; pisahkan kartu/domain view-model tanpa mengubah kontrak analytics.

Prompt 13 tetap belum lengkap sebagaimana `docs/DASHBOARD_REVIEW.md`. Tidak melanjutkan ekspansi Prompt 7/9/10.
