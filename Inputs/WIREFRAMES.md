# WIREFRAMES.md

**Klasifikasi: INTERNAL**

Wireframe low-fidelity (ASCII) untuk memandu tata letak. **Ini panduan struktur, bukan desain visual akhir.** Gaya akhir mengikuti `requirements.md` Bagian 7 (minimalis seperti Notion, banyak ruang kosong, garis tipis, tanpa bayangan berat).

Legenda: `[ ]` kontrol/tombol, `( )` pilihan, `▓` blok berwarna, `░` blok Plan, `···` gap tak tercatat, `▒` area setelah "sekarang" (tidak dapat diisi di Actual), `🔒` bulan terkunci. Tidak ada keputusan yang menunggu: rujukan aturan ada di `requirements.md` v3. Mockup kalender interaktif: `docs/mockups/calendar.html`.

---

## 0. Layout global

```
+--------------------+---------------------------------------------------------------------+
| ≡ Second Brain     | Header: [judul halaman]                  [▶ Timer]  [Ctrl+K Cari]  ☾ |
|--------------------|---------------------------------------------------------------------|
| ▢ Dashboard        |                                                                     |
| ▢ Kalender         |                                                                     |
| ▢ Insights         |                     AREA KONTEN (lebar penuh)                        |
| ▢ Habits           |                                                                     |
| ▢ Jurnal           |                                                                     |
| ▢ Expenses         |                                                                     |
| ▢ Tasks            |                                                                     |
| ▢ Resources        |                                                                     |
| ▢ PARA             |                                                                     |
|                    |                                                                     |
|  (ruang kosong)    |                                                                     |
|--------------------|                                                                     |
| ⚙ Settings         |   <- menempel di bawah sidebar                                      |
+--------------------+---------------------------------------------------------------------+
Sidebar diciutkan (tombol ≡): hanya ikon, lebar ± 56px, status diingat.
Header: tombol Timer tampil di semua halaman. Saat berjalan: [■ 00:42:10 · Deep Work].
```

---

## 1. Dashboard (`/`)

```
Selamat siang, <nama>                                         Rabu, 02 Des 2026
+-----------------------------------------------------------------------------------------+
| PARA                                                                                    |
| [Projects  4] [Areas  4] [Resources  37] [Archives  12]                                 |
+--------------------------------------+--------------------------------------------------+
| Habits hari ini            60%       | Streak                                           |
| ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░                 |  🔥 12 hari   status: aktif                      |
| [x] Deep work 5h        3j10m/5j     |  rekor terbaik: 21 hari                           |
|  (terputus? -> "Pulihkan sebelum 24.00")         |
| [x] Journal                          |                                                  |
| [ ] Read 10p            4/10         +--------------------------------------------------+
| [ ] Water 1.5L          0.8/1.5      | Time map hari ini                                |
| ... (lihat semua)                    | 00 ─────────────── 12 ─────────────── 24         |
+--------------------------------------+ ▓▓▓▓▓▓▓··▓▓▓▓▓▓▓▓▓▓▓▓▓··░░░░                      |
| Jurnal hari ini                      | Terlacak 9j20m · Tak tercatat 1j10m              |
| Mood: [Motivated ▾]                  | Aturan: Deep Work ≥ 4j ● merah · Scroll ≤ 1j ● hijau|
| Wins: ...                            | [▶ Mulai timer]                                  |
| [Tulis / lanjutkan]                  |                                                  |
+--------------------------------------+--------------------------------------------------+
| Expenses bulan ini                   | Tasks                                            |
|   (donut)  Outcome Rp 2.850.000      | Terlambat (2)   Hari ini (3)   Mendatang (5)     |
|   hover: kategori, jumlah, sisa      | [ ] Revisi bab 1 skripsi         High   Hari ini |
|   Sisa budget: Rp 1.150.000          | [ ] Buat diagram alur            Med    Besok     |
+--------------------------------------+--------------------------------------------------+
| Resources: Inbox (5) · Pinned (3)                                                       |
| [kartu] [kartu] [kartu]                                                                 |
+-----------------------------------------------------------------------------------------+
Widget dapat ditampilkan/disembunyikan di Settings. Urutan tetap.
```

---

## 2. Header dan Timer

