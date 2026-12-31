# Ramadan Planner 2027

Aplikasi web gratis untuk menemani Ramadan: ibadah harian, target khatam,
jadwal imsak & salat, menu sahur–takjil–berbuka, daftar belanja otomatis,
keuangan & THR, sedekah, mudik, sampai rekap perjalanan Ramadan.

**Tanpa login, tanpa server, tanpa biaya.** Semua catatan tersimpan di
browser perangkat masing-masing pengguna.

## Fitur

- **Beranda** — hitung mundur Ramadan/Idulfitri, ringkasan hari terpilih,
  dan **Kampung Ramadan**: desa isometrik yang bisa diputar 360°, satu
  lentera menyala untuk tiap amalan yang dicentang hari itu.
- **Ibadah** — 8 amalan dasar (Puasa, Subuh, Zuhur, Asar, Magrib, Isya,
  Tarawih, Zikir) + amalan tambahan buatan sendiri, penghitung zikir,
  refleksi harian, dan **target khatam** dengan saran halaman per hari
  yang dihitung ulang otomatis.
- **Jadwal imsak & salat** — perkiraan dari perhitungan posisi matahari
  untuk 40 kota di Indonesia (WIB/WITA/WIT), bisa ditimpa manual per hari.
  Ini perkiraan, bukan jadwal resmi — ikuti jadwal masjid setempat.
- **Menu & belanja** — menu sahur, takjil, dan berbuka per hari dari
  preset atau menu sendiri; daftar belanja sepekan terhitung otomatis dari
  bahan × porsi, bisa dicentang, diubah, dihapus, dan ditambah manual.
- **Keuangan** — dana Ramadan + THR, rencana per kategori (belanja & buka
  bersama, mudik & transport, hadiah Lebaran, sedekah), catatan
  pengeluaran, sisa dana otomatis.
- **Sedekah** — target dan realisasi dengan progress bar.
- **Mudik** — tujuan, tanggal berangkat & kembali, moda transport, hitung
  mundur, total biaya, dan checklist persiapan yang bisa ditambah/dihapus.
- **Rekap** — puasa, tilawah, sedekah, pengeluaran, hitungan per amalan,
  dan rincian per hari.
- **Pengaturan** — nama panggilan, kota, awal Ramadan (default perkiraan
  8 Februari 2027, durasi 29/30 hari — sesuaikan setelah isbat), target
  halaman, porsi, mode gelap, serta **ekspor/pulihkan cadangan JSON** dan
  hapus semua data.

## Privasi data

Aplikasi ini murni statis (HTML/CSS/JavaScript vanilla, tanpa framework
dan tanpa memuat aset eksternal). Tidak ada akun dan tidak ada server:
data pengguna disimpan di `localStorage` browser perangkatnya sendiri dan
tidak dikirim ke mana pun.

Konsekuensinya:

- Ganti browser/perangkat = data tidak ikut. Gunakan **Ekspor JSON** di
  Pengaturan untuk cadangan, lalu **Pulihkan JSON** di perangkat baru.
- File cadangan JSON **tidak terenkripsi** — simpan di tempat yang aman.
- Hindari mode privat/incognito (data bisa hilang saat browser ditutup)
  dan jangan mengedit di dua tab sekaligus.

## Menjalankan secara lokal

Tidak perlu build step. Cukup sajikan folder ini dengan server statis
apa pun, misalnya:

```bash
# Python
python3 -m http.server 8000

# atau Node
npx serve .
```

Lalu buka <http://localhost:8000> di browser.

> Membuka `index.html` langsung lewat `file://` umumnya juga jalan, tapi
> server lokal lebih mirip kondisi hosting sungguhan.

## Deploy gratis

### GitHub Pages

1. Push folder proyek ini ke sebuah repositori GitHub.
2. Di repositori: **Settings → Pages → Build and deployment**.
3. Source: **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Simpan — situs terbit di `https://<username>.github.io/<repo>/`.

### Netlify

1. Di Netlify: **Add new site → Import an existing project** (dari Git),
   atau seret folder proyek ke **Netlify Drop**.
2. Build command: kosongkan. Publish directory: `.` (root proyek).
3. Deploy — situs langsung bisa dibagikan.

Keduanya gratis untuk situs statis seperti ini, dan pengguna tinggal
membuka tautannya di Chrome/Safari tanpa instalasi.

## Struktur proyek

```
.
├── DESIGN.md                # sistem desain (token warna, tipografi, komponen)
├── index.html               # kerangka halaman
├── manifest.webmanifest     # metadata PWA sederhana
├── assets/
│   ├── icon.svg             # ikon aplikasi
│   ├── css/app.css          # seluruh gaya (termasuk mode gelap)
│   └── js/
│       ├── data.js          # 40 kota, menu preset, takjil, kategori
│       ├── prayer.js        # perhitungan perkiraan jadwal salat
│       └── app.js           # logika aplikasi & tampilan
└── README.md
```

## Catatan

- Tanggal awal Ramadan dan Idulfitri di aplikasi adalah **perkiraan** dan
  bisa diubah di Pengaturan mengikuti hasil isbat.
- Jadwal salat adalah **perkiraan** astronomis (Subuh −20°, Isya −18°,
  Asar bayangan 1×, Imsak = Subuh − 10 menit). Untuk kepastian, ikuti
  jadwal resmi/masjid setempat dan gunakan fitur jadwal manual bila perlu.

Semoga bermanfaat dan menjadi ladang pahala.
