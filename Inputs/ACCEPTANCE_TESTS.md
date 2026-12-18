# ACCEPTANCE_TESTS.md: Kasus Uji Penerimaan

**Klasifikasi: INTERNAL**

Setiap baris adalah **satu test otomatis** (Vitest/pytest/Playwright, jam disuntik). Aturan sumber ada di `requirements.md`; bila berbeda, `requirements.md` menang. Konvensi: zona waktu Asia/Jakarta; "now" adalah jam yang disuntik; waktu ditulis `HH.MM`; tanggal contoh 2026. Hasil "ditolak" berarti tidak ada perubahan data. Kode error dan pesan: `requirements.md` 9.1.

Angka agregat untuk data contoh ada di `sample-data/expected-stats.json` (kasus ST-05, PV-12, EX-11).

## Time Mapping (TM)

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| TM-01 | Plan kosong | buat Plan 08.05-09.00 | `INVALID_GRANULARITY` |
| TM-02 | - | buat blok 09.00-09.00 atau 10.00-09.00 | `INVALID_GRANULARITY` |
| TM-03 | - | buat blok dengan 0 tag, lalu dengan 2 tag | keduanya `INVALID_TAG_COUNT` |
| TM-04 | Plan A 08.00-09.00 | buat Plan 08.30-09.30 | `BLOCK_OVERLAP`, A tidak berubah |
| TM-05 | Plan A 08.00-09.00 | buat Plan 09.00-10.00 | berhasil (bersebelahan, tidak beririsan) |
| TM-06 | Plan 08.00-09.00 | buat Actual 08.00-09.00 (sudah lewat) | berhasil; Plan dan Actual sewaktu boleh |
| TM-07 | now = 11.46 | buat Actual 11.00-11.40 | berhasil |
| TM-08 | now = 11.46 | buat Actual 11.00-11.50 | `ACTUAL_IN_FUTURE`, pesan memuat "11.40" |
| TM-09 | now = 11.46 | buat Actual 11.40-11.50 | `ACTUAL_IN_FUTURE` |
| TM-10 | now = 2026-12-02 09.00 | buat Actual besok 08.00-09.00; lalu Plan besok 08.00-09.00 | Actual `ACTUAL_IN_FUTURE`; Plan berhasil |
| TM-11 | now = 2026-12-02 09.00 | buat Actual 2026-12-01 22.00 s.d. 12-02 04.10 | 2 blok: 22.00-24.00 dan 00.00-04.10, `split_group_id` sama |
| TM-12 | now = 2026-12-02 03.00 | buat Actual 12-01 22.00 s.d. 12-02 04.10 | `ACTUAL_IN_FUTURE` (potongan kedua melewati sekarang), tidak ada blok dibuat |
| TM-13 | Actual A 09.00-10.00, B 10.00-11.00 | geser B ke 09.30-10.30 | `BLOCK_OVERLAP`, B kembali ke 10.00-11.00 |
| TM-14 | Actual A 09.00-10.00 | ubah ukuran A ke 09.00-11.00 saat now = 10.30 | `ACTUAL_IN_FUTURE` (batas 10.30) |
| TM-15 | Actual 09.00-10.00 (tag Makan); now = 12.00 | template (Deep Work 08.00-11.00), mode "Hanya isi bagian kosong" | dibuat Deep Work 08.00-09.00 dan 10.00-11.00; blok Makan tidak berubah |
| TM-16 | kondisi TM-15 | mode "Timpa" | satu blok Deep Work 08.00-11.00; blok Makan dihapus (tertutup penuh); Undo 10 detik memulihkannya |
| TM-17 | Actual 07.00-09.00; now = 12.00 | template Deep Work 08.00-10.00, mode "Timpa" | blok lama dipangkas menjadi 07.00-08.00; Deep Work 08.00-10.00 dibuat |
| TM-18 | now = 10.00; Actual kosong | template Deep Work 08.00-12.00, mode isi kosong | dibuat 08.00-10.00; toast "1 bagian dilewati" |
| TM-19 | tampilan Realization | drag di grid; klik blok | tidak ada blok dibuat; klik membuka detail baca-saja dengan "Buka di Plan/Actual" |
| TM-20 | blok Actual terbelah tengah malam | hapus satu potongan, pilih "terapkan ke kedua bagian" | kedua potongan terhapus |