```
Mulai timer (dialog kecil)                       Timer berjalan (header)
+-----------------------------------+            [ ■ 00:42:10 · Deep Work ]   [Stop]
| Mulai pencatatan                  |
| 1. Pilih 1 tag *wajib*            |            Pengingat tiap 60 menit:
|    ( ) Deep Work  ( ) Belajar ... |            +--------------------------------------+
| 2. Task (opsional)  [cari...]     |            | Timer sudah berjalan 1 jam.           |
| 3. Project / Area   [cari...]     |            | [Lanjut] [Stop sekarang] [Ganti tag]  |
| [Mulai]                [Batal]    |            +--------------------------------------+
+-----------------------------------+
Stop: start dibulatkan ke 10 menit terdekat; end ke 10 menit terdekat, ke bawah bila melewati sekarang.
Bila end <= start: tidak ada blok, pesan "Durasi terlalu singkat, tidak ada blok dibuat."
Selama berjalan, rentang [start, sekarang] terkunci dan tampil MERAH BERKEDIP di kalender;
penulisan Actual yang beririsan ditolak: "Rentang ini sedang dipakai timer."
```

---

## 3. Kalender: Hari, layer Actual

```
[Plan | (Actual) | Realization]   [Hari | Minggu | Bulan]   < Hari ini >   02 Des 2026   [Salin Plan ke Actual ▾ Fill the Gap | Replace]
+--------+-----------------------------------------------------------+---------------------+
| 05.00  |                                                           | Ringkasan hari      |
| 05.10  |                                                           | Terlacak  9j20m     |
| ...    |                                                           | Tak tercatat 1j10m  |
| 07.00  | ▓▓▓ Perjalanan ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |  (donut mini)       |
| 07.50  |  chip: [Perjalanan]                            50m        |                     |
| 08.00  | ···· gap (10m) ····                                       | Aturan waktu        |
| 08.10  | ▓▓▓ Deep Work ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |  Deep Work ≥ 4j  ●  |
| ...    | ▓▓▓ (tidak ada blok yang beririsan di layer ini)          |  Scroll ≤ 1j     ●  |
| 12.00  |                                                           |                     |
|  ───── garis "sekarang" ─────────────────────────────────────── | Task jatuh tempo    |
| 12.10  | ▒▒▒▒▒▒▒▒ area setelah sekarang (tidak dapat diisi) ▒▒▒▒▒▒ |                     |
+--------+-----------------------------------------------------------+---------------------+
- Grid baris 10 menit (garis jam tebal, garis 10 menit tipis).
- Tidak ada overlap dalam satu layer: upaya yang beririsan ditolak ("Blok tidak boleh overlap. Hanya bagian yang kosong yang dapat diisi.").
- Rentang timer berjalan tampil merah berkedip (terkunci).
- Gap (waktu Actual tak tercatat) bergaris tipis, toggle "Tampilkan gap".
- Drag membuat blok, seret tepi mengubah durasi, snapping 10 menit.
```

---

## 4. Kalender: Realization dan Plan

```
Realization (Plan di bawah, Actual di atas dan sedikit lebih sempit)
+--------+-----------------------------------------------------------+
| 08.00  | ░░░░░░░░░░ Deep Work (Plan) ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ |
| 08.10  | ░░░░░░░░░░ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ (Actual mulai 08.40) ▓▓▓▓▓▓▓▓▓ |  <- Actual lebih sempit,
| 09.00  | ░░░░░░░░░░ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ |     rata kanan (default 75%)
| 10.30  | ░░░░░░░░░░ ░░░░░░░░░░░░░░ (Plan selesai)                 |     sehingga Plan terlihat
| 10.30  |            ▓▓▓ Scroll/Terbuang ▓▓▓                        |     di sisi kirinya
+--------+-----------------------------------------------------------+
Lebar Actual dapat diatur 50-90% di Settings → Tampilan.
Realization HANYA-LIHAT: tidak ada pembuatan/edit/hapus. Klik blok = detail baca-saja + [Buka di Plan] / [Buka di Actual].

Plan                                    Actual
+---------------------------+           +---------------------------+
| ░░ blok rencana           |           | ▓▓ blok realisasi         |
| Task terjadwal muncul di  |           | Timer dan input manual    |
| sini (tertaut ke task)    |           | menghasilkan blok di sini |
+---------------------------+           +---------------------------+
```

---

## 5. Popover form cepat, Minggu, Bulan

