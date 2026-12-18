# DESIGN_TOKENS.md

**Klasifikasi: INTERNAL**

Token visual untuk semua agent (bukan hanya satu alat desain). Terapkan sebagai CSS variables di `apps/web/src/app/globals.css` dan petakan ke Tailwind. Gaya: minimalis seperti Notion (`requirements.md` Bagian 7). Semua pasangan teks/latar di bawah sudah diperiksa kontrasnya (WCAG AA >= 4.5:1; angka rasio di kolom Kontras).

## Tipografi

| Token | Nilai |
|---|---|
| `--font-body` | `"Inter", system-ui, sans-serif` |
| `--font-heading` | `"Raela Grotesque", "Inter", system-ui, sans-serif` (file OTF/TTF dari pemilik di `apps/web/public/fonts/`; **sampai ada, Inter**) |
| Skala (px / baris) | 12/16 kecil, 14/20 isi, 16/24 isi besar, 20/28 subjudul, 24/32 judul halaman |
| Bobot | 400 isi, 500 label, 600 judul |
| Lebar baca maksimum teks panjang | 72ch |

## Warna (CSS variables)

```css
:root {                                   /* terang */
  --bg: #FFFFFF;  --bg-subtle: #F7F8FA;  --border: #E4E7EB;
  --text: #1F2933;  --text-muted: #52606D;
  --accent: #3E5C76;  --accent-contrast: #FFFFFF;      /* biru-abu netral, dapat diubah di Settings */
  --ok: #1B7A34;  --bad: #C92A2A;                       /* aturan waktu: hijau / merah (tanpa kuning) */
  --budget-warn: #B7791F;  --budget-over: #C92A2A;      /* budget: >=80% / >=100% */
}
:root[data-theme="dark"] {                /* gelap; default mengikuti sistem */
  --bg: #16191D;  --bg-subtle: #1D2126;  --border: #2E343C;
  --text: #E6EAEE;  --text-muted: #A5B0BC;
  --accent: #9DB4C8;  --accent-contrast: #16191D;
  --ok: #69DB7C;  --bad: #FF8787;
  --budget-warn: #F0C36D;  --budget-over: #FF8787;
}
```

## Warna kategori tag (latar pastel / teks)

| Kategori (`kind`) | Terang latar / teks | Kontras | Gelap latar / teks | Kontras | Warna solid (chart) |
|---|---|---|---|---|---|
| Produktif (`productive`) | `#E3EBFF` / `#1E3A8A` | 8.7 | `#1E2A52` / `#C5D4FF` | 9.4 | `#4C6EF5` |
| Perawatan & Rutin (`maintenance`) | `#FFEAD2` / `#7A3E00` | 7.1 | `#4A2A08` / `#FFD8A8` | 9.6 | `#FFA94D` |
| Istirahat (`rest`) | `#ECEEF0` / `#3F4650` | 8.2 | `#2E343C` / `#D0D5DB` | 8.5 | `#868E96` |
| Terbuang (`wasted`) | `#FFE0E0` / `#8A1C1C` | 7.5 | `#5A1A1A` / `#FFC9C9` | 9.0 | `#FA5252` |
| Lainnya (`neutral`) | `#DDF7EE` / `#0B5D45` | 7.0 | `#0F4A38` / `#B2F2DC` | 8.1 | `#38D9A9` |

Teks isi `--text` di atas `--bg`: 14.8 (terang), 14.6 (gelap). `--text-muted`: 6.5 / 8.0. `--ok`: 5.4 / 10.1. `--bad`: 5.5 / 7.6. `--accent` di atas putih: 7.0. Warna tidak boleh menjadi satu-satunya penanda: status selalu disertai teks atau ikon.

## Bentuk dan jarak

| Token | Nilai |
|---|---|
| `--radius` | 6px (kartu 8px) |
| Garis | 1px `--border`; hampir tanpa bayangan |
| Jarak | skala 4px: 4, 8, 12, 16, 24, 32 |
| Target klik minimum | 32px |
| Sidebar | 240px; diciutkan 56px (ikon saja) |

## Kalender

| Token | Nilai |
|---|---|
| Tinggi per jam | 72px (12px per 10 menit) |
| Garis jam / 10 menit | tebal / tipis memakai `--border` |
| Garis "sekarang" | 2px `--bad` |
| Area setelah sekarang (Actual) | arsir diagonal `--bg-subtle`, tidak dapat diklik |
| Gap (Actual tak tercatat) | garis putus-putus tipis |
| Blok Plan di Realization | lebar penuh, tepi putus-putus |
| Blok Actual di Realization | lebar 75% (50-90%), rata kanan, tepi solid |
| Rentang timer terkunci | merah `--bad` berkedip (`@keyframes` 1.2 detik); dengan `prefers-reduced-motion`: merah statis + label "Timer" |

## Gerak dan aksesibilitas

Transisi <= 150 ms. Fokus terlihat (outline 2px `--accent`). Seluruh chart punya tooltip hover dan teks alternatif. Tema: sistem (default), terang, gelap.