## Timer (TI)

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| TI-01 | timer mulai 08.03 | Stop pada 09.47 | blok Actual 08.00-09.40 (end terdekat 09.50 melewati sekarang, jadi ke bawah) |
| TI-02 | timer mulai 08.07 | Stop pada 08.54 | blok 08.10-08.50, `source = timer` |
| TI-03 | timer mulai 08.04 | Stop pada 08.06 | tidak ada blok; pesan "Durasi terlalu singkat, tidak ada blok dibuat."; timer bersih |
| TI-04 | timer mulai 08.06 | Stop pada 08.12 | start 08.10, end 08.10: tidak ada blok, pesan sama |
| TI-05 | timer berjalan sejak 10.12, now = 10.47 | buat Actual 10.00-10.30 | `TIMER_LOCKED_SPAN` |
| TI-06 | kondisi TI-05 | buat Actual 09.00-10.10 | berhasil (bersebelahan dengan rentang terkunci 10.10-sekarang) |
| TI-07 | kondisi TI-05 | buat Plan 10.00-11.00 | berhasil (Plan tidak terkunci) |
| TI-08 | kondisi TI-05 | pindah, ubah ukuran, template, duplikat, Salin Plan ke Actual (Replace) yang beririsan 10.10-10.40 | semuanya `TIMER_LOCKED_SPAN`, tidak ada perubahan |
| TI-09 | Plan 10.00-11.00; timer sejak 10.12; now = 10.47 | Salin Plan ke Actual, mode Fill the Gap | hanya Actual 10.00-10.10 dibuat (rentang timer dianggap terisi; setelah 10.40 melewati sekarang) |
| TI-10 | timer berjalan | mulai timer kedua | HTTP 409 `TIMER_ALREADY_RUNNING` |
| TI-11 | timer berjalan; interval 60 menit | jam maju 60 menit | tepat satu toast pengingat; setelah 120 menit toast kedua |
| TI-12 | timer berjalan, halaman ditutup lalu dibuka | muat ulang | timer tetap berjalan dengan elapsed yang benar |
| TI-13 | timer dimulai tanpa tag | klik Mulai | ditolak (`INVALID_TAG_COUNT`) |

## Salin Plan ke Actual (CP)

Latar: Plan hari D (sudah lewat): Deep Work 08.00-10.00. Actual hari D: Makan 08.30-09.00.

| ID | Ketika | Maka |
|---|---|---|
| CP-01 | Salin per hari, Fill the Gap | Actual: Deep Work 08.00-08.30, Makan 08.30-09.00 (tetap), Deep Work 09.00-10.00; semua `source = copy` untuk yang baru |
| CP-02 | Salin per hari, Replace | Actual: Deep Work 08.00-10.00 saja; Makan dihapus; Undo dalam 10 detik memulihkan Makan dan menghapus salinan; blok tidak masuk Sampah |
| CP-03 | hari D = hari ini, now = 09.47, Plan Deep Work 09.00-11.00 | dibuat Actual 09.00-09.40 (Plan dipotong ke sekarang dibulatkan ke bawah) |
| CP-04 | hari D = besok | `PLAN_IN_FUTURE` |
| CP-05 | Salin per blok pada Plan 14.00-15.00 hari lampau | satu Actual 14.00-15.00 (hanya bagian kosong) |

## Aturan Waktu (TR)

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| TR-01 | At Least Deep Work 240 menit/hari; hari ini 190 menit | evaluasi | merah ("belum tercapai") langsung, walau hari belum berakhir |
| TR-02 | kondisi TR-01 | menit menjadi 240 | hijau |
| TR-03 | At Most Scroll 60 menit/hari | 60 menit; lalu 70 menit | 60 hijau (<=); 70 merah (>) |
| TR-04 | At Least Olahraga 90 menit/minggu; minggu berjalan 60 menit | evaluasi | merah; 90 menit hijau |
| TR-05 | semua rule | evaluasi | hanya hijau atau merah; tidak ada status kuning |

## Statistik (ST)

Latar ST-01: hari lengkap dengan Actual: Deep Work 08.00-11.00, Makan 11.00-11.30, Scroll 11.30-12.00, Tidur 00.00-06.00 dan 22.00-24.00.

| ID | Ketika | Maka |
|---|---|---|
| ST-01 | hitung hari itu | tag: Deep Work 180, Makan 30, Scroll 30, Tidur 480; terlacak 720; tak tercatat 720; produktif 180; terbuang 30; tidur 480; skor pemanfaatan 180/(1440-480) = 0,1875 |
| ST-02 | tidur 1440 menit sehari | skor pemanfaatan | penyebut 0: tampil "-" |
| ST-03 | now = 2026-12-02 10.00; filter "7 hari" | hitung | rentang 2026-11-25 s.d. 2026-12-01; hari ini tidak ikut; filter "Kemarin" = 2026-12-01 |
| ST-04 | tambah Actual 30 menit pada 2026-11-30 | hitung ulang Insights | angka berubah (bukan snapshot) |
| ST-05 | data contoh | hitung 30 hari | sama dengan `expected-stats.json` (`days`, `weeks`, `months`) di TypeScript dan Python |
| ST-06 | hari ini, now = 10.00 | panel samping kalender dan Dashboard | menampilkan angka sampai sekarang (hidup) |

