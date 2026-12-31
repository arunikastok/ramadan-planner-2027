---
version: alpha
name: Kampung Ramadan
description: Sistem desain Ramadan Planner 2027 — latar mint sangat pucat, kartu putih flat radius 18-20, teal gelap sebagai warna utama, emas hanya di hero dan amber Magrib, banner hero gradien teal-ke-navy berilustrasi masjid berkubah emas.
colors:
  canvas: "#EDF3EE"
  surface: "#FFFFFF"
  surface-raised: "#FFFFFF"
  surface-sunken: "#E4F3E6"
  ink: "#12211D"
  ink-secondary: "#5F6F68"
  ink-muted: "#84948B"
  primary: "#06594D"
  primary-deep: "#074F45"
  primary-soft: "#DDF0E1"
  link: "#0B6B5C"
  accent: "#E4B45C"
  accent-soft: "#FBEFD2"
  accent-deep: "#8A5A12"
  gold-text: "#D9A94E"
  tone-mint: "#DDF0E1"
  tone-lavender: "#E6E2F5"
  tone-peach: "#FBE7D6"
  hairline: "#DFE9DF"
  hairline-strong: "#C9DACB"
  danger: "#B3382E"
  success: "#1E7B4F"
  night-canvas: "#0B1A17"
  night-surface: "#122622"
  night-ink: "#EAF3EC"
  night-muted: "#8FA89A"
  night-hairline: "#214036"
typography:
  display:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 3.375rem
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: -0.01em
  h1:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 2.375rem
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: -0.02em
  h2:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 1.6875rem
    fontWeight: 800
    lineHeight: 1.2
  h3:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 1.0625rem
    fontWeight: 750
    lineHeight: 1.35
  body:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.9375rem
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.875rem
    fontWeight: 650
    lineHeight: 1.4
  caption:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.8125rem
    fontWeight: 500
    lineHeight: 1.45
  eyebrow:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 0.75rem
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: 0.12em
  numeric:
    fontFamily: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif
    fontSize: 1.3125rem
    fontWeight: 800
    lineHeight: 1.2
    fontFeature: "tnum"
rounded:
  sm: 9px
  md: 11px
  lg: 19px
  xl: 20px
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
    padding: 23px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: 11px 18px
  button-mint:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.md}"
    padding: 11px 18px
  button-quiet:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 11px 18px
  chip:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.pill}"
    padding: 4px 12px
  input:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 10px 12px
  nav-item-active:
    backgroundColor: "{colors.primary-soft}"
    textColor: "{colors.primary-deep}"
    rounded: 10px
    padding: 9px 14px
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
  text-secondary:
    textColor: "{colors.ink-secondary}"
  text-muted:
    textColor: "{colors.ink-muted}"
  link:
    textColor: "{colors.link}"
  badge-accent:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-deep}"
    rounded: "{rounded.pill}"
    padding: 3px 10px
  hero-eyebrow:
    textColor: "{colors.gold-text}"
  hero-pill:
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: 8px 18px
  icon-box-mint:
    backgroundColor: "{colors.tone-mint}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.sm}"
  icon-box-lavender:
    backgroundColor: "{colors.tone-lavender}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.sm}"
  icon-box-peach:
    backgroundColor: "{colors.tone-peach}"
    textColor: "{colors.primary-deep}"
    rounded: "{rounded.sm}"
  divider:
    backgroundColor: "{colors.hairline}"
    height: 1px
  divider-strong:
    backgroundColor: "{colors.hairline-strong}"
    height: 1px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    padding: 11px 18px
  status-success:
    textColor: "{colors.success}"
  page-night:
    backgroundColor: "{colors.night-canvas}"
    textColor: "{colors.night-ink}"
  card-night:
    backgroundColor: "{colors.night-surface}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.lg}"
    padding: 23px
  text-night-muted:
    textColor: "{colors.night-muted}"
  divider-night:
    backgroundColor: "{colors.night-hairline}"
    height: 1px
---

## Overview

