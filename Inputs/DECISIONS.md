# Catatan keputusan

Prompt 6: Resources tersedia (bukan placeholder). Pin independen status; To Review = Not reviewed + In reviewing. Date mengikuti tanggal lokal saat create dan bisa diedit. Metadata publik timeout 5 detik, fallback URL, duplikat memberi peringatan tanpa menolak. FTS nama/deskripsi/Markdown/tag dengan sorot teks aman. Arsip berbeda dari Sampah 30 hari; catatan editor Markdown textarea pada halaman tersendiri. Rincian keamanan fetch/migrasi di docs/DECISIONS.md.

Prompt 5: arsip task memakai archived_at, bukan Sampah. Seri horizon tiga bulan; job startup/harian dan lazy harian; status antar-occurrence tidak merambat. Plan dari panel task memakai estimasi/fallback 60 menit dan meminta tag. Text editor Markdown sederhana. Template subtask/checklist pada pembuatan seri tersedia API; UI menambah subtask/checklist setelah task dibuat. Migrasi pribadi eksplisit dengan backup, tidak saat build.

Catatan teknis implementasi berada di [`../docs/DECISIONS.md`](../docs/DECISIONS.md).
Keputusan perilaku Prompt 2 (rincian dan alasan di log teknis):

- Interval `[start,end)`; zona waktu ambigu/tidak ada akibat DST ditolak, bukan ditebak.
- Fill menghitung komponen rentang terhalang dan ekor masa depan sebagai bagian dilewati.
- Edit kelompok split menyatukan batas luar kelompok, menerapkan patch, lalu membelah ulang; hapus kelompok default ya.
- Nilai statistik tak terdefinisi `null`; rasio 4 desimal, keterlambatan 1 desimal mengikuti golden file.
- Tag terpakai tidak dapat dihapus, tetapi boleh diarsip; tag arsip tidak boleh untuk blok baru.

Prompt 3: Realization benar-benar baca-saja; pindah/resize yang gagal tetap pada posisi lama. Drag kelompok split meminta cakupan lewat form. Hapus meminta konfirmasi karena Undo dilarang pada scope ini. Panel task/aturan dan pemilih relasi lengkap menunggu modul terkait; tidak menampilkan data simulasi. Sample kalender hanya diimpor ke SQLite test sementara, bukan data pribadi. Lebar Actual diatur 50–90% melalui Settings.

Prompt 4: Undo/Redo 50 langkah per sesi proses server (Replace/Timpa 10 detik), tidak menimpa data tab lain. Pengingat timer hanya saat browser terbuka, reminder tertinggal diringkas satu toast. Stop gagal mempertahankan timer. Shift+klik memilih banyak; Ctrl+D menyalin ke setelah durasi; template preview dihitung ulang saat Apply. Aturan hanya Actual, hijau/merah. Task auto-status/pemilih entitas menunggu modul Tasks/PARA. Penjelasan Prompt 3 tentang belum ada Undo/aturan kini digantikan implementasi Prompt 4.
