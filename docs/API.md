# API — Prompt 2

## Mood yang dapat dikonfigurasi

- GET `/api/moods` → `{scores: Record<string,number>, active: string[], colors: {"1":hex,...,"5":hex}}`.
- PATCH `/api/moods`: action `add` dengan name/score; `edit` dengan name/nextName/score; `remove` dengan name; `colors` dengan kelima warna hex. Input strict, nama trim 1–80 karakter, skor baru integer 1–5, maksimal 100 mood aktif, minimal satu tersisa. Rename memperbarui jurnal termasuk Sampah dalam transaksi. Remove mempertahankan skor sejarah; tidak menghapus jurnal.
- Endpoint PATCH `/api/mood-scores` lama tetap kompatibel, memvalidasi key sesuai katalog yang tersimpan. Journal hanya menerima mood aktif, kecuali mood lama yang tidak diubah pada entry yang sama.

## Pasangan korelasi — Prompt 14

- `GET /api/correlation-pairs`: `{pairs:[{x,y}]}` dari setting `correlation_pairs`, default kosong.
- `PUT /api/correlation-pairs`: body yang sama, maksimal 30 pasangan; hanya metrik whitelist atau `tag:ULID`/`category:ULID` yang tersedia. Menolak pasangan metrik identik dan duplikasi termasuk urutan terbalik. Query tambahan ditolak. Menyimpan setting dalam transaksi lewat Next.js tanpa migrasi baru.
- UI tersedia di `/settings?tab=correlations` dan dialog Tambah pasangan di `/insights`. FastAPI membaca setting ini pada snapshot request berikutnya; POST custom analytics tetap hanya menghitung.

## Resources — Prompt 6

- `GET /api/resources?q=teks`: daftar resource non-Sampah (termasuk arsip), tags dan field highlight bila pencarian. Token unicode digabung AND prefix, query maksimal 500 karakter. Marker highlight U+0001/U+0002 dirender sebagai teks/mark aman.
- `GET /api/resources?id=ULID`: detail. `POST /api/resources`: field opsional name, url|null (HTTP/S), description, type_id|null, status, pinned, notes_md, added_date ISO date, project_id|null, area_id|null, archived_at|null, tags string[]. Tanpa nama dan URL ditolak. Metadata dicoba sebelum transaksi; default nama metadata/URL, status not_reviewed, tanggal hari lokal. Respons `{resource,duplicate_url,metadata_failed}`.
- `PATCH /api/resources?id=ULID`: field yang sama parsial, tidak otomatis mengambil metadata ulang; pin/status independen. Respons `{resource,duplicate_url}`. `DELETE` soft-delete, indeks FTS dibuang dalam transaksi yang sama.
- `POST /api/resources/fetch-meta`: `{url}` → `{title,description,ok}`; kegagalan pengambilan = ok false, bukan kegagalan simpan. Timeout 5 detik termasuk DNS/redirect/body, batas 512KB. Alamat private/loopback, kredensial URL, non-HTTP/S dan port nonstandar ditolak pengambilan metadata. DNS diresolusi dan koneksi dipatok ke IP publik tervalidasi.
- `GET/POST/PATCH/DELETE /api/resource-types` (query id untuk PATCH/DELETE), body `{name,color}`. Referensi terpakai menolak delete.
- Sampah menerima `kind:"resource"` di POST `/api/trash` bersama id/action restore|purge; daftar memuat kind task/resource. Retensi 30 hari, relasi tag ikut terhapus saat purge. Arsip resources tampil pada PARA; detail Project/Area memuat array resources.

## PARA/Tasks — Prompt 5

