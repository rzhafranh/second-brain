# Prompt 9 — Daily Journal: penguatan fungsional selesai, gerbang UI belum penuh

Database pribadi tidak dimigrasikan. Prompt 7 dan Prompt 10 tetap belum selesai.

## Pekerjaan yang ditutup

- Autosave entri/refleksi satu request aktif; snapshot berikutnya dikirim setelah sebelumnya selesai, tidak menimpa ketikan terbaru dengan respons lama. Key form tanggal stabil selama pembuatan entri.
- Draft localStorage sebelum debounce; termasuk draft tanpa mood. Reload memulihkan draft. Request gagal menampilkan status gagal dan Retry. Save sukses menghapus draft. Browser unload memperingatkan perubahan belum tersimpan; link, tanggal/periode/pencarian dan command palette menahan navigasi saat kotor/request aktif. Setelah tersimpan pengguna mengulang navigasi.
- Hapus entri menahan operasi jika ada perubahan belum tersimpan; setelah sukses membuka Sampah agar form lama tidak melanjutkan penulisan ke entri terhapus.
- Purge menghapus metadata lampiran secara transaksional; file yatim dibersihkan di luar transaksi dengan grace satu hari. Tidak ada rollback DB yang meninggalkan referensi ke file yang baru dihapus. File terkunci Windows dicoba lagi pada maintenance berikutnya.
- Maintenance dipanggil dari shell saat startup, tiap 60 detik dan fokus window; server menjalankan maintenance harian per tanggal lokal/instance DB. Catch-up review tidak menimpa refleksi.
- Upload PNG/JPEG/WebP ≤10 MB, MIME/magic header sesuai, decode Sharp maksimal 40 juta piksel, nama Windows aman, retrieval filename ULID saja.
- Markdown ditokenisasi: HTML mentah, gambar eksternal/reference-style/lintas entri, tautan skema berbahaya ditolak. Kode yang memuat HTML tetap boleh.
- FTS update/restore, nilai section template yang dihapus tetap tersimpan, lampiran purge/path traversal diuji. Label jurnal di Sampah global diperbaiki.
- Ringkasan pengeluaran membaca Outcome nyata dari Expenses, bukan placeholder nol.

## Bukti terbaru

| Pemeriksaan | Hasil |
|---|---|
| Vitest | 161/161 |
| pytest | 3/3; satu peringatan deprecation dependency |
| TypeScript / ESLint | Lulus |
| E2E seluruh aplikasi | 25/25 |
| E2E Journal setelah perubahan terakhir hapus→Sampah | 4/4 |
| E2E resilience setelah idempotency create ditambahkan | 4/4, termasuk respons POST hilang sesudah commit |
| Visual Journal | 6/6: matriks 4 + slow-loading/keyboard/target 2 |
| Build produksi setelah perubahan terakhir | Lulus |

20 screenshot: `docs/ui-shots/journal-{editor,week,month,trash,settings}-{light,dark}-{1024,1280}.png`. Semua state matriks dilihat melalui empat contact sheet `journal-audit-{light,dark}-{1024,1280}.png`; beberapa gambar juga diperiksa ukuran penuh. Tidak ada overflow horizontal atau galat konsol pada test Journal. Target kontrol editor ≥32 px, urutan Tab judul→mood dan posisi toolbar stabil setelah load diuji di kedua lebar. Test ini tidak mengukur CLS seluruh konten.

## UI_SPEC §12 — hasil audit, bukan klaim seluruhnya lulus

| Butir | Status |
|---|---|
| Satu judul halaman di header | Lulus |
| Padding, tanpa scroll horizontal | Lulus pada matriks |
| Toolbar satu baris, ≤3 kelompok, ≤1 utama | Lulus |
| Kontrol bergaya | Lulus pada state gambar; checklist menggunakan styling shared |
| Format tanggal/durasi/uang | Lulus, memakai formatter shared |
| Baris shared/menu/konfirmasi hapus | Sebagian: shared ListRow dan konfirmasi ada; aksi Settings template masih inline |
| Selected/kontras AA | Selected shared; kontras belum diverifikasi dengan pengukuran otomatis |
| Empty state tertulis | Lulus entri, Sampah dan ringkasan tanpa aktivitas |
| Settings langsung berlaku + toast | Lulus pola; antrean update skor mood cepat belum diuji |
| Skala jarak/font | Token shared; belum audit ukuran seluruh kontrol Settings |
| Fokus keyboard/aria-label | Lulus pemeriksaan fokus editor, label tombol reorder; belum audit menyeluruh |
| Gerak/hover/reduced-motion | Editor tanpa animasi baru, mewarisi shared; audit global tetap Prompt 7 |
| Layout shift | Sebagian: skeleton/toolbar stabil diuji; CLS seluruh konten belum diukur |
| Screenshot kedua ukuran/tema diperiksa | Lulus, 20 gambar melalui contact sheet dan spot-check ukuran penuh |

## Batas yang masih harus dinyatakan

- Layout entri kini tiga panel 240/fleksibel (maks 720)/280 pada lebar memadai, dan bertumpuk dengan ringkasan drawer pada layar sempit. Screenshot editor light 1280 dan dark 1024 diregenerasi serta diperiksa setelah perbaikan; field teks memenuhi lebar dan pemicu drawer tidak lagi menimpa field. Aksi template masih belum menu; pengukuran kontras/CLS penuh belum selesai. Tidak menutup utang ini hanya dengan memindahkannya ke Prompt 7.
- Draft lokal bukan sinkronisasi multitab, dan bergantung storage browser tidak dibersihkan. Create menggunakan ULID stabil dari klien agar retry setelah respons hilang mengubah entri yang sama, bukan membuat duplikat; diuji melalui route.fetch lalu abort sesudah commit.
- Menghapus gambar dari Markdown tidak langsung menghapus lampiran milik entri; lampiran dipertahankan sampai entri dipurge. File yatim pasca-purge dibersihkan pada maintenance berikutnya setelah grace, bukan janji penghapusan sinkron.
- Audit npm: empat moderate di rantai dev drizzle-kit/esbuild-kit/esbuild, nol pada `--omit=dev`; tidak force-upgrade. Warning React script pada test shell berasal di luar halaman Journal dan masih tercatat.

Dengan demikian risiko autosave/maintenance utama sudah ditangani dan diuji, tetapi **Prompt 9 belum dinyatakan tuntas sepenuhnya** sampai sisa gerbang UI ditutup.
