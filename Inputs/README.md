# sample-data/README.md

**Klasifikasi: INTERNAL**

Data fiktif 30 hari untuk menguji kalender, chart, dan korelasi sebelum ada data nyata. **Bukan data nyata.** Aturan data: versi 3 (`meta.rules_version = 3`).

## Isi

| Berkas | Fungsi |
|---|---|
| `generate_sample_data.py` | Pembuat data (deterministik, seed 20261202, hanya pustaka standar). Jalankan: `py sample-data\generate_sample_data.py` |
| `sample-data.json` | Keluaran generator (UTF-8). Hasil sama setiap dijalankan |
| `compute_expected_stats.py` | Implementasi referensi independen yang membaca `sample-data.json` |
| `expected-stats.json` | **Angka acuan (golden)** untuk test paritas TypeScript dan Python |

Urutan regenerasi: `generate_sample_data.py` lalu `compute_expected_stats.py`. Jangan menyunting JSON dengan tangan.

## Jam acuan dan jendela

- `meta.reference_now` = 2026-12-02 09.00 (Asia/Jakarta). Seluruh blok Actual berakhir sebelum waktu ini.
- Jendela hasil acuan: hari lengkap **2026-11-02 s.d. 2026-12-01** (30 hari). Potongan malam pada 2026-11-01 dan 2026-12-02 adalah potongan batas dan tidak masuk `expected-stats.json`. Hari ini (2026-12-02) tidak masuk statistik.
- Timestamp UTC ISO-8601; hari lokal = UTC+7.

## Pola yang sengaja ditanam

- Waktu Scroll/Terbuang lebih besar pada Selasa dan Kamis malam (rata-rata menit/hari: Sel 60 dan Kam 50 dibanding Sen 22 dan Rab 20).
- Durasi tidur berkorelasi positif dengan mood hari berikutnya (Pearson 0,4462, n = 29).
- Blok melewati tengah malam (54 grup terbelah) dan waktu tak tercatat (gap).
- Plan berbeda dari Actual (mulai terlambat, sesi kerja dipotong). Deep Work rata-rata per hari: Plan 164 menit, Actual 141 menit.
- Blok Actual hasil timer (`source = timer`) pada sesi Deep Work bertaut task.
- Keuangan: budget Shopping terlampaui (118% pada November), Entertainment 88%, Food & Drinks 84%. Ada Reserved manual (November dan Desember), **Reserved otomatis** November (Rp 1.134.500, bertanggal 2026-12-01, kategori Savings, `is_auto_reserved = true`), dan override budget Desember untuk Food & Drinks.
- Task bersarang (3 tingkat), seri Everyday dan Every Week (`recurrence_weekdays`), habit 10 buah dengan 288 log, 29 entri jurnal.

## Perubahan dari versi 1 (aturan v3)

- **Satu tag per blok.** Blok multi-tag lama dikonversi ke tag pertamanya (mis. Makan+Istirahat menjadi Makan, Perjalanan+Belajar menjadi Perjalanan).
- **Tanpa overlap dalam satu layer.** Blok "Podcast/kursus di perjalanan" yang beririsan dihapus.
- Actual tidak melewati `reference_now`.
- Penghasilan bulanan November dinaikkan agar Reserved otomatis bernilai positif.

## Ringkasan jumlah (harus cocok setelah impor)

| Entitas | Jumlah |
|---|---|
| Blok Actual | 373 |
| Blok Plan | 426 |
| Transaksi | 131 (termasuk 1 Reserved otomatis) |
| Habit log | 288 |
| Task | 18 (termasuk 10 hasil ulang di muka) |
| Entri jurnal | 29 |

## Isi `expected-stats.json`

`days` (per hari: terlacak, tak tercatat, produktif, terbuang, tidur, skor pemanfaatan, menit per tag dan kategori, serta Plan vs Actual per tag dan kategori, persen blok berhasil, rata-rata keterlambatan mulai, skor kepatuhan harian), `weeks` dan `months` (total waktu dan rata-rata Plan vs Actual dengan `days_counted`), `time_rules` (hasil At Least/At Most harian dan mingguan), `correlations`, dan `finance` (budget, terpakai, Reserved, status, dan kunci bulan per bulan). Rasio berupa pecahan 4 desimal (1,0 = 100%); menit harus persis sama.