## Plan vs Actual (PV)

Latar umum: hari D yang sudah lewat. Polaritas dari `kind`: Deep Work (productive) = Good, Scroll (wasted) = Bad, Makan (maintenance) = Netral.

| ID | Diberikan | Maka |
|---|---|---|
| PV-01 | Plan Deep Work 08.00-12.00; Actual Deep Work 07.30-12.00 | `plan_min` 240, `matched_min` 270, pct 1,125, diff +30; blok Plan berhasil |
| PV-02 | Plan 08.00-12.00; Actual Deep Work 09.00-10.00 | pct 0,25, diff -180; blok gagal (hanya status; menit tetap dihitung) |
| PV-03 | Plan 08.00-12.00; Actual Deep Work 11.50-13.00 | beririsan 10 menit; seluruh 70 menit dihitung: pct 0,2917 |
| PV-04 | Plan Deep Work 08.00-09.00 dan 09.30-10.30; Actual Deep Work 08.30-10.00 | tag: `plan_min` 120, `matched_min` 90 (blok Actual dihitung sekali), pct 0,75; status per blok Plan: keduanya berhasil (90 >= 60) |
| PV-05 | Plan Scroll 20.00-21.00; Actual Scroll 20.00-20.40; lalu Actual 20.00-21.30 | 40 menit: berhasil (pct 0,6667); 90 menit: overtime/gagal (pct 1,5) |
| PV-06 | Plan Makan 12.00-13.00; Actual Makan 12.00-12.30 | pct 0,5, diff -30, **tanpa status**, tidak masuk (d) dan (e), label "Netral" |
| PV-07 | Plan Deep Work mulai 08.00; Actual mulai 08.40; lalu mulai 07.30 | keterlambatan +40; lalu -30; status berhasil/gagal **tidak** berubah karenanya |
| PV-08 | 3 blok berstatus (Good/Bad): 2 berhasil | (d) = 0,6667; tanpa blok berstatus (d) = "-" |
| PV-09 | Plan Good: Deep Work 240 + Belajar 60; matched 270 + 30 | (e) = 300/300 = 1,0; matched 360 + 30 memberi 1,3 (boleh > 1) |
| PV-10 | tag X pct harian: Sen 1,0; Sel 0,5; Rab tanpa Plan X | rata-rata mingguan 0,75 dengan `days_counted` 2 |
| PV-11 | Plan hari D; Actual sejenis hanya pada D+1 | tidak cocok: `matched_min` 0 untuk D |
| PV-12 | data contoh | `plan_vs_actual` per hari, minggu, bulan sama dengan `expected-stats.json` |
| PV-13 | hari ini | tidak muncul di Plan vs Actual (Insights) |

## Streak (SK)

Hari bernomor berurutan; "aktivitas" = baris `activity_log`; aturan default kecuali disebut.

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| SK-01 | streak baru | hari 1 membuka aplikasi, hari 2 membuka aplikasi | count 1, lalu 2, status `active` |
| SK-02 | count 10 sampai hari 10; hari 11 tanpa aktivitas | jam lewat 24.00 hari 11 | `broken_recoverable`, count tetap 10, `recover_until` = 24.00 hari 12 |
| SK-03 | kondisi SK-02; hari 12 ada aktivitas pukul 15.00 | evaluasi | count 11, `active`; hari 11 tidak dihitung |
| SK-04 | kondisi SK-02; hari 12 tanpa aktivitas | jam lewat 24.00 hari 12 | count 0, `reset`, `best_count` 10 tetap |
| SK-05 | kondisi SK-04; hari 13 ada aktivitas | evaluasi | count 1, `best_count` 10 |
| SK-06 | count 10, best 10; hari 11 aktif | evaluasi | count 11, best 11 |
| SK-07 | aplikasi tidak dibuka hari 11 sampai 14 (count 10) | buka hari 14 | hari 11 terputus, hari 12 berakhir tanpa pulih: count 0, `reset`; hari 13 tak memenuhi; hari 14 memenuhi (membuka aplikasi): count 1 |
| SK-08 | hari 12 aktivitas pukul 23.59 | evaluasi | dihitung (pulih); pada 00.00 hari 13 status tetap `active` |
| SK-09 | preset "A" (kondisi: jurnal tersimpan; Habit selesai >= 3; gerbang OR) | hanya jurnal tersimpan | hari memenuhi; dengan gerbang AND tidak memenuhi |
| SK-10 | preset A aktif | aktifkan preset B | A mati, B aktif; paling banyak satu aktif |
| SK-11 | preset diaktifkan pada hari 20 pukul 10.00; hari 19 memenuhi lewat aturan default | evaluasi | hasil hari 19 tetap (tidak dievaluasi ulang); hari 20 memakai preset baru |
| SK-12 | preset aktif: Deep Work >= 120 menit (tag Deep Work saja); hari pemulihan hanya membuka aplikasi | evaluasi | tidak memenuhi: pemulihan gagal pada 24.00 |
| SK-13 | kondisi "menit Actual tag terpilih"; Actual Belajar 200 menit, Deep Work 100 menit | evaluasi untuk Deep Work >= 120 | tidak memenuhi (hanya tag terpilih dihitung) |
| SK-14 | preset aktif lalu dimatikan | evaluasi hari berikutnya | aturan default berlaku |

