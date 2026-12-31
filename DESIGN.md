---
version: alpha
name: Kampung Ramadan
description: Sistem desain Ramadan Planner 2027 — latar mint sangat pucat, kartu putih membulat berbayangan lembut, hijau teal dalam sebagai warna utama, aksen emas/amber, dan banner hero teal gelap berilustrasi masjid berkubah emas, lentera gantung, sabit, serta siluet palem.
colors:
  canvas: "#EEF6F0"
  surface: "#FFFFFF"
  surface-raised: "#FFFFFF"
  surface-sunken: "#E2EFE5"
  ink: "#14332A"
  ink-secondary: "#4C665C"
  ink-muted: "#7A9186"
  primary: "#0E6B5C"
  primary-deep: "#084C40"
  primary-soft: "#D9EEE3"
  accent: "#C98A1B"
  accent-soft: "#FAEDD2"
  accent-deep: "#8A5E0E"
  hairline: "#DCE8DE"
  hairline-strong: "#BFD3C4"
  danger: "#B3382E"
  success: "#1E7B4F"
  night-canvas: "#0C1F1A"
  night-surface: "#122A23"
  night-ink: "#EAF3EC"
  night-muted: "#8FA89A"
  night-hairline: "#214036"
typography:
  display:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.01em
  h2:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 1.375rem
    fontWeight: 700
    lineHeight: 1.25
  h3:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 1rem
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.8125rem
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.45
  numeric:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
rounded:
  sm: 8px
  md: 12px
  lg: 20px
  xl: 28px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  section: 48px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    padding: 10px 18px
  button-quiet:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: 10px 16px
  chip:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.pill}"
    padding: 6px 12px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 10px 12px
  nav-item-active:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
  text-secondary:
    textColor: "{colors.ink-secondary}"
  text-muted:
    textColor: "{colors.ink-muted}"
  badge-accent:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-deep}"
    rounded: "{rounded.pill}"
    padding: 4px 10px
  countdown-chip:
    backgroundColor: "{colors.accent}"
    textColor: "#2E2103"
    rounded: "{rounded.pill}"
    padding: 6px 12px
  divider:
    backgroundColor: "{colors.hairline}"
    height: 1px
  divider-strong:
    backgroundColor: "{colors.hairline-strong}"
    height: 1px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    padding: 10px 18px
  status-success:
    textColor: "{colors.success}"
  page-night:
    backgroundColor: "{colors.night-canvas}"
    textColor: "{colors.night-ink}"
  card-night:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.lg}"
    padding: 20px
  text-night-muted:
    textColor: "{colors.night-muted}"
  divider-night:
    backgroundColor: "{colors.night-hairline}"
    height: 1px
---

## Overview

Ramadan Planner adalah pendamping Ramadan harian yang terasa ringan dan
akrab: latar mint sangat pucat, kartu putih membulat dengan bayangan lembut,
hijau teal dalam, dan aksen emas/amber. Satu elemen tanda tangan visual:
banner hero teal gelap berilustrasi masjid berkubah emas, lentera gantung,
sabit, dan siluet palem, dengan chip countdown kapital kecil, pil status
lentera, dan tombol "Kampung 3D". Di luar hero, antarmuka bersih dan
bersahabat — ikon SVG garis kecil di judul kartu dan tombol, tanpa emoji
sebagai ikon, tanpa gradien ungu, tanpa statistik hiasan.