Ramadan Planner adalah pendamping Ramadan harian yang lega, bersih, dan
modern-fintech: latar mint sangat pucat, kartu putih flat (border hijau
pucat, hampir tanpa bayangan), teal gelap, dan satu elemen teal gelap solid
per tampilan. Emas hanya muncul di hero dan sebagai amber pada kolom
Magrib. Satu elemen tanda tangan visual: banner hero gradien teal-ke-navy
berilustrasi masjid berkubah emas, sabit krem, untaian lentera, dan siluet
palem, dengan eyebrow countdown emas dan dua pil garis emas ("x dari 8
lentera menyala" dan "Kampung 3D"). Di luar hero, antarmuka bersih —
ikon SVG garis tipis monokrom dalam kotak pastel kecil, tanpa emoji
sebagai ikon.

Register: produk. Bahasa Indonesia santai ("kamu"). Hari Ramadan terpilih
adalah kontrol global tunggal: judul "1 Ramadan" besar dengan tanggal di
bawahnya, panah dan tombol "Pilih hari" di kanan.

## Colors

Kanvas mint sangat pucat (`canvas`) dengan kartu putih bersih (`surface`)
berborder hijau pucat (`hairline`), flat tanpa bayangan. Teal gelap
(`primary`, `primary-deep`) adalah warna utama: logo, tombol, chip
tercentang, kartu statistik gelap. Isian mint (`primary-soft`) untuk tab
aktif, chip selesai, dan tombol mint. Emas (`accent`, `gold-text`) hanya
di hero; amber (`accent-soft` + `accent-deep`) hanya untuk kolom Magrib.
Kotak ikon kartu memakai pastel bergantian: mint, lavender, peach. Teks
tiga tingkat: `ink`, `ink-secondary`, `ink-muted`; tautan `link`. Mode
gelap adalah teal sangat gelap (`night-*`), tombolnya hanya di Pengaturan.

## Typography

Sans sistem untuk semuanya kecuali judul hero yang serif Georgia. Tanpa
font eksternal agar ringan dan bisa dibuka offline. Judul tab ±38px bold,
judul hari ±27px, judul kartu ±17px bold, isi 13–15px, meta 12–13px,
eyebrow 11–12px uppercase berjarak huruf 0.12em. Semua angka uang, jam,
dan statistik memakai `tabular-nums`.

## Layout

Kolom konten maksimal 1200px terpusat, gap antar kartu 18–20px, padding
kartu 22–24px. Header bar putih penuh ±72px: logo kotak teal bersabit
emas + wordmark dua warna, tab ikon+label di tengah (aktif latar mint),
tombol kota pil, ikon Panduan polos, tombol Pengaturan kotak. Beranda
desktop: hero ±250px, header hari, strip jadwal salat selebar penuh
(blok kiri + 6 kolom waktu), lalu tiga kartu sama lebar (Ibadah harian |
Tilawah | Menu). Tab lain: eyebrow, H1, header hari (kecuali Mudik dan
Rekap), lalu kartu-kartu pola yang sama. Mobile: satu kolom, navigasi
bawah, hero pendek dengan adegan pita di bawah teks, strip jadwal menjadi
grid 3 kolom, target sentuh memadai, tanpa scroll horizontal di 360px.

## Elevation & Depth

Flat: kartu dibedakan dari latar oleh border 1px hijau pucat, bukan
bayangan. Hanya modal dan toast yang memakai bayangan dalam. Radius
bersarang mengikuti rumus radius dalam = radius luar − padding.

## Shapes

Kartu radius 18–20px, tombol dan chip checkbox radius 11px, kotak ikon
34px radius 9, pil penuh hanya untuk penghitung, tombol kota, dan pil
hero. Ikon SVG garis 1.5px satu bobot; emoji tidak dipakai sebagai ikon.
Checkbox kotak membulat kecil yang terisi teal gelap saat tercentang.

## Components

- **Header**: bar putih, logo kotak teal + sabit emas, wordmark dua
  warna, tab ikon+label (aktif mint), kota pil, Panduan "?" polos,
  Pengaturan kotak.
- **Hero**: banner gradien teal-ke-navy, eyebrow countdown emas, judul
  serif putih besar, subteks satu baris, dua pil garis emas transparan.
- **Header hari**: "1 Ramadan" besar, tanggal + status di bawah, panah
  kotak putih dan tombol "Pilih hari" di kanan, grid 1–30.
- **Strip jadwal salat**: blok kiri (judul, kota, "Perkiraan" tautan
  manual) dipisah garis vertikal, enam kolom ikon+nama+jam, Magrib dalam
  kotak amber pucat.
- **Ibadah harian**: pil penghitung mint, grid chip checkbox 2 kolom,
  tercentang latar mint dengan kotak teal.
- **Tilawah**: tautan Target, donut 84px, angka halaman di kanan donut,
  saran harian, tombol teal penuh.
- **Menu**: baris piring ilustrasi datar + label/hidangan, tombol mint
  penuh "Ubah menu".
- **Statistik**: baris tiga kartu, yang pertama teal gelap solid.
- **Footer**: satu baris — Panduan & privasi | Ramadan Planner |
  Pengaturan & cadangan.
- **Modal Kampung**: panel navy radius 14, pulau isometrik, hitungan
  lentera + panah putar, tombol mint "Kembali".
- **Tombol**: hover, focus-visible, active skala 0.97, disabled meredup;
  transisi 120–180ms ease-out.

## Do's and Don'ts

- Lakukan: latar mint pucat + kartu putih flat; satu elemen teal gelap
  solid per tampilan; ikon SVG satu bobot dalam kotak pastel; angka
  tabular; kontras teks minimal WCAG AA.
- Jangan: emoji sebagai ikon; emas di luar hero dan amber Magrib;
  bayangan tebal; statistik hiasan; mengulang kontrol hari di dalam
  kartu; memakai nama, logo, ilustrasi, atau teks merek lain.