## Tasks (TK)

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| TK-01 | P punya anak A (Inbox), B (Canceled) dengan anak B1 (Inbox), C (In progress) dengan anak C1 | selesaikan P | A, C, C1 Completed; B tetap Canceled; B1 tetap Inbox |
| TK-02 | hasil TK-01 | buka kembali P | P, A, C, C1 menjadi Inbox; B (Canceled) dan B1 tidak berubah |
| TK-03 | P punya dua anak | selesaikan kedua anak | P tidak otomatis selesai |
| TK-04 | P, A (anak P), A1 (anak A) | hapus P | tiga baris di Sampah, masing-masing sendiri |
| TK-05 | kondisi TK-04 | pulihkan A1 | `TRASH_PARENT_DELETED` |
| TK-06 | kondisi TK-04 | pulihkan P | P, A, A1 pulih |
| TK-07 | task Inbox dan task Hold | mulai timer tertaut tiap task | keduanya In progress |
| TK-08 | task Inbox | buat manual blok Actual tertaut bertanggal kemarin | In progress |
| TK-09 | task Inbox | buat blok Plan tertaut | tetap Inbox |
| TK-10 | task Completed | mulai timer tertaut | tetap Completed |
| TK-11 | seri Every Week, hari Sen dan Kam, due 2026-12-07, until 2026-12-21 | buat | 5 task: 12-07, 12-10, 12-14, 12-17, 12-21 |
| TK-12 | seri Everyday dibuat 2026-12-02, Repeat until kosong | buat | dibuat sampai 2027-03-02 |
| TK-13 | kondisi TK-12; hari ini 2027-02-05 (sisa < 1 bulan) | job perpanjangan | dibuat sampai 2027-05-05 |
| TK-14 | seri due 12-07, 12-10, 12-14 (Sen, Kam, Sen) | ubah due 12-10 menjadi 12-11 dengan "Task ini dan seterusnya" | 12-10 menjadi 12-11 dan 12-14 menjadi 12-15; 12-07 tidak berubah |
| TK-15 | kondisi TK-14 | cakupan "Semua task" | 12-07 menjadi 12-08 juga (semua digeser +1 hari) |
| TK-16 | kondisi TK-14 | cakupan "Task ini" | hanya 12-10 menjadi 12-11 |
| TK-17 | seri dengan occurrence lampau Completed | edit judul dengan "Semua task" | judul semua berubah, status tetap |
| TK-18 | seri | selesaikan satu kemunculan | kemunculan lain tidak berubah statusnya |
| TK-19 | seri 12-07 s.d. 12-21 | hapus "Task ini dan seterusnya" dari 12-14 | 12-14, 12-17, 12-21 di Sampah (tiap baris sendiri); seri berakhir; perpanjangan otomatis tidak membuatnya lagi |
| TK-20 | seri memakai template dengan 2 subtask + 1 checklist | buat seri | tiap kemunculan memiliki salinan subtask dan checklist |

## Expenses (EX)