```
Popover (muncul setelah drag atau klik blok)
+-----------------------------------------------+
| Layer: Actual            08.10 - 10.30  (2j20m)|
| Tag (pilih 1) *wajib*                          |
| ( ) Deep Work ( ) Belajar ( ) ... [cari tag]   |
| petunjuk aktivitas: coding, menulis, analisis  |
| Judul / catatan  [..............................]|
| Tautkan:  Task [cari ▾]  Project [cari ▾]  Area [▾] |
| Jam: [08.10] - [10.30]       [Salin ke hari lain] |
|        [Hapus]        [Batal]        [Simpan ↵] |
+-----------------------------------------------+

Minggu                                         Bulan
+-----+-----+-----+-----+-----+-----+-----+     +-----+-----+-----+-----+-----+-----+-----+
| Sen | Sel | Rab | Kam | Jum | Sab | Min |     | Sen | Sel | Rab | ... strip warna       |
| 02  | 03  | 04  | 05  | 06  | 07  | 08  |     | 02  | 03  | 04  | per kategori          |
|▓▓▓▓ |▓▓▓  |▓▓▓▓ |...  |     |     |     |     |▓▓▒░ |▓▒░░ |▓▓▒░ | (Actual/Plan sesuai   |
+-----+-----+-----+-----+-----+-----+-----+     +-----+-----+-----+-----+ layer terpilih)      |
Blok tengah malam dipecah: tidur 22.00-04.10 tampil menyambung dari kolom hari ke hari.
```

---

## 6. Insights (`/insights`)

```
Rentang: ( Kemarin | (7 hari) | 30 hari | Bulan ini | Kustom )   [x] Bandingkan periode sebelumnya
(Hari ini tidak pernah ikut; angka terbaru = kemarin)
+--------------------------------------+-----------------------------------------------------+
| Pemanfaatan waktu                    | Distribusi waktu     (Tag | Kategori)                |
|  Skor pemanfaatan   62%              |   donut / bar per tag                               |
|  Produktif   38j20m                  |   ⓘ "1 blok = 1 tag; total tag = total terlacak"      |
|  Terbuang    9j10m                   |                                                     |
|  Tak tercatat 12j30m                 +-----------------------------------------------------+
|  Top penyedot waktu:                 | Tren harian (stacked bar per kategori) + garis tag  |
|   1. Scroll/Terbuang (Sel, 21.00)    |   ▓▒░ ▓▒░ ▓▒░ ▓▒░ ▓▒░ ▓▒░ ▓▒░                       |
+--------------------------------------+-----------------------------------------------------+
| Heatmap hari × jam                   | Aturan waktu (At Least / At Most)                   |
|   Sen ▓▒▒░░▓▓..                      |  Deep Work ≥ 4j/hari    5 dari 7 hari  ● hijau/merah|
|   Sel ...                            |  Scroll ≤ 1j/hari       3 dari 7 hari  ●            |
+--------------------------------------+-----------------------------------------------------+
| Korelasi (n ≥ 7)                     | Insight otomatis                                    |
|  Mood × tidur   r=0.62 n=30  (•••)   |  • Scroll/Terbuang naik 35% dibanding minggu lalu   |
|  Mood × deep work r=0.41 n=30        |  • Hari terbaik: Rabu                               |
|  [+ Tambah pasangan]                 |                                                     |
+--------------------------------------+-----------------------------------------------------+
| Keuangan: donut Outcome per kategori (hover) · tren pemasukan vs pengeluaran per bulan      |
+---------------------------------------------------------------------------------------------+
| Plan vs Actual (harian | mingguan | bulanan)                                                  |
|  Skor kepatuhan 78% · Blok Plan berhasil 3/5 · Mulai rata-rata +14m (info)                  |
|  Produktif   88%  -60m   ·  Terbuang (Bad) 70% ≤100% berhasil  ·  Istirahat  Netral 27% -110m|
|  Hari tanpa Plan untuk suatu item tidak ikut rata-rata mingguan/bulanan (tampil jumlah hari) |
|                                                  [Ekspor CSV] [Ekspor PNG]                  |
+---------------------------------------------------------------------------------------------+
Layanan analitik mati: kartu diganti "Layanan analitik tidak aktif" + [Coba lagi].
```

---

## 7. Habits (`/habits`)

```
( Hari ini | Mingguan | Heatmap )                                       [+ Habit baru]
Progress hari ini  ▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░░░  60%   (6 dari 10 berlaku)
+--------------------------------------------------------------------------------------+
| [x] Deep work 5h        durasi   3j10m / 5j     ▓▓▓▓▓▓░░░░   (otomatis dari tag)    |
| [ ] Read 10p            angka    [ 4 ] / 10  [-][+]                                 |
| [x] Journal             centang  (otomatis dari jurnal)                             |
| ...                                                                                  |
+--------------------------------------------------------------------------------------+
Form habit baru
+--------------------------------------------+
| Nama [.............]  Tipe (centang|angka|durasi)   |
| Target [ ] Satuan [ ]   Hari berlaku [S S R K J S M]|
| Tautkan tag: [Deep Work x] [+ pilih tag]            |
|              [+ Buat tag baru → nama, kategori]     |
|                      [Batal]   [Simpan]            |
+--------------------------------------------+
```

