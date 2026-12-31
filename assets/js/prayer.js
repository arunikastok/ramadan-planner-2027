/* Perkiraan jadwal salat dari posisi matahari (metode astronomi umum).
   Sudut Subuh -20°, Isya -18°, Asar bayangan 1x, Imsak = Subuh - 10 menit.
   Ini PERKIRAAN — ikuti jadwal masjid setempat / jadwal resmi. */
(function (global) {
  "use strict";

  var D2R = Math.PI / 180;
  function sin(d) { return Math.sin(d * D2R); }
  function cos(d) { return Math.cos(d * D2R); }
  function tan(d) { return Math.tan(d * D2R); }
  function asin(x) { return Math.asin(x) / D2R; }
  function acos(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / D2R; }
  function atan(x) { return Math.atan(x) / D2R; }
  function atan2(y, x) { return Math.atan2(y, x) / D2R; }
  function fixHour(h) { h = h % 24; return h < 0 ? h + 24 : h; }

  function julianDate(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var a = Math.floor(y / 100);
    var b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
  }

  // Posisi matahari: deklinasi (derajat) & persamaan waktu (jam)
  function sunPosition(jd) {
    var d = jd - 2451545.0;
    var g = (357.529 + 0.98560028 * d) % 360;
    var q = (280.459 + 0.98564736 * d) % 360;
    var l = q + 1.915 * sin(g) + 0.02 * sin(2 * g);
    var e = 23.439 - 0.00000036 * d;
    var ra = atan2(cos(e) * sin(l), cos(l)) / 15;
    ra = fixHour(ra);
    var decl = asin(sin(e) * sin(l));
    var eqt = q / 15 - ra;
    if (eqt > 12) eqt -= 24;
    if (eqt < -12) eqt += 24;
    return { decl: decl, eqt: eqt };
  }

  // Sudut jam (dalam jam) saat matahari di ketinggian alt derajat
  function hourAngle(alt, lat, decl) {
    var c = (sin(alt) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
    return acos(c) / 15;
  }

  /**
   * Hitung jadwal untuk satu tanggal & kota.
   * date: objek Date (tanggal lokal), city: {lat, lng, tz}
   * Mengembalikan jam desimal lokal: {imsak, subuh, zuhur, asar, magrib, isya}
   */
  function prayerTimes(date, city) {
    var jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate());
    // geser ke bujur setempat agar posisi matahari dihitung untuk tengah hari lokal
    var sun = sunPosition(jd - city.lng / (15 * 24));
    var noon = 12 - sun.eqt + city.tz - city.lng / 15;
    var asrAlt = atan(1 / (1 + tan(Math.abs(city.lat - sun.decl))));
    var subuh = noon - hourAngle(-20, city.lat, sun.decl);
    return {
      imsak: fixHour(subuh - 10 / 60),
      subuh: fixHour(subuh),
      zuhur: fixHour(noon + 2 / 60),
      asar: fixHour(noon + hourAngle(asrAlt, city.lat, sun.decl)),
      magrib: fixHour(noon + hourAngle(-0.833, city.lat, sun.decl)),
      isya: fixHour(noon + hourAngle(-18, city.lat, sun.decl))
    };
  }

  function formatTime(h) {
    if (h == null || isNaN(h)) return "--:--";
    var total = Math.round(fixHour(h) * 60);
    var hh = Math.floor(total / 60) % 24;
    var mm = total % 60;
    return (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
  }

  var api = { prayerTimes: prayerTimes, formatTime: formatTime };
  global.RP_PRAYER = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