- `GET /api/tasks`: `{tasks,series}`; task memuat complete, progress rekursif, checklist, actual_min. `POST`: `{task:{title,notes?,status?,priority?,due_date?,estimate_min?,parent_task_id?,project_id?,area_id?}, recurrence?:{frequency,weekdays?,until?}, children?:[{title,notes?,priority?,estimate_min?,checklist?:string[],children?:[...] }], checklist?:string[]}`. Due tanggal ISO atau timestamp offset; waktu tersimpan UTC dari UI.
- `PATCH /api/tasks?id=ULID`: field task parsial, complete?, archived_at?, scope=this|following|all, recurrence?; status/Complete tidak merambat ke sibling seri. `DELETE` query id dan scope untuk soft-delete.
- `POST /api/task-checklist?task_id=ULID`: `{text,done?,position?}`. Ubah/hapus checklist lewat `PATCH/DELETE /api/tasks?id=TASK&checklist_id=ITEM`.
- `GET /api/areas` dan `/api/projects`: daftar. Query `id` memberi detail `{entity,tasks,blocks,total_min,week_min}`. POST/PATCH body `{value:{...field},archive_tasks?:boolean}`; PATCH/DELETE memakai query id. Arsip tanpa pilihan task terbuka menghasilkan 409 ARCHIVE_CONFIRM_REQUIRED. Hapus referensi terpakai ditolak.
- `GET /api/trash`: task terhapus dan remaining_days. `POST {id,action:"restore"|"purge"}`; restore turunan saat induk terhapus = 409 TRASH_PARENT_DELETED.
- Startup/interval harian memanggil TaskService.maintenance, juga lazy sekali per hari pada API task/PARA. Tidak ada endpoint job tanpa validasi atau migrasi implisit. Seri tanpa until diperpanjang transaksional dan idempoten.

## Operasi kalender — Prompt 4

`POST /api/calendar-commands`, body discriminated union strict Zod dengan `action`; header wajib `x-calendar-session` UUID (riwayat per sesi tab). Mutasi multi-langkah transaksi immediate. Respons memuat `skipped`, opsional `short`, `undo_token`, `undo_expires`.

- `timer-start`: `tag_id` wajib, opsional nullable `task_id`, `project_id`, `area_id`, `note`. Tag invalid 422; timer kedua 409 `TIMER_ALREADY_RUNNING`.
- `timer-stop`: `id` timer wajib untuk mencegah retry menghentikan timer berbeda. Bila pendek `short=true`; bila overlap transaksi rollback termasuk timer.
- `create`: `value` seperti POST time-block. `update`: `id`, `value` PATCH. `delete`: `ids`, `both` default true.
- `retag`: `ids`, `tag_id`. `move`: `ids`, `delta_min` integer kelipatan 10; seluruhnya atomik.
- `copy`: `ids`, opsional `dates` (array ISO tanggal), atau `delta_min`. Tanpa keduanya offset durasi masing-masing. Fill-only, `source=copy`.
- `plan-copy`: `date` atau `ids`, `mode=fill|replace` default fill. Future 422 `PLAN_IN_FUTURE`; timer Replace 409.
- `template-save`: `date`, `layer`, `name`. `template-delete`: `id`. `template-apply`: `id`, `dates`, `layer`, `mode`, `preview` default false; preview mengembalikan `created`, `removed`, `skipped` tanpa mutasi.
- `undo`: opsional `token`; `redo`. Konflik/expired 409 `HISTORY_CONFLICT` / `HISTORY_EXPIRED`; restore divalidasi ulang terhadap cutoff/timer/overlap. Riwayat 50 aksi, di memori proses (tidak persisten restart), sesi tidak aktif dibuang setelah 24 jam.

`GET /api/calendar-state?date=YYYY-MM-DD`: timer aktif/null, now server, interval reminder, template dan hasil evaluasi rule (actual_min, color green/red). `GET /api/time-rules`: daftar mentah. `POST /api/time-rules`: subject_type tag/category, subject_id ULID, rule at_least/at_most, minutes integer nonnegatif, period day/week, active boolean. `PATCH /api/time-rules?id=ULID`: seluruh field rule; `DELETE` query id sama.

PATCH calendar-context kini juga menerima `sleep_tag_id` tag aktif; field lebar tetap opsional 50–90. Semua mutasi blok dari UI memakai command agar tercatat riwayat; CRUD REST lama tetap tersedia untuk integrasi namun tidak membuat entri Undo.

## Tambahan kalender — Prompt 3

- `GET /api/calendar-context`: jam server UTC, zona waktu, awal minggu (0=Senin), `sleep_tag_id`, toggle waste dan `realization_actual_width_pct` (default 75).
- `PATCH /api/calendar-context`: body strict `{ "realization_actual_width_pct": 65 }`, integer 50–90. Hanya setting lebar ini yang dapat diubah; field lain ditolak. Respons konteks terbaru.
- `GET /api/time-blocks/{id}?include_group=true`: array seluruh potongan kelompok split (atau array satu blok). Menghindari hilangnya potongan hari sebelah saat edit dari tampilan Hari. Tanpa parameter respons tetap objek satu potongan.
- `SECOND_BRAIN_DB` adalah override path server untuk pengujian SQLite terisolasi; bukan parameter HTTP.

