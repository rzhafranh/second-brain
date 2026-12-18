# Prompt 13 — Dashboard dan streak

## Owner follow-up: layout editor (4 December 2026)

- Dashboard half-width cards now stack independently within alternating left/right columns, with 16px gaps measured by ResizeObserver. Full-width cards clear both stacks. Narrow screens use a single column. PARA half-width metrics use 2×2; full-width retains four columns.
- Settings → Dashboard uses dashed preview cards only (not editable live widget content), native desktop drag/drop onto another card to reorder, top-right menus for visibility/full/half and keyboard-accessible earlier/later actions. Hidden cards remain in settings for restoration, but are omitted from the live dashboard.
- Layout persists as validated `dashboard_layout` JSON in existing settings, transactionally with visibility. Exactly eight unique known widgets required. Legacy visibility-only updates retain layout; missing/invalid stored layouts use defaults. No migration or personal DB rewrite performed.
- Owner explicitly supersedes fixed ordering/visibility-only FR-25 scope. Default order follows supplied mockup: PARA; Habits/Streak; Journal/Expenses; Tasks/Time; Resources.
- Verification: `npm test` passed 197 Vitest, 29 pytest, 34 E2E, TypeScript and ESLint. New tests cover invalid layouts, persisted widths/order, legacy visibility updates, drag/drop, menu positioning, PARA 2×2 and independent stack gaps. `npm run build` passed.
- `npm run ui:shots -- tests/ui/dashboard.spec.ts`: 4/4 light/dark 1024/1280 passed. Dashboard dark-1280 and settings light-1024 directly inspected. No horizontal overflow/console errors or undersized visible targets in this suite. This focused check does not close the deferred audits listed below; new measured layout has not had slow-network CLS re-audited.

## Implementasi

- Dashboard lokal SQLite: PARA, habit, streak, jurnal, expenses, tasks, resources, dan time map; preferensi tampil/sembunyi tersimpan melalui Settings.
- Streak: enam kondisi, AND/OR, rename, satu preset aktif melalui unique partial index; snapshot aturan dan hasil hari selesai, recovery kalender lokal, injectable clock.
- Migrasi maju-saja `0008_strange_garia.sql` baru diuji pada SQLite sementara. Tidak diterapkan ke database pribadi; uploads dan folder backup pribadi tidak diubah.
- SK-01–SK-14 mempunyai test otomatis di `tests/unit/streak.test.ts`.

## Gerbang visual — sementara, belum dinyatakan selesai

Screenshot diambil ulang sesudah koreksi badge, deduplikasi fixture dan urutan widget dengan `npm run ui:shots -- tests/ui/dashboard.spec.ts tests/ui/loading.spec.ts --grep "Dashboard and streak|slow data / [0-9]"`: 6 test lulus, termasuk slow-network CLS Dashboard pada dua lebar. Matrix screenshot telah diperiksa langsung; state grafik terisi dan seluruh varian pemilih kondisi masih perlu tambahan bukti.

| UI_SPEC §12 | Status sementara | Bukti/catatan |
|---|---|---|
| Satu judul di header | Lulus | Semua halaman memakai app shell; kartu memakai h2 |
| Padding 24/32, tanpa overflow | Lulus pada screenshot awal | Pemeriksaan DOM 1024/1280 |
| Toolbar satu baris, ≤3 kelompok, satu utama | Lulus pada screenshot awal | Dashboard Toolbar; tambah preset satu aksi utama |
| Kontrol bergaya | Perlu verifikasi tambahan | Input/Select bersama; varian multi-checkbox belum difoto |
| Durasi/uang/tanggal lewat formatter | Lulus pada jalur yang diperiksa | formatDuration/formatRupiah/formatDate |
| Struktur baris/menu/konfirmasi | Lulus pada jalur yang diperiksa | ListRow, menu preset; tidak ada hapus preset |
| Selected netral, kontras AA | Perlu audit kontras terukur | Tema terang/gelap diperiksa secara visual |
| Empty state tertulis | Lulus pada screenshot awal | Habit/jurnal/waktu/expenses/task/resources |
| Pengaturan langsung tanpa Simpan, toast | Lulus | Widget dan aktivasi preset langsung; form edit preset eksplisit |
| Skala jarak/tipografi | Perlu audit akhir | Token dan komponen bersama; CSS widget baru perlu review |
| Fokus/aria-label | Lulus pada jalur yang diperiksa | Fokus form terlihat; tes ukuran target |
| Gerak/hover/keyboard | Perlu audit akhir | Menggunakan tombol bersama; tidak menambah transition all |
| Tanpa layout shift | Lulus Dashboard; Settings belum lengkap | Slow-network Dashboard CLS nol di dua lebar; pengukuran tab Settings spesifik belum ditambahkan |
| Matrix screenshot dilihat | Lulus matrix dasar | 16 gambar 1024/1280 terang/gelap; state grafik terisi belum difoto |

Lokasi screenshot (untuk `{theme}` = light/dark, `{width}` = 1024/1280):

- `docs/ui-shots/dashboard-{theme}-{width}.png`
- `docs/ui-shots/streak-settings-{theme}-{width}.png`
- `docs/ui-shots/streak-form-{theme}-{width}.png`
- `docs/ui-shots/dashboard-settings-{theme}-{width}.png`

## Verifikasi yang belum selesai

- Verifikasi selesai: `npm test` 187 Vitest, 28 pytest, 28 E2E, typecheck dan lint lulus; `npm run build` lulus. Warning lama Starlette BlockingPortal dan React script-tag tetap non-blocking.
- Slow-network CLS Settings Streak/Dashboard di dua lebar.
- Data fixture terisi untuk donut, time rules, countdown pemulihan, serta semua kondisi preset.
- Test performa yang ada mengukur snapshot SQL hangat dengan setahun blok/task, bukan waktu muat browser dingin end-to-end. Jangan mengklaim FR-26 menyeluruh berdasarkan pengukuran itu saja.
- Pemicu evaluasi langsung pada setiap mutasi domain belum dihubungkan; saat ini evaluasi terjadi saat app-open maintenance, API streak, dan polling Dashboard. Ini masih selisih dari pemicu lengkap FR-47.