---

## 8. Jurnal (`/journal`)

```
+----------------------+--------------------------------------------+------------------------+
| Kalender mini        | 02 Des 2026                    Tersimpan ✓ | Ringkasan otomatis     |
| ● hari ada entri     | Mood: [Motivated ▾]                        | Time map (donut+strip) |
| Daftar entri         | Pencapaian (Wins)                          | Task selesai: 3        |
|  02 Des  Motivated   |  • ...                                     | Habit: 60%             |
|  01 Des  Normal      | Pelajaran                                  | Pengeluaran: Rp ...    |
|  ...                 |  ...                                       | Project/Area disentuh  |
| [Review minggu ini]  | Rencana besok                              |                        |
|                      |  ...                                       |                        |
|                      | ------ Editor bebas (Markdown) ---------   |                        |
+----------------------+--------------------------------------------+------------------------+
Review mingguan/bulanan: statistik waktu, habit, pengeluaran, mood rata-rata, wins terkumpul, kolom refleksi.
Section: teks / daftar / checklist; section bawaan boleh dihapus dan diurutkan ulang; Mood selalu ada.
```

---

## 9. Expenses (`/expenses`)

```
( Overview | Income | Outcome | Reserved | Kalender )         [+ Transaksi]   [Filter ▾] [Cari]
+------------------------------------+---------------------------------------------------+
| Ringkasan bulan                    | Budget per kategori                               |
| Income    Rp 5.250.000             | Food & Drinks   ▓▓▓▓▓▓▓░░░  72%  sisa Rp 420.000  |
| Outcome   Rp 2.850.000             | Shopping        ▓▓▓▓▓▓▓▓▓▓ 113%  ● merah          |
| Reserved  Rp 500.000               | Entertainment   ▓▓▓▓▓▓▓▓░░  88%  ● kuning         |
| (donut Outcome, hover detail)      | Reserved dihitung sebagai pemakaian budget       |
| kategorinya; tanpa carry-over; tanpa budget total |
| Reserved otomatis bulan lalu (Savings): Rp 1.134.500 [edit/hapus] |
| 🔒 Bulan lampau terkunci (tambah/hapus/pulihkan/budget ditolak) |
+------------------------------------+---------------------------------------------------+
| Name | Date | Flow | Category | Amount | Proof | Description                              |
| ...                                                                                     |
+-----------------------------------------------------------------------------------------+
Form transaksi: nama, tanggal, flow (Income/Outcome/Reserved), kategori (banyak, satu primer),
jumlah IDR, deskripsi, bukti (unggah), Project/Area.
```

---

## 10. Tasks (`/tasks`)

```
( List | Kanban | Kalender )   Grup: (Status | Priority)   [Filter ▾]   [+ Task]
Kanban by Status
+----------+-------------+----------+------------+-----------+
| Inbox    | In progress | Hold     | Completed  | Canceled  |
| [kartu]  | [kartu]     |          | [kartu]    |           |
| ...      | Revisi bab 1|          |            |           |
+----------+-------------+----------+------------+-----------+
List dengan subtask bertingkat
 [ ] Susun outline laporan            High   Project: Laporan Magang      est 2j   ▸ 2/3
   [x] Kumpulkan data
   [ ] Tulis bab analisis                                                  ▸ 0/1
       [ ] Buat diagram alur
Ubah/hapus seri berulang: dialog cakupan ( ) Task ini  ( ) Task ini dan seterusnya  ( ) Semua task.
Menyelesaikan induk menyelesaikan semua turunan (Canceled tetap Canceled).
Detail task: judul, status, prioritas, due (tanggal/jam), estimasi, catatan (Markdown),
checklist, subtask, Project/Area, ulang [Everyday | Every Week] + Repeat until [tanggal],
[Jadwalkan ke kalender] (seret ke kalender membuat blok Plan tertaut).
```

---

## 11. Resources (`/resources`)

