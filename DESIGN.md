---
version: alpha
name: Kampung Ramadan
description: Sistem desain Ramadan Planner 2027 — hangat, tenang, dan taktil; hijau zamrud dalam di atas pasir hangat, aksen emas dipakai hemat, ilustrasi masjid dan lentera sebagai satu-satunya elemen dekoratif besar.
colors:
  canvas: "#F6F1E7"
  surface: "#FFFDF7"
  surface-raised: "#FFFFFF"
  surface-sunken: "#EFE7D6"
  ink: "#1C2420"
  ink-secondary: "#55615A"
  ink-muted: "#7C877F"
  primary: "#0B5D4E"
  primary-deep: "#073F35"
  primary-soft: "#DCEDE4"
  accent: "#B97F24"
  accent-soft: "#F3E3C2"
  hairline: "#E2D9C6"
  hairline-strong: "#CDBFA2"
  danger: "#B3382E"
  success: "#1E7B4F"
  night-canvas: "#101613"
  night-surface: "#18201B"
  night-ink: "#EDE8DA"
  night-muted: "#9AA79D"
  night-hairline: "#2A352E"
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
  lg: 18px
  xl: 24px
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
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: 4px 10px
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

Ramadan Planner adalah alat ibadah harian, bukan halaman pemasaran. Desainnya
harus terasa seperti buku catatan Ramadan yang bagus: hangat, tenang, jelas
hierarkinya, dan selesai dibaca dalam hitungan detik. Satu elemen tanda tangan
visual: adegan kampung Ramadan (masjid, lentera menyala, sabit) di hero dan
modal Kampung 3D. Di luar itu, antarmuka menahan diri — tidak ada gradien
ungu, tidak ada emoji sebagai ikon, tidak ada kartu statistik hiasan.

Register: produk. Setiap layar punya satu aksi utama yang jelas dan maksimal
tiga aksi pendukung (aturan 1-ke-3). Hari Ramadan terpilih adalah kontrol
global tunggal di bagian atas, bukan diulang di tiap kartu.

## Colors

Kanvas pasir hangat (`canvas`) menggantikan putih dingin dan mint pucat;
permukaan kartu krem terang (`surface`) dengan garis rambut `hairline` 1px,
bukan bayangan tebal. Hijau zamrud dalam (`primary`) adalah warna aksi dan
status selesai. Emas (`accent`) hanya untuk lentera menyala, penanda Magrib,
dan detail ilustrasi — tidak pernah untuk tombol besar atau teks panjang.
Teks memakai tiga tingkat: `ink`, `ink-secondary`, `ink-muted`. Mode gelap
adalah hijau-arang dalam (`night-*`), bukan hitam kebiruan generik, dengan
aksen emas yang sama.

## Typography

Dua keluarga huruf saja: serif Georgia untuk judul besar dan angka hero
(memberi rasa editorial dan hangat), sans sistem untuk antarmuka. Tanpa font
eksternal agar aplikasi tetap ringan dan bisa dibuka offline. Semua angka
uang, jam, dan statistik memakai `tabular-nums` supaya kolom rapi. Label
memakai kalimat biasa (sentence case), tidak ada label kapital berjarak lebar
di atas setiap judul. Panjang baris teks dibatasi ±65ch.

## Layout

Ritme spasi 8pt: 4/8/12/16/24/32/48. Kontainer maksimal 1120px. Di desktop,
Beranda memakai kisi asimetris: kolom utama (jadwal + ibadah) lebih lebar
dari kolom samping (tilawah + menu), bukan tiga kartu identik berjajar.
Di mobile, semua menumpuk vertikal satu kolom dengan navigasi bawah berisi
ikon SVG garis + label; target sentuh minimal 44px. Tidak ada scroll
horizontal pada lebar 360px.

## Elevation & Depth

Kedalaman dibuat dengan garis rambut dan perbedaan warna permukaan, bukan
bayangan besar. Bayangan hanya satu tingkat lembut untuk kartu terangkat dan
modal. Radius bersarang mengikuti rumus radius dalam = radius luar − padding.

## Shapes

Sudut membulat besar (18–24px) untuk kartu dan hero, pil penuh untuk tombol
dan chip, 12px untuk input. Ikon adalah SVG garis 1.5px satu bobot (gaya
Lucide) yang digambar inline; emoji tidak dipakai sebagai ikon fungsional.
Centang ibadah berbentuk lingkaran yang terisi hijau dengan tanda centang
putih, bukan kotak centang bawaan browser.

## Components

- **Hero**: adegan SVG masjid berkubah emas, menara, lentera gantung, sabit,
  dan bintang di atas hijau dalam; countdown dan status lentera sebagai pil
  kecil di atas adegan, satu tombol utama "Kampung Ramadan".
- **Jadwal salat**: garis waktu vertikal/horizontal enam waktu, Magrib
  ditandai emas, waktu berikutnya ditegaskan; label "perkiraan" kecil.
- **Ibadah harian**: daftar baris dengan lingkaran centang besar, nama amalan,
  dan status; baris selesai meredup dengan centang hijau.
- **Kartu statistik**: satu angka utama tabular besar, label kecil di bawahnya,
  progress bar tipis; tidak ada metrik yang diulang di dua tempat.
- **Tombol**: keadaan lengkap — hover, focus-visible dengan cincin jelas,
  active mengecil ke skala 0.97, disabled meredup. Transisi 120–180ms
  ease-out, tidak pernah ease-in.
- **Modal**: muncul 200ms, fokus terperangkap, bisa ditutup dengan Escape.
- **Toast**: singkat, di bawah, tidak menutupi navigasi.

## Do's and Don'ts

- Lakukan: satu aksi utama per bagian; ikon SVG satu bobot; angka tabular;
  spasi kelipatan 8; kontras teks minimal WCAG AA.
- Jangan: emoji sebagai ikon; gradien ungu/indigo; tiga kartu identik
  berjajar; statistik hiasan tanpa sumber; label kapital di semua judul;
  bayangan tebal berlapis; animasi lambat di aksi yang sering dipakai;
  mengulang kontrol hari/tanggal di dalam kartu.