## Analytics — Prompt 12

`GET http://127.0.0.1:8001/health`

Respons 200: `{"status":"ok"}`.

Python membaca satu snapshot transaksi SQLite `mode=ro` + `query_only=ON` per request, tidak menjalankan migrasi/maintenance. Path `SECOND_BRAIN_DB` atau `data/app.db`. Database belum siap menghasilkan 503, bukan database baru.

Seluruh endpoint di bawah tersedia melalui `/api/analytics/*` di Next.js. Query `from`/`to` tanggal ISO **inklusif**, `tz` IANA (default Settings), `compare=previous` opsional. Default tujuh hari penuh sampai kemarin. `to` dipotong ke kemarin; rentang seluruhnya hari ini/masa depan menghasilkan kosong. Rentang terbalik/zona invalid 422, maksimal 3661 hari. Respons menyertakan `{from,to,tz}`. Proxy hanya menuju loopback/port ANALYTICS_PORT (default 8001), no-store, timeout 10 detik, 503 `ANALYTICS_UNAVAILABLE` ketika Python mati.

| Endpoint Python | Data |
|---|---|
| `GET /analytics/time-distribution?group_by=tag\|category` | `items:[{name,minutes,pct}]`; pct rasio 0–1; previous opsional |
| `GET /analytics/daily-breakdown` | days → TimeStats + plan_vs_actual; bentuk sama golden fixture |
| `GET /analytics/utilization` | TimeStats + top_time_sinks (tag, weekday 0=Senin, hour 0–23) |
| `GET /analytics/heatmap` | cells[7][24] menit Actual, termasuk pemotongan per jam lokal |
| `GET /analytics/time-rules` | items: rule_id, subject, target_min, results → minutes/met/diff_min, periods_met; minggu parsial tidak dievaluasi |
| `GET /analytics/plan-vs-actual` | days metrik (a)–(e), weeks/months pva_per_tag/pva_per_category avg_pct/days_counted; minggu mengikuti week_start |
| `GET /analytics/correlations` | empat pasangan default + settings.correlation_pairs bila ada; n, sufficient, r_pearson, r_spearman, points, note |
| `POST /analytics/correlations/custom` | body `{x,y}`; query rentang sama; hitung tanpa menulis SQLite |
| `GET /analytics/insights` | items metric/change/text; perubahan absolut relatif **>20%**, baseline nol tidak dihitung |
| `GET /analytics/expenses` | items per kategori/bulan: Outcome, pct donut, used=Outcome+Reserved, budget_pct, remaining, indicator; trend per flow; kategori primer saja |

Metrik kustom: mood, sleep_prev_night, productive_min, habit_progress, expenses (Outcome), tasks_done, `tag:ID`, `category:ID`. Tidur malam sebelumnya = Actual tag tidur dari tengah hari sebelumnya sampai tengah hari tanggal mood (batas lokal); mood hilang tidak diisi nol. N < 7: coefficient null dan points kosong. N cukup tetapi seri konstan: coefficient null. Spearman memakai average ranks untuk ties. Catatan: korelasi bukan sebab-akibat. Persentase API berupa rasio, bukan angka persen tampilan.

`GET /api/dashboard/time-summary` **langsung Next.js**, tanpa Python: ringkasan Actual hari ini 00.00 sampai sekarang, memakai aggregate.ts, timezone dan waste toggle Settings. Ini layanan data untuk Dashboard, bukan implementasi UI Dashboard/Insights (prompt berikutnya). Automatic habit tetap dihitung di Next.js dan padanan Python untuk korelasi, manual termasuk nol/false menang; target saat ini dipakai ulang.

## Web CRUD (port 3000)

Jalankan `npm run db:migrate` dahulu. Semua route memakai runtime Node dan Zod; body JSON strict. Respons sukses berupa objek/array JSON (HTTP 200). Error: `{ "error": { "code": "...", "message": "..." } }`.