Register: produk. Bahasa Indonesia santai ("kamu"). Hari Ramadan terpilih
adalah kontrol global tunggal di bawah hero ("1 Ramadan — Senin, 8 Februari
2027 · Rencana" dengan panah dan tombol "Pilih hari"), bukan diulang di
tiap kartu.

## Colors

Kanvas mint sangat pucat (`canvas`) dengan kartu putih bersih (`surface`)
berbayangan lembut satu tingkat dan garis rambut kehijauan (`hairline`).
Hijau teal dalam (`primary`, `primary-deep`) adalah warna utama: header,
tombol, chip ibadah aktif, dan status selesai. Emas/amber (`accent`) untuk
chip countdown, kubah dan lentera di ilustrasi, penanda Magrib, dan detail
kecil. Teks memakai tiga tingkat kehijauan: `ink`, `ink-secondary`,
`ink-muted`. Mode gelap adalah teal sangat gelap (`night-*`) dengan aksen
emas yang sama.

## Typography

Dua keluarga huruf saja: serif Georgia untuk judul hero dan angka besar,
sans sistem untuk antarmuka, judul kartu, dan navigasi. Tanpa font eksternal
agar aplikasi tetap ringan dan bisa dibuka offline. Semua angka uang, jam,
dan statistik memakai `tabular-nums`. Label memakai kalimat biasa, kecuali
chip countdown di hero yang kapital kecil berjarak huruf seperti penanda
hari. Panjang baris teks dibatasi ±65ch.

## Layout

Ritme spasi 8pt: 4/8/12/16/24/32/48. Kontainer terpusat maksimal 1180px.
Header atas putih: logo sabit + "Ramadan Planner", tab Beranda / Ibadah /
Menu / Keuangan / Mudik / Rekap, tombol kota, tombol Panduan (?), dan tombol
Pengaturan (gear). Beranda desktop: hero lebar penuh, header hari terpilih,
lalu baris tiga kartu (Jadwal salat | Ibadah harian | Tilawah) dan kartu
Menu hari terpilih yang lebar di bawahnya. Di mobile, semua menumpuk vertikal
satu kolom dengan navigasi bawah berisi ikon SVG garis + label; target
sentuh minimal 44px; tidak ada scroll horizontal pada lebar 360px dan hero
tidak terpotong ekstrem.

## Elevation & Depth

Kartu putih terangkat dari latar mint dengan bayangan lembut satu tingkat
plus garis rambut tipis. Modal memakai bayangan yang lebih dalam. Radius
bersarang mengikuti rumus radius dalam = radius luar − padding.

## Shapes

Sudut membulat besar (20px kartu, 28px hero), pil penuh untuk tombol dan
chip, 12px untuk input. Ikon adalah SVG garis 1.5px satu bobot yang
digambar inline; emoji tidak dipakai sebagai ikon fungsional. Di Beranda,
ibadah harian tampil sebagai chip toggle pil (aktif = hijau teal penuh);
di tab Ibadah, daftar baris dengan lingkaran centang yang terisi hijau.

## Components

- **Header**: putih, logo sabit emas + nama, tab pil (aktif teal), tombol
  kota berbentuk pil, ikon Panduan dan Pengaturan dalam lingkaran.
- **Hero**: banner teal gelap, teks di kiri, adegan SVG masjid berkubah
  emas + menara + lentera gantung + sabit + palem di kanan/bawah; chip
  countdown emas kapital kecil, pil "x dari 8 lentera menyala", tombol
  "Kampung 3D".
- **Header hari**: "1 Ramadan — Senin, 8 Februari 2027 · Rencana", panah
  prev/next dalam lingkaran putih, tombol "Pilih hari" membuka grid 1–30.
- **Jadwal salat**: daftar enam waktu dalam kartu (nama kiri, jam tabular
  kanan), Magrib ditegaskan emas, waktu berikutnya ditandai teal; label
  "perkiraan" kecil.
- **Ibadah harian (Beranda)**: penghitung x/8 dan delapan chip toggle pil
  berikon yang bisa diklik langsung; chip aktif hijau teal.
- **Tilawah**: donut persen besar di tengah kartu, halaman terbaca dari
  target, saran halaman per hari.
- **Menu hari terpilih**: kartu lebar, sahur/takjil/berbuka, tombol
  "Ubah menu".
- **Tombol**: keadaan lengkap — hover, focus-visible dengan cincin jelas,
  active mengecil ke skala 0.97, disabled meredup. Transisi 120–180ms
  ease-out, tidak pernah ease-in.
- **Modal**: muncul 200ms, fokus terperangkap, bisa ditutup dengan Escape.
- **Toast**: singkat, di bawah, tidak menutupi navigasi.

## Do's and Don'ts

- Lakukan: latar mint pucat + kartu putih; satu aksi utama per kartu; ikon
  SVG satu bobot; angka tabular; spasi kelipatan 8; kontras teks minimal
  WCAG AA.
- Jangan: emoji sebagai ikon; gradien ungu/indigo; statistik hiasan tanpa
  sumber; bayangan tebal berlapis; animasi lambat di aksi yang sering
  dipakai; mengulang kontrol hari/tanggal di dalam kartu; memakai nama,
  logo, ilustrasi, atau teks merek lain.
