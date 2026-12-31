/* Ramadan Planner 2027 — data dasar: kota, menu preset, takjil.
   Bahan ditulis per 1 porsi: [nama, jumlah, satuan]. */
(function (global) {
  "use strict";

  // [nama, lintang, bujur, offset zona waktu dari UTC, label zona]
  var CITIES = [
    ["Jakarta", -6.2, 106.85, 7, "WIB"],
    ["Bogor", -6.6, 106.8, 7, "WIB"],
    ["Depok", -6.4, 106.79, 7, "WIB"],
    ["Tangerang", -6.18, 106.63, 7, "WIB"],
    ["Bekasi", -6.24, 106.99, 7, "WIB"],
    ["Bandung", -6.91, 107.61, 7, "WIB"],
    ["Cirebon", -6.71, 108.55, 7, "WIB"],
    ["Semarang", -6.97, 110.42, 7, "WIB"],
    ["Yogyakarta", -7.8, 110.36, 7, "WIB"],
    ["Solo", -7.57, 110.82, 7, "WIB"],
    ["Surabaya", -7.25, 112.75, 7, "WIB"],
    ["Malang", -7.98, 112.63, 7, "WIB"],
    ["Medan", 3.59, 98.67, 7, "WIB"],
    ["Banda Aceh", 5.55, 95.32, 7, "WIB"],
    ["Padang", -0.95, 100.35, 7, "WIB"],
    ["Pekanbaru", 0.51, 101.45, 7, "WIB"],
    ["Palembang", -2.99, 104.76, 7, "WIB"],
    ["Lampung", -5.45, 105.27, 7, "WIB"],
    ["Pontianak", -0.03, 109.34, 7, "WIB"],
    ["Banjarmasin", -3.32, 114.59, 8, "WITA"],
    ["Balikpapan", -1.24, 116.85, 8, "WITA"],
    ["Samarinda", -0.5, 117.15, 8, "WITA"],
    ["Makassar", -5.15, 119.43, 8, "WITA"],
    ["Manado", 1.47, 124.84, 8, "WITA"],
    ["Palu", -0.9, 119.87, 8, "WITA"],
    ["Kendari", -3.97, 122.51, 8, "WITA"],
    ["Denpasar", -8.65, 115.22, 8, "WITA"],
    ["Mataram", -8.58, 116.12, 8, "WITA"],
    ["Kupang", -10.18, 123.61, 8, "WITA"],
    ["Ambon", -3.7, 128.17, 9, "WIT"],
    ["Jayapura", -2.55, 140.7, 9, "WIT"],
    ["Sorong", -0.88, 131.25, 9, "WIT"],
    ["Batam", 1.13, 104.05, 7, "WIB"],
    ["Jambi", -1.61, 103.61, 7, "WIB"],
    ["Bengkulu", -3.8, 102.27, 7, "WIB"],
    ["Pangkal Pinang", -2.13, 106.11, 7, "WIB"],
    ["Palangkaraya", -2.21, 113.92, 7, "WIB"],
    ["Tanjung Pinang", 0.92, 104.45, 7, "WIB"],
    ["Gorontalo", 0.54, 123.06, 8, "WITA"],
    ["Mamuju", -2.68, 118.89, 8, "WITA"]
  ].map(function (c) {
    return { name: c[0], lat: c[1], lng: c[2], tz: c[3], tzLabel: c[4] };
  });

  var IBADAH_DEFAULT = [
    { id: "puasa", label: "Puasa", icon: "moon" },
    { id: "subuh", label: "Subuh", icon: "sunrise" },
    { id: "zuhur", label: "Zuhur", icon: "sun" },
    { id: "asar", label: "Asar", icon: "cloud-sun" },
    { id: "magrib", label: "Magrib", icon: "sunset" },
    { id: "isya", label: "Isya", icon: "stars" },
    { id: "tarawih", label: "Tarawih", icon: "mosque" },
    { id: "zikir", label: "Zikir", icon: "beads" }
  ];

  // Menu utama (sahur & berbuka). Jumlah bahan per 1 porsi.
  var MENUS = [
    { id: "nasi-telur-bayam", name: "Nasi telur dadar & tumis bayam", bahan: [["Beras", 0.15, "kg"], ["Telur", 1, "butir"], ["Bayam", 0.5, "ikat"], ["Bawang merah", 2, "siung"]] },
    { id: "soto-ayam", name: "Soto ayam & kurma", bahan: [["Ayam", 0.15, "kg"], ["Beras", 0.12, "kg"], ["Kurma", 30, "g"], ["Kol", 0.1, "kg"], ["Soun", 20, "g"]] },
    { id: "ayam-kecap", name: "Nasi ayam kecap & sayur bening", bahan: [["Ayam", 0.15, "kg"], ["Beras", 0.15, "kg"], ["Kecap manis", 20, "ml"], ["Bayam", 0.5, "ikat"], ["Jagung", 0.5, "buah"]] },
    { id: "oatmeal-kurma", name: "Oatmeal, kurma & susu", bahan: [["Oatmeal", 40, "g"], ["Kurma", 40, "g"], ["Susu", 200, "ml"], ["Pisang", 1, "buah"]] },
    { id: "bubur-ayam", name: "Bubur ayam", bahan: [["Beras", 0.08, "kg"], ["Ayam", 0.1, "kg"], ["Telur", 0.5, "butir"], ["Daun bawang", 1, "batang"]] },
    { id: "tempe-orek", name: "Nasi tempe orek & sop sayur", bahan: [["Tempe", 0.5, "papan"], ["Beras", 0.15, "kg"], ["Wortel", 1, "buah"], ["Kentang", 1, "buah"], ["Buncis", 50, "g"]] },
    { id: "ikan-bakar", name: "Ikan bakar, nasi & lalapan", bahan: [["Ikan", 0.2, "kg"], ["Beras", 0.15, "kg"], ["Mentimun", 0.5, "buah"], ["Tomat", 1, "buah"], ["Cabai", 3, "buah"]] },
    { id: "rendang", name: "Rendang sapi & daun singkong", bahan: [["Daging sapi", 0.15, "kg"], ["Santan", 100, "ml"], ["Beras", 0.15, "kg"], ["Daun singkong", 0.5, "ikat"]] },
    { id: "opor-ayam", name: "Opor ayam & ketupat", bahan: [["Ayam", 0.15, "kg"], ["Santan", 100, "ml"], ["Ketupat", 2, "buah"], ["Telur", 1, "butir"]] },
    { id: "sup-ayam", name: "Sup ayam & roti gandum", bahan: [["Ayam", 0.12, "kg"], ["Wortel", 1, "buah"], ["Kentang", 1, "buah"], ["Roti gandum", 2, "lembar"]] },
    { id: "mie-kuah", name: "Mie kuah telur & sayuran", bahan: [["Mie kering", 1, "keping"], ["Telur", 1, "butir"], ["Sawi", 0.5, "ikat"], ["Bakso", 3, "butir"]] },
    { id: "nasi-uduk", name: "Nasi uduk & ayam goreng", bahan: [["Beras", 0.15, "kg"], ["Santan", 80, "ml"], ["Ayam", 0.15, "kg"], ["Kacang tanah", 20, "g"]] },
    { id: "pepes-ikan", name: "Pepes ikan & nasi", bahan: [["Ikan", 0.2, "kg"], ["Beras", 0.15, "kg"], ["Daun pisang", 1, "lembar"], ["Kemangi", 0.5, "ikat"]] },
    { id: "sate-ayam", name: "Sate ayam & lontong", bahan: [["Ayam", 0.15, "kg"], ["Lontong", 2, "buah"], ["Kacang tanah", 30, "g"], ["Kecap manis", 20, "ml"]] },
    { id: "gulai-ayam", name: "Gulai ayam & nasi", bahan: [["Ayam", 0.15, "kg"], ["Santan", 100, "ml"], ["Beras", 0.15, "kg"], ["Kentang", 1, "buah"]] },
    { id: "ayam-geprek", name: "Ayam geprek & lalapan", bahan: [["Ayam", 0.15, "kg"], ["Beras", 0.15, "kg"], ["Cabai", 5, "buah"], ["Mentimun", 0.5, "buah"]] },
    { id: "sop-buntut", name: "Sop buntut & nasi", bahan: [["Buntut sapi", 0.2, "kg"], ["Wortel", 1, "buah"], ["Kentang", 1, "buah"], ["Beras", 0.12, "kg"]] },
    { id: "nasi-liwet", name: "Nasi liwet & ikan asin", bahan: [["Beras", 0.15, "kg"], ["Ikan asin", 40, "g"], ["Santan", 60, "ml"], ["Petai", 0.5, "papan"]] },
    { id: "bakso", name: "Bakso sapi & mie", bahan: [["Bakso", 6, "butir"], ["Mie kering", 1, "keping"], ["Sawi", 0.5, "ikat"], ["Tetelan sapi", 50, "g"]] },
    { id: "ayam-bakar", name: "Ayam bakar madu & nasi", bahan: [["Ayam", 0.18, "kg"], ["Beras", 0.15, "kg"], ["Madu", 15, "ml"], ["Kecap manis", 20, "ml"]] },
    { id: "tahu-tempe", name: "Nasi tahu-tempe bacem & sayur asem", bahan: [["Tahu", 2, "buah"], ["Tempe", 0.5, "papan"], ["Beras", 0.15, "kg"], ["Labu siam", 0.5, "buah"], ["Jagung", 0.5, "buah"]] },
    { id: "capcay", name: "Nasi capcay ayam", bahan: [["Ayam", 0.1, "kg"], ["Beras", 0.15, "kg"], ["Wortel", 1, "buah"], ["Kembang kol", 0.25, "buah"], ["Buncis", 50, "g"]] }
  ];

  var TAKJIL = [
    { id: "kurma-air", name: "Kurma & air putih", bahan: [["Kurma", 50, "g"]] },
    { id: "kolak-pisang", name: "Kolak pisang", bahan: [["Pisang", 1, "buah"], ["Santan", 80, "ml"], ["Gula merah", 30, "g"]] },
    { id: "es-buah", name: "Es buah", bahan: [["Melon", 0.1, "kg"], ["Semangka", 0.1, "kg"], ["Susu kental manis", 30, "ml"], ["Sirup", 20, "ml"]] },
    { id: "bubur-kacang", name: "Bubur kacang hijau", bahan: [["Kacang hijau", 40, "g"], ["Santan", 80, "ml"], ["Gula merah", 30, "g"]] },
    { id: "gorengan", name: "Gorengan (bakwan & tahu isi)", bahan: [["Tepung terigu", 50, "g"], ["Kol", 0.05, "kg"], ["Tahu", 1, "buah"], ["Wortel", 0.5, "buah"]] },
    { id: "es-teh", name: "Es teh manis", bahan: [["Teh celup", 1, "kantong"], ["Gula pasir", 15, "g"]] },
    { id: "puding", name: "Puding susu", bahan: [["Agar-agar bubuk", 0.25, "bungkus"], ["Susu", 150, "ml"], ["Gula pasir", 20, "g"]] },
    { id: "risoles", name: "Risoles sayur", bahan: [["Tepung terigu", 40, "g"], ["Wortel", 0.5, "buah"], ["Kentang", 0.5, "buah"], ["Telur", 0.5, "butir"]] },
    { id: "cendol", name: "Es cendol", bahan: [["Cendol", 60, "g"], ["Santan", 80, "ml"], ["Gula merah", 30, "g"]] },
    { id: "buah-potong", name: "Buah potong segar", bahan: [["Pepaya", 0.15, "kg"], ["Melon", 0.1, "kg"]] }
  ];

  var CATEGORIES = [
    { id: "belanja", label: "Belanja & buka bersama" },
    { id: "mudik", label: "Mudik & transport" },
    { id: "hadiah", label: "Hadiah Lebaran" },
    { id: "sedekah", label: "Sedekah" },
    { id: "lainnya", label: "Lainnya" }
  ];

  var MUDIK_DEFAULT = [
    "Tiket / kendaraan siap",
    "Servis kendaraan & isi bahan bakar",
    "KTP, SIM & STNK dibawa",
    "Uang tunai & e-money terisi",
    "Obat pribadi & P3K",
    "Pakaian & perlengkapan salat",
    "Oleh-oleh & hadiah",
    "Rumah terkunci, listrik & air aman"
  ];

  var TRANSPORT = ["Mobil pribadi", "Motor", "Bus", "Kereta api", "Pesawat", "Kapal / feri", "Travel", "Lainnya"];

  var api = {
    CITIES: CITIES,
    IBADAH_DEFAULT: IBADAH_DEFAULT,
    MENUS: MENUS,
    TAKJIL: TAKJIL,
    CATEGORIES: CATEGORIES,
    MUDIK_DEFAULT: MUDIK_DEFAULT,
    TRANSPORT: TRANSPORT
  };

  global.RP_DATA = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