| Endpoint | Metode | Keterangan |
|---|---|---|
| `/api/time-blocks?layer=plan&from=...&to=...` | GET | `from`/`to` wajib timestamp ber-offset, rentang `[from,to)`, layer opsional; blok yang beririsan dikembalikan utuh |
| `/api/time-blocks` | POST | Buat blok, otomatis pecah tengah malam, hasil array |
| `/api/time-blocks/{id}` | GET | Satu potongan |
| `/api/time-blocks/{id}` | PATCH | Patch blok; `apply_to_group` boolean default true, hasil array potongan |
| `/api/time-blocks/{id}?apply_to_group=false` | DELETE | Hapus satu potongan, default seluruh kelompok; hasil array yang dihapus |
| `/api/tags` | GET / POST | Daftar termasuk arsip / buat tag |
| `/api/tags/{id}` | GET / PATCH / DELETE | Ambil / ubah termasuk arsip / hapus bila belum terpakai |
| `/api/tag-categories` | GET / POST | Daftar urut `sort_order` / buat kategori |
| `/api/tag-categories/{id}` | GET / PATCH / DELETE | Ambil / ubah / hapus kategori kosong |

POST time-block:

```json
{
  "layer": "plan",
  "tag_id": "<ULID tag dari GET /api/tags>",
  "start_at": "2026-12-02T08:00:00+07:00",
  "end_at": "2026-12-02T09:00:00+07:00",
  "title": "Sesi kerja",
  "note": null
}
```

`task_id`, `project_id`, `area_id` opsional nullable ULID; belum memiliki tabel target. `source` selalu `manual` pada POST ini; client tidak dapat menulis ID/group/source/timestamp metadata. `tag_ids` ditolak `INVALID_TAG_COUNT`. Timestamp hasil selalu UTC milidetik kanonik. Body PATCH parsial menggunakan field yang sama, ditambah `apply_to_group`; edit waktu kelompok mengubah batas luar kelompok, kemudian membelah ulang.

Tag: `name`, `category_id`, `color` hex enam digit wajib saat POST. Opsional `icon`, `description`, `activities` array string (default []), `default_duration_min` (positif kelipatan 10/null), `archived_at` (timestamp/null). Tag yang dipakai blok/timer/rule/template atau setting tidur tidak boleh dihapus (409 `REFERENCE_IN_USE`); gunakan arsip. Blok lama bertag arsip tetap dapat diedit, tetapi tag arsip tidak bisa dipilih untuk blok baru/pergantian tag.

Kategori: `name`, `kind` (`productive|maintenance|rest|wasted|neutral`), `color`, `sort_order` integer nonnegatif default 0. PATCH parsial. Kategori yang masih memiliki tag/rule tidak boleh dihapus.

Validasi bentuk input: 400 `INVALID_INPUT`; objek tidak ditemukan: 404 `NOT_FOUND`; konflik overlap/timer/referensi: 409; pelanggaran domain lainnya: 422. Pesan waktu mengikuti requirements 9.1. Realization bukan layer penyimpanan, jadi tidak diterima oleh API.

Operasi massal fill/replace dan undo saat ini **fungsi domain saja**, belum endpoint. Tidak ada endpoint timer/day-template/aturan waktu pada Prompt 2. API tidak membuat toast atau UI.
# Dashboard dan streak (Prompt 13)

- `GET /api/dashboard`: snapshot widget lokal SQLite (termasuk streak), tidak membutuhkan Python. Query string tidak diterima.
- `PATCH /api/dashboard`: `{ widgets: { para, habits, streak, journal, time, expenses, tasks, resources } }`, setiap nilai boolean dan seluruh key wajib.
- `GET /api/streak`: evaluasi state dengan jam server dan zona waktu Settings.
- `PATCH /api/streak`: `{ active_id: ULID | null }`; null mengembalikan aturan default.
- `POST /api/streak/advance`: evaluasi eksplisit, tanpa parameter query.
- `GET /api/streak/presets`: daftar preset.
- `POST /api/streak/presets`: `{ name, gate: "and" | "or", conditions: [{ type, params }] }`.
- `PATCH /api/streak/presets?id=ULID`: mengganti nama, gate dan kondisi preset. Enam type: habits_done_count `{n}`, habits_specific `{habit_ids}`, transaction_min1 `{}`, journal_saved `{}`, actual_minutes_tags `{n,tag_ids}`, tasks_done_count `{n}`.

Hari selesai dibekukan; edit/aktivasi preset tidak mengevaluasi ulang hasil lampau. Seluruh penulisan preset/aktivasi memakai transaksi. Migrasi 0008 diperlukan sebelum memakai endpoint pada database lama; implementasi belum menerapkannya ke database pribadi.
