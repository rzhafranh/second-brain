# Instruksi agent

Baca seluruh `Inputs/AGENTS.md` dan `Inputs/requirements_1.md` (v3 FINAL). Instruksi produk dan Windows di sana tetap berlaku. Implementasi berada di root ini; input asli jangan ditimpa. Status: **Prompt 1–3 (fondasi, domain waktu, database/API, UI kalender)**. Jangan membangun fitur selanjutnya tanpa ruang lingkup baru. Tidak ada subagent yang diperlukan.

## Perintah

Aktivasi pribadi 4 Desember 2026: database `data/app.db` kini sampai 0008 (9 migrasi), backup resmi `Backups/before-migration-1796345685956.db`, integrity ok/foreign_key_check kosong. Ini menggantikan pernyataan historis di bawah bahwa migrasi pribadi belum diterapkan. Penyebab kegagalan penggunaan nyata adalah DB baru sampai 0001. Dashboard/Tasks/domain/analytics kini HTTP 200, Dashboard dan Insights dibuka di browser nyata. Startup memeriksa versi DB tanpa menulis dan menolak schema tertinggal dengan instruksi `npm run db:migrate`. Perintah diagnostik baru: `npm run doctor`. Migrasi membaca `.env`/SECOND_BRAIN_DB; test server memigrasikan DB sementara sebelum startup. Verifikasi: 192 Vitest, 28 pytest, 30 E2E, type/lint lulus. Tidak memasukkan sample atau menghapus data/uploads pribadi. Utang audit Prompt 7/9/10/13/14 tidak otomatis selesai.

Prompt 13 dalam implementasi, belum dinyatakan tuntas: Dashboard SQL lokal + Settings widget/preset streak, migrasi 0008 hanya pada DB sementara. SK-01–SK-14 otomatis. `npm test`: 187 Vitest, 28 pytest, 28 E2E, typecheck/lint lulus; build lulus. Screenshot dasar 16 gambar + slow-network Dashboard dua lebar lulus, sudah dilihat. Sisa audit visual/performa/pemicu mutasi dicatat di docs/DASHBOARD_REVIEW.md. Jangan memigrasikan database pribadi tanpa alur backup resmi.

Prompt 12: endpoint analytics Bagian 9 + proxy `/api/analytics/*` dan ringkasan lokal `/api/dashboard/time-summary` tersedia. Python SQLite read-only snapshot, tzdata, jam dependency untuk pytest. UI Dashboard/Insights belum dibangun dalam prompt layanan ini; custom POST menghitung, tidak menyimpan. Baca docs/API.md dan docs/DECISIONS.md. Verifikasi akhir: 170 Vitest, 28 pytest, 27 E2E, typecheck/lint dan build lulus. Tidak ada migrasi baru/data pribadi diubah. E2E offline analytics memakai port 18109 terisolasi.

Prompt 11: `npm run seed:sample` importer interaktif (konfirmasi IMPOR + backup), `--reset-sample` hanya menghapus owned sample, `--force` mengizinkan data nyata tanpa overwrite. Migrasi 0007 menambah sample_rows; belum diterapkan ke database pribadi. Fixture fallback Inputs/sample-data.json, README Inputs/README.md. Verifikasi 167 Vitest, 3 pytest, 26 E2E, type/lint/build lulus. Prompt 9 dihentikan atas permintaan pemilik, sisa audit di docs/JOURNAL_REVIEW.md; Prompt 10/7 tetap belum selesai.

Prompt 9 sedang berjalan: migrasi 0005 jurnal/template/reviews/FTS, seed mood, TipTap Markdown, autosave awal, review, Settings dan lampiran lokal. Belum memigrasikan data pribadi. Unit terakhir 147 lulus; E2E jurnal dan upload terarah lulus; visual jurnal 4/4 tetapi audit dan ketahanan autosave belum selesai. Jangan menyatakan Prompt 9 tuntas; baca `docs/JOURNAL_REVIEW.md` untuk sisa pekerjaan.

Prompt 8 selesai dengan izin pemilik meski utang Prompt 7 belum ditutup. Migrasi 0004 menambah habits/habit_tags/habit_logs/activity_log; **belum diterapkan ke database pribadi**. `/habits` dan Settings → Habit tersedia; Journal otomatis terhubung pada Prompt 9 (belum dimulai). Verifikasi 141 Vitest, 3 pytest, TypeScript/ESLint, 19 E2E, 68 visual dan build lulus. Checklist dan bukti: `docs/HABITS_REVIEW.md`. Test memakai SQLite sementara; jangan menjalankan migrasi pribadi saat build/test.

Prompt 6: Resources, FTS5, metadata best-effort dan Sampah resource tersedia. Migrasi 0003 via `npm run db:migrate` (backup otomatis), restart server. Verifikasi 124 Vitest, 3 pytest, 18 Playwright. Indeks FTS ditulis transaksional oleh ResourceService; jangan menulis resource langsung lewat SQL. Tidak memigrasikan data pribadi saat build/test.

Prompt 5 menambah PARA/Tasks/Sampah dan migrasi 0002. Aktivasi pribadi: `npm run db:migrate` (backup otomatis), lalu restart server. Test 108 Vitest, 3 pytest, 16 Playwright; TK-01–TK-20 dan SP-01 otomatis. Job task tidak memigrasikan database dan tidak berjalan saat build. Resources tetap placeholder.

Status terbaru: Prompt 4 (timer, salin/template, riwayat kalender, Settings tag/kategori/aturan). Tidak menambah skema baru. Riwayat 50 aksi di memori server per sesi tab; Replace/Timpa 10 detik. E2E satu worker untuk singleton timer/Settings. `npm test` mencakup TI/CP/TR dan fixture golden.

Semua perintah dari root `second-brain` melalui PowerShell:

- Instal JS: `npm ci`
- Venv dan dependensi Python: `npm run setup:python`
- Migrasi maju-saja: `npm run db:migrate`; generate: `npm run db:generate`
- Seed kategori/tag idempoten: `npm run db:seed` (juga dipanggil sesudah migrasi). Migrasi membuat backup `VACUUM INTO` sebelum mengubah DB yang sudah ada.
- Instal browser test: `npx playwright install chromium`
- Dev web + analytics: `npm run dev`
- Produksi: `npm run build`, lalu `npm run start`
- Semua test dan pemeriksaan: `npm test`
- Terpisah: `npm run test:unit`, `npm run test:python`, `npm run test:e2e`, `npm run typecheck`, `npm run lint`
- E2E otomatis memigrasikan dan mengimpor sample waktu ke SQLite sementara melalui `SECOND_BRAIN_DB`, tidak ke data pribadi. Seed sample pribadi, backup harian dan UI pemulihan belum dibuat.

Jalankan build dan test bergantian. E2E menggunakan port 3100 dan `.next-test` terisolasi. Jangan menghapus `data/`. Catat keputusan di `docs/DECISIONS.md`; catatan perilaku juga dirujuk dari `Inputs/DECISIONS.md`. README berisi instruksi PowerShell lengkap.