| ID | Diberikan | Ketika | Maka |
|---|---|---|---|
| EX-01 | budget Shopping 500.000; Outcome Shopping 300.000; Reserved manual berkategori Shopping 100.000 | hitung | terpakai 400.000 = 80%, indikator kuning |
| EX-02 | kondisi EX-01 | donut | berisi Outcome saja; Reserved tidak muncul |
| EX-03 | now = 2026-12-02; default Food 2.650.000; override 2026-12 = 2.850.000 | ubah default di Settings menjadi 3.000.000 | November tidak berubah; Desember tetap 2.850.000 (override bertahan); Januari 2027 = 3.000.000 |
| EX-04 | kondisi sama, tanpa override Desember | ubah default menjadi 3.000.000 | Desember langsung 3.000.000 |
| EX-05 | budget Food di halaman Expenses diubah untuk Desember | simpan | hanya Desember berubah |
| EX-06 | now = 2026-12-02 | tambah transaksi bertanggal 2026-11-30 | `MONTH_LOCKED` |
| EX-07 | transaksi bertanggal 2026-11-05 | hapus | `MONTH_LOCKED` |
| EX-08 | transaksi November di Sampah | pulihkan | `MONTH_LOCKED` |
| EX-09 | transaksi 2026-12-01 | ubah tanggal ke 2026-11-30; dan transaksi 2026-11-05 ke 2026-12-05 | keduanya `MONTH_LOCKED` |
| EX-10 | tabel budget Settings | ubah budget November | `MONTH_LOCKED`; ubah budget Desember berhasil |
| EX-11 | transaksi November | ubah jumlah atau kategori | berhasil; Reserved otomatis dihitung ulang (EX-15) |
| EX-12 | November: Income 6.750.000, Outcome 5.115.500, Reserved manual 500.000; now = 2026-12-01 atau pertama buka sesudahnya | job | satu Reserved otomatis 1.134.500, kategori Savings, bertanggal 2026-12-01, `is_auto_reserved = true` |
| EX-13 | Income 1.000.000, Outcome 1.200.000 (hasil negatif) atau nol | job | tidak dibuat; `auto_reserved_log.status = skipped` |
| EX-14 | aplikasi tidak dibuka 2026-12-01 s.d. 2027-02-10 | buka | dibuat 3 transaksi berurutan: untuk Nov (bertanggal 12-01), Des (01-01), Jan (02-01); Reserved otomatis tiap bulan tidak ikut rumus bulan berikutnya |
| EX-15 | Reserved otomatis Nov belum diubah pengguna | naikkan Outcome November 10.000 | Reserved otomatis menjadi 1.124.500 |
| EX-16 | Reserved otomatis Nov | pengguna menghapus | tidak pernah dibuat ulang untuk November (status `user_deleted`) |
| EX-17 | Reserved otomatis Nov diubah jumlahnya oleh pengguna | Outcome November berubah | jumlah tidak dihitung ulang |
| EX-18 | data contoh | hitung per bulan | bagian `finance` sama dengan `expected-stats.json` |

## Habits (HB)

| ID | Diberikan | Maka |
|---|---|---|
| HB-01 | 10 habit berlaku, 6 selesai | progress 60% |
| HB-02 | habit tidak berlaku hari itu | tidak dihitung dalam pembagi |
| HB-03 | habit durasi dengan target 300 menit; nilai 240 | belum selesai; ubah target menjadi 200: hari itu dan hari lampau yang bernilai >= 200 menjadi selesai (dihitung ulang) |
| HB-04 | habit durasi tertaut tag Deep Work; Actual Deep Work 3j10m | nilai otomatis 190 menit; nilai manual mengalahkan otomatis |
| HB-05 | entri jurnal hari itu terisi | habit Journal otomatis selesai |

## Jurnal, Resources, Sampah, Lain-lain (JR, RS, SP)

| ID | Diberikan | Maka |
|---|---|---|
| JR-01 | template jurnal | Mood tidak dapat dihapus; section bawaan (mis. Pelajaran) dapat dihapus dan diurutkan ulang |
| JR-02 | tambah section bertipe daftar dan checklist | nilai tersimpan sebagai array string dan array `{text,done}` |
| JR-03 | dua entri pada tanggal sama | ditolak (satu entri per tanggal) |
| RS-01 | buat resource | `added_date` = hari ini otomatis; dapat diubah pengguna |
| RS-02 | URL sudah ada | peringatan duplikat, tetap boleh disimpan |
| RS-03 | resource berstatus Reviewed | pin/unpin tidak mengubah status |
| RS-04 | fetch judul gagal (offline) | resource tetap tersimpan, judul diisi manual |
| SP-01 | item di Sampah 30 hari | dihapus permanen oleh job; item 29 hari masih dapat dipulihkan |
| SP-02 | blok waktu dihapus | tidak masuk Sampah (hanya Undo) |
| AP-01 | Python dimatikan | semua halaman kecuali Insights berfungsi; Dashboard menampilkan ringkasan dari SQL; Insights menampilkan "layanan analitik tidak aktif" |