```
( Pinned | Overview | Reviewed | To Review | Inbox | Tabel )         [+ Resource]  [Cari ...]
+----------------+----------------+----------------+
| [thumbnail]    | [thumbnail]    | [thumbnail]    |    kartu: judul, domain, tipe, status, 📌
| Judul          | Judul          | Judul          |
| domain · Study | domain · AI    | domain · Video |
| ● Reviewed  📌 | ● Inbox        | ● In reviewing |
+----------------+----------------+----------------+
Tambah: tempel URL → judul/deskripsi terisi otomatis (jika ada internet).
Peringatan: "URL ini sudah ada di Resources: [lihat]".
Detail: catatan Markdown, tag bebas, tipe, status, tombol pin, Project/Area. Date = tanggal ditambahkan (otomatis, dapat diubah).
```

---

## 12. PARA (`/para`)

```
( Projects | Areas | Resources | Archives )
Projects                                         [+ Project]
| Laporan Magang   Active   Area: Karier    Due 20 Des   Waktu: 14j20m (7 hari) | 5 task |
Detail Project
+------------------------------------------------------------------------------+
| Laporan Magang · Active · Area: Karier        [Arsipkan] (tanya task terbuka) |
| Tab: Tasks | Resources | Jurnal terkait | Transaksi | Waktu                  |
| Total waktu (blok Actual tertaut): minggu ini 6j10m · total 14j20m           |
+------------------------------------------------------------------------------+
Archives: daftar semua item berarsip + [Pulihkan].
```

---

## 13. Settings (`/settings`)

```
+------------------+-------------------------------------------------------------+
| Umum             | Tag & Kategori                                              |
| Tampilan         |  Kategori: [Produktif ●] [Perawatan & Rutin ●] [Istirahat ●]|
| Tag & Kategori ◂ |            [Terbuang ●] [Lainnya ●] [+ kategori]            |
| Aturan Waktu     |  Tag: Deep Work  kategori Produktif  ikon 🎯  warna ●       |
| Habit            |       aktivitas: [coding] [menulis] [analisis] [+]          |
| Streak           |       [x] Tag tidur (Tidur)                                 |
| Jurnal           +-------------------------------------------------------------+
| Kategori & Budget| Aturan Waktu (hijau/merah, tanpa kuning)                       |
| Tipe Resource    |  Tag/Kategori [Deep Work ▾]  Jenis (At Least | At Most)     |
| Dashboard        |  Menit [ 240 ]  Periode (Harian | Mingguan)  [x] Aktif      |
| Korelasi         |  [+ Aturan]                                                 |
| Pintasan         +-------------------------------------------------------------+
| Backup & Export  | Tampilan: tema (Sistem|Terang|Gelap), aksen, lebar Actual   |
| Sampah           |           pada Realization [75%]                            |
| Tentang          | Umum: nama aplikasi, zona waktu, awal minggu                |
+------------------+-------------------------------------------------------------+
Streak: aturan default (aktivitas apa pun, termasuk membuka aplikasi) atau preset (nama dapat diganti, gerbang AND/OR,
  kondisi: N habit | habit tertentu | ≥1 transaksi | jurnal tersimpan | ≥N menit tag terpilih | ≥N task selesai).
  Paling banyak satu preset aktif. Perubahan berlaku sejak saat itu.
Pintasan: daftar aksi + tombol ubah, deteksi bentrok.
```

---

## 14. Sampah (`/trash`)

```
Sampah (item dihapus permanen setelah 30 hari)
+---------------------------------------------------------------------------------------+
| Jenis     | Nama                          | Dihapus        | Sisa  | Aksi               |
| Task      | Bayar internet                | 28 Nov 2026    | 26 hr | [Pulihkan] [Hapus] |
| Resource  | Tutorial SQL join             | 20 Nov 2026    | 18 hr | [Pulihkan] [Hapus] |
| Transaksi | Kopi susu                     | 02 Des 2026    | 30 hr | [Pulihkan] [Hapus] |
+---------------------------------------------------------------------------------------+
Dapat dibuka dari Settings → Sampah dan command palette (bukan item sidebar).
```

---

## 15. Command palette (`Ctrl+K`)

```
+--------------------------------------------------+
| > cari atau ketik perintah...                    |
|--------------------------------------------------|
| Halaman         Dashboard · Kalender · Insights  |
| Buat            Task · Transaksi · Jurnal · Blok |
| Timer           Mulai timer · Stop timer         |
| Cari            hasil dari task/resource/jurnal  |
| Lainnya         Ganti tema · Buka Sampah         |
+--------------------------------------------------+
```
