/* Ramadan Planner 2027 — aplikasi statis, data di localStorage browser.
   Implementasi original, vanilla JS tanpa dependensi eksternal. */
(function () {
  "use strict";

  /* ---------- Logika murni (bisa diuji di Node) ---------- */
  function khatamSuggestion(remainingPages, remainingDays) {
    if (remainingPages <= 0) return 0;
    return Math.ceil(remainingPages / Math.max(1, remainingDays));
  }
  function aggregateShopping(entries, portions) {
    // entries: daftar bahan [nama, jumlahPerPorsi, satuan]
    var map = {};
    entries.forEach(function (b) {
      var key = String(b[0]).trim().toLowerCase() + "|" + String(b[2]).trim().toLowerCase();
      if (!map[key]) map[key] = { key: key, name: b[0], qty: 0, unit: b[2] };
      map[key].qty += Number(b[1]) * portions;
    });
    return Object.keys(map).map(function (k) {
      var it = map[k];
      it.qty = Math.round(it.qty * 100) / 100;
      return it;
    }).sort(function (a, b) { return a.name.localeCompare(b.name, "id"); });
  }
  function financeTotals(finance) {
    var available = (Number(finance.dana) || 0) + (Number(finance.thr) || 0);
    var spent = finance.expenses.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
    var byCategory = {};
    finance.expenses.forEach(function (e) {
      byCategory[e.category] = (byCategory[e.category] || 0) + (Number(e.amount) || 0);
    });
    return {
      available: available,
      spent: spent,
      remaining: available - spent,
      percentUsed: available > 0 ? Math.round((spent / available) * 100) : 0,
      byCategory: byCategory,
      sedekah: byCategory.sedekah || 0,
      mudik: byCategory.mudik || 0
    };
  }

  if (typeof document === "undefined") {
    if (typeof module !== "undefined" && module.exports) {
      module.exports = { khatamSuggestion: khatamSuggestion, aggregateShopping: aggregateShopping, financeTotals: financeTotals };
    }
    return;
  }

  var DATA = window.RP_DATA;
  var PRAYER = window.RP_PRAYER;
  var STORAGE_KEY = "ramadan-planner-2027:v1";
  var PRAYER_KEYS = [
    ["imsak", "Imsak"], ["subuh", "Subuh"], ["zuhur", "Zuhur"],
    ["asar", "Asar"], ["magrib", "Magrib"], ["isya", "Isya"]
  ];
  var SLOTS = [["sahur", "Sahur"], ["takjil", "Takjil"], ["berbuka", "Berbuka"]];

  /* ---------- State ---------- */
  function defaultState() {
    return {
      version: 1,
      settings: {
        name: "", city: "Jakarta", startDate: "2027-02-08", duration: 30,
        targetPages: 604, portions: 2, dark: false
      },
      selectedDay: 1,
      view: "beranda",
      week: 1,
      days: {},
      customIbadah: [],
      manualPrayer: {},
      finance: {
        dana: 0, thr: 0, targetSedekah: 0,
        plans: { belanja: 0, mudik: 0, hadiah: 0, sedekah: 0 },
        expenses: []
      },
      mudik: {
        tujuan: "", depart: "", kembali: "", transport: "Mobil pribadi",
        checklist: DATA.MUDIK_DEFAULT.map(function (label, i) {
          return { id: "mudik-" + i, label: label, done: false };
        })
      },
      shopping: { checked: {}, manual: [], edits: {}, removed: [] }
    };
  }

  var state = load();
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      var base = defaultState();
      // gabung dangkal agar field baru tetap ada setelah update aplikasi
      parsed.settings = Object.assign(base.settings, parsed.settings || {});
      parsed.finance = Object.assign(base.finance, parsed.finance || {});
      parsed.finance.plans = Object.assign(base.finance.plans, parsed.finance.plans || {});
      parsed.mudik = Object.assign(base.mudik, parsed.mudik || {});
      parsed.shopping = Object.assign(base.shopping, parsed.shopping || {});
      return Object.assign(base, parsed);
    } catch (e) {
      return defaultState();
    }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* penyimpanan penuh/diblokir */ }
  }

  /* ---------- Helper ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function uid(prefix) { return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function rupiah(n) {
    return "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID");
  }
  function fmtQty(q) {
    return (Math.round(q * 100) / 100).toLocaleString("id-ID", { maximumFractionDigits: 2 });
  }
  function parseDate(iso) {
    var p = String(iso).split("-").map(Number);
    return new Date(p[0], (p[1] || 1) - 1, p[2] || 1);
  }
  function toISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(d) {
    return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function fmtDateShort(d) {
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  }
  function startDate() { return parseDate(state.settings.startDate); }
  function dayDate(day) { return addDays(startDate(), day - 1); }
  function idulfitriDate() { return addDays(startDate(), state.settings.duration); }
  function daysUntil(target) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var t = new Date(target); t.setHours(0, 0, 0, 0);
    return Math.round((t - now) / 86400000);
  }
  function cityObj() {
    return DATA.CITIES.find(function (c) { return c.name === state.settings.city; }) || DATA.CITIES[0];
  }
  function dayData(day) {
    if (!state.days[day]) state.days[day] = { ibadah: {}, zikirCount: 0, reflection: "", tilawah: 0, menu: {} };
    var d = state.days[day];
    if (!d.ibadah) d.ibadah = {};
    if (!d.menu) d.menu = {};
    return d;
  }
  function ibadahItems() { return DATA.IBADAH_DEFAULT.concat(state.customIbadah); }
  function ibadahDone(day) {
    var d = dayData(day);
    return ibadahItems().filter(function (it) { return d.ibadah[it.id]; }).length;
  }
  function dayHasRecord(day) {
    var d = state.days[day];
    if (!d) return false;
    return ibadahDone(day) > 0 || (d.tilawah || 0) > 0 || !!(d.reflection || "").trim() || (d.zikirCount || 0) > 0;
  }
  function toast(msg) {
    var root = document.getElementById("toastRoot");
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  /* ---------- Menu ---------- */
  function presetFor(day, slot) {
    if (slot === "takjil") return DATA.TAKJIL[(day - 1) % DATA.TAKJIL.length];
    if (slot === "sahur") return DATA.MENUS[(day - 1) % DATA.MENUS.length];
    return DATA.MENUS[(day + 6) % DATA.MENUS.length];
  }
  function menuFor(day, slot) {
    var override = dayData(day).menu[slot];
    if (override) return override;
    return { kind: "preset", id: presetFor(day, slot).id };
  }
  function resolveMenu(menu, slot) {
    if (menu.kind === "custom") return { name: menu.name, bahan: menu.bahan || [] };
    var list = slot === "takjil" ? DATA.TAKJIL : DATA.MENUS;
    var found = list.find(function (m) { return m.id === menu.id; }) || list[0];
    return { name: found.name, bahan: found.bahan };
  }
  function weekDays(week) {
    var days = [];
    for (var d = (week - 1) * 7 + 1; d <= Math.min(week * 7, state.settings.duration); d++) days.push(d);
    return days;
  }
  function weekCount() { return Math.ceil(state.settings.duration / 7); }
  function shoppingAutoItems(week) {
    var entries = [];
    weekDays(week).forEach(function (day) {
      SLOTS.forEach(function (s) {
        resolveMenu(menuFor(day, s[0]), s[0]).bahan.forEach(function (b) { entries.push(b); });
      });
    });
    return aggregateShopping(entries, state.settings.portions)
      .filter(function (it) { return state.shopping.removed.indexOf(it.key) === -1; })
      .map(function (it) {
        var edit = state.shopping.edits[it.key];
        if (edit) return { key: it.key, name: edit.name, qty: edit.qty, unit: edit.unit, edited: true };
        return it;
      });
  }

  /* ---------- Tilawah / khatam ---------- */
  function tilawahTotal() {
    var total = 0;
    Object.keys(state.days).forEach(function (k) { total += Number(state.days[k].tilawah) || 0; });
    return total;
  }
  function khatamInfo() {
    var target = Math.max(1, Number(state.settings.targetPages) || 604);
    var read = tilawahTotal();
    var remaining = Math.max(0, target - read);
    var filledToday = (dayData(state.selectedDay).tilawah || 0) > 0;
    var remainingDays = state.settings.duration - state.selectedDay + (filledToday ? 0 : 1);
    return {
      target: target, read: read, remaining: remaining,
      percent: Math.min(100, Math.round((read / target) * 100)),
      perDay: khatamSuggestion(remaining, remainingDays)
    };
  }

  /* ---------- Jadwal salat ---------- */
  function prayerFor(day) {
    var city = cityObj();
    var date = dayDate(day);
    var key = toISO(date) + "|" + city.name;
    var manual = state.manualPrayer[key];
    if (manual) return { times: manual, manual: true, key: key };
    var t = PRAYER.prayerTimes(date, city);
    var times = {};
    PRAYER_KEYS.forEach(function (p) { times[p[0]] = PRAYER.formatTime(t[p[0]]); });
    return { times: times, manual: false, key: key };
  }
  function prayerCard(day) {
    var p = prayerFor(day);
    var city = cityObj();
    var cells = PRAYER_KEYS.map(function (pk) {
      return '<div class="prayer-cell' + (pk[0] === "magrib" ? " highlight" : "") + '">' +
        '<div class="pname">' + pk[1] + '</div><div class="ptime">' + esc(p.times[pk[0]]) + "</div></div>";
    }).join("");
    return '<div class="card"><h3>🕌 Jadwal imsak &amp; salat ' +
      (p.manual ? '<span class="badge">Manual</span>' : '<span class="badge">Perkiraan</span>') + "</h3>" +
      '<p class="muted small">' + esc(city.name) + " (" + city.tzLabel + ") · " + fmtDate(dayDate(day)) +
      ". Jadwal perkiraan dari posisi matahari — ikuti jadwal masjid setempat / jadwal resmi.</p>" +
      '<div class="prayer-grid">' + cells + "</div>" +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="prayer-manual">Atur jadwal manual</button></div></div>';
  }

  /* ---------- Komponen bersama ---------- */
  function dayBar() {
    var day = state.selectedDay;
    var dur = state.settings.duration;
    var cells = "";
    for (var d = 1; d <= dur; d++) {
      cells += '<button type="button" class="daycell' + (d === day ? " active" : "") + '" data-action="select-day" data-day="' + d + '" aria-label="Pilih ' + d + ' Ramadan">' +
        (dayHasRecord(d) ? '<span class="dot" aria-hidden="true"></span>' : "") + d +
        "<small>" + fmtDateShort(dayDate(d)) + "</small></button>";
    }
    return '<div class="card"><div class="daybar">' +
      '<button type="button" class="arrow-btn" data-action="day-prev" aria-label="Hari sebelumnya" ' + (day <= 1 ? "disabled" : "") + ">‹</button>" +
      '<div class="grow" style="flex:1"><div class="day-title">' + day + " Ramadan</div>" +
      '<div class="muted small">' + fmtDate(dayDate(day)) + "</div></div>" +
      '<button type="button" class="arrow-btn" data-action="day-next" aria-label="Hari berikutnya" ' + (day >= dur ? "disabled" : "") + ">›</button>" +
      '<button type="button" class="btn secondary small" data-action="toggle-daygrid" aria-expanded="' + !!state.showDayGrid + '">Pilih hari</button>' +
      "</div>" + (state.showDayGrid ? '<div class="daygrid">' + cells + "</div>" : "") + "</div>";
  }
  function ibadahChips(day) {
    var d = dayData(day);
    return '<div class="chips">' + ibadahItems().map(function (it) {
      var done = !!d.ibadah[it.id];
      return '<button type="button" class="ibadah-chip' + (done ? " done" : "") + '" data-action="toggle-ibadah" data-id="' + esc(it.id) +
        '" aria-pressed="' + done + '">' + esc(it.icon || "✨") + " " + esc(it.label) +
        (done ? ' <span class="check" aria-hidden="true">✓</span>' : "") + "</button>";
    }).join("") + "</div>";
  }
  function donut(percent) {
    var r = 42, c = 2 * Math.PI * r;
    var filled = (Math.min(100, percent) / 100) * c;
    return '<svg class="donut" viewBox="0 0 104 104" role="img" aria-label="Progres tilawah ' + percent + ' persen">' +
      '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="var(--primary-soft)" stroke-width="12"/>' +
      '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="var(--gold)" stroke-width="12" stroke-linecap="round" ' +
      'stroke-dasharray="' + filled + " " + c + '" transform="rotate(-90 52 52)"/>' +
      '<text x="52" y="58" text-anchor="middle" font-size="20">' + percent + "%</text></svg>";
  }
  function heroArt() {
    // Ilustrasi prosedural buatan sendiri: siluet masjid, kubah, menara, lentera, sabit.
    return '<svg class="hero-art" viewBox="0 0 900 170" aria-hidden="true" preserveAspectRatio="xMidYMax slice">' +
      '<circle cx="790" cy="42" r="24" fill="#f6d47c"/><circle cx="780" cy="36" r="21" fill="#0a4a3f"/>' +
      '<g fill="#f6d47c"><circle cx="90" cy="30" r="2.4"/><circle cx="200" cy="18" r="2"/><circle cx="330" cy="34" r="2.4"/><circle cx="520" cy="20" r="2"/><circle cx="640" cy="40" r="2.4"/><circle cx="430" cy="14" r="1.8"/></g>' +
      '<g stroke="#e9b44c" stroke-width="2"><line x1="150" y1="0" x2="150" y2="46"/><line x1="700" y1="0" x2="700" y2="52"/></g>' +
      '<g><rect x="140" y="46" width="20" height="28" rx="7" fill="#e9b44c"/><rect x="690" y="52" width="20" height="28" rx="7" fill="#e9b44c"/></g>' +
      '<g fill="#062e27">' +
      '<rect x="330" y="108" width="240" height="62"/><path d="M450 42c38 30 52 46 52 66H398c0-20 14-36 52-66Z"/>' +
      '<rect x="446" y="22" width="8" height="26"/><circle cx="450" cy="18" r="7" fill="#e9b44c"/>' +
      '<rect x="268" y="62" width="26" height="108"/><path d="M281 30l18 34H263Z"/><rect x="606" y="62" width="26" height="108"/><path d="M619 30l18 34h-36Z"/>' +
      '<rect x="150" y="128" width="130" height="42"/><path d="M140 130l75-30 75 30Z"/>' +
      '<rect x="620" y="128" width="130" height="42"/><path d="M610 130l75-30 75 30Z"/>' +
      '<rect x="0" y="164" width="900" height="6"/></g>' +
      '<g fill="#ffd98a"><rect x="430" y="128" width="14" height="24" rx="7"/><rect x="458" y="128" width="14" height="24" rx="7"/><rect x="200" y="140" width="12" height="18" rx="6"/><rect x="680" y="140" width="12" height="18" rx="6"/><rect x="275" y="86" width="12" height="18" rx="6"/><rect x="613" y="86" width="12" height="18" rx="6"/></g>' +
      "</svg>";
  }

  /* ---------- Tampilan ---------- */
  function viewBeranda() {
    var day = state.selectedDay;
    var toRamadan = daysUntil(startDate());
    var toFitri = daysUntil(idulfitriDate());
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    var k = khatamInfo();
    var name = state.settings.name ? ", " + esc(state.settings.name) : "";
    var countdown = toRamadan > 0
      ? toRamadan + " hari menuju Ramadan"
      : (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Selamat Idulfitri! 🎉");
    var menuRows = SLOTS.map(function (s) {
      return '<div class="menu-slot"><span class="slot-name">' + s[1] + "</span><br>" +
        esc(resolveMenu(menuFor(day, s[0]), s[0]).name) + "</div>";
    }).join("");
    return '<section class="hero"><h1>Assalamu’alaikum' + name + " 🌙</h1>" +
      "<p>Pendamping Ramadan kamu: ibadah, tilawah, menu, keuangan, sedekah, sampai mudik — semua dalam satu tempat, tanpa login.</p>" +
      '<div class="hero-chips"><span class="pill gold">⏳ ' + countdown + "</span>" +
      '<span class="pill">🏮 ' + done + " dari " + total + " lentera menyala</span>" +
      '<button type="button" class="btn-gold" data-action="open-kampung">🏘️ Kampung Ramadan</button></div>' +
      heroArt() + "</section>" +
      dayBar() +
      '<div class="grid cols3">' + prayerCard(day) +
      '<div class="card"><h3>✅ Ibadah harian <span class="muted">(' + done + "/" + total + ")</span></h3>" +
      ibadahChips(day) +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="nav" data-view="ibadah">Buka tab Ibadah</button></div></div>' +
      '<div class="card"><h3>📖 Tilawah &amp; khatam</h3><div class="donut-wrap">' + donut(k.percent) +
      "<div><div class=\"stat-num\">" + k.read + " <span class=\"muted\" style=\"font-size:1rem\">/ " + k.target + " halaman</span></div>" +
      '<p class="muted small">Saran hari ini: <strong>' + k.perDay + " halaman</strong> agar khatam tepat waktu.</p></div></div>" +
      '<div class="btn-row"><button type="button" class="btn small" data-action="tilawah-input">Catat bacaan hari ini</button>' +
      '<button type="button" class="btn secondary small" data-action="open-settings">Atur target</button></div></div>' +
      "</div>" +
      '<div class="card"><h3>🍱 Menu ' + day + " Ramadan</h3>" + menuRows +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="menu-edit" data-day="' + day + '">Ubah menu</button>' +
      '<button type="button" class="btn secondary small" data-action="nav" data-view="menu">Lihat sepekan &amp; belanja</button></div></div>';
  }

  function viewIbadah() {
    var day = state.selectedDay;
    var d = dayData(day);
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    var k = khatamInfo();
    var toFitri = daysUntil(idulfitriDate());
    var customRows = state.customIbadah.map(function (it) {
      return '<div class="row-item"><span class="grow">' + esc(it.icon || "✨") + " " + esc(it.label) +
        '</span><button type="button" class="del-btn" data-action="ibadah-delete" data-id="' + esc(it.id) +
        '" aria-label="Hapus item ' + esc(it.label) + '">×</button></div>';
    }).join("");
    return "<h2>🕌 Ibadah</h2>" +
      '<p class="muted">⏳ ' + (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Idulfitri telah tiba") +
      " · Perkiraan Idulfitri " + fmtDate(idulfitriDate()) + " (menunggu isbat).</p>" +
      dayBar() +
      '<div class="grid cols2"><div class="card"><h3>✅ Ibadah ' + day + " Ramadan (" + done + "/" + total + ")</h3>" +
      '<div class="progress"><div style="width:' + Math.round((done / total) * 100) + '%"></div></div>' +
      ibadahChips(day) +
      '<div class="zikir-box"><div><strong>📿 Penghitung zikir</strong><div class="muted small">Ketuk + setiap selesai satu hitungan.</div></div>' +
      '<button type="button" class="counter-btn minus" data-action="zikir-minus" aria-label="Kurangi hitungan zikir">−</button>' +
      '<div class="zikir-count" aria-live="polite">' + (d.zikirCount || 0) + "</div>" +
      '<button type="button" class="counter-btn" data-action="zikir-plus" aria-label="Tambah hitungan zikir">+</button>' +
      '<button type="button" class="btn secondary small" data-action="zikir-reset">Ulangi</button></div>' +
      "<h3 style=\"margin-top:18px\">Item ibadah tambahan</h3>" +
      (customRows || '<p class="muted small">Belum ada item tambahan. Tambahkan amalanmu sendiri, misalnya Duha, Witir, atau sedekah subuh.</p>') +
      '<form data-form="ibadah-add"><label for="newIbadah">Nama amalan baru</label>' +
      '<div style="display:flex;gap:8px"><input id="newIbadah" name="label" maxlength="40" placeholder="cth. Salat Duha" required>' +
      '<button type="submit" class="btn small" style="flex:none">Tambah</button></div></form></div>' +
      '<div><div class="card"><h3>📖 Tilawah &amp; target khatam</h3><div class="donut-wrap">' + donut(k.percent) +
      "<div><div class=\"stat-num\">" + k.read + " <span class=\"muted\" style=\"font-size:1rem\">/ " + k.target + " halaman</span></div>" +
      '<p class="muted small">Sisa ' + k.remaining + " halaman · saran <strong>" + k.perDay + " halaman/hari</strong> mulai hari terpilih.</p>" +
      '<p class="muted small">Hari ini tercatat: <strong>' + (d.tilawah || 0) + " halaman</strong></p></div></div>" +
      '<div class="btn-row"><button type="button" class="btn small" data-action="tilawah-input">Catat bacaan hari ini</button>' +
      '<button type="button" class="btn secondary small" data-action="open-settings">Atur target halaman</button></div></div>' +
      '<div class="card"><h3>💭 Refleksi hari ini</h3>' +
      (d.reflection ? "<p>" + esc(d.reflection).replace(/\n/g, "<br>") + "</p>" : '<p class="muted">Belum ada catatan. Tulis satu hal yang kamu syukuri atau pelajari hari ini.</p>') +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="reflection-edit">' +
      (d.reflection ? "Ubah refleksi" : "Tulis refleksi") + "</button></div></div></div></div>" +
      prayerCard(day);
  }

  function viewMenu() {
    var week = Math.min(state.week, weekCount());
    var days = weekDays(week);
    var cards = days.map(function (day) {
      var rows = SLOTS.map(function (s) {
        return '<div class="menu-slot"><span class="slot-name">' + s[1] + "</span><br>" +
          esc(resolveMenu(menuFor(day, s[0]), s[0]).name) + "</div>";
      }).join("");
      return '<button type="button" class="card menu-day' + (day === state.selectedDay ? " selected" : "") +
        '" data-action="menu-edit" data-day="' + day + '"><h3>' + day + " Ramadan</h3>" +
        '<p class="muted small">' + fmtDate(dayDate(day)) + "</p>" + rows +
        '<span class="link-btn">Ubah menu</span></button>';
    }).join("");
    var auto = shoppingAutoItems(week);
    var autoRows = auto.map(function (it) {
      var checked = !!state.shopping.checked[it.key];
      return '<div class="row-item"><input type="checkbox" data-change="shop-check" data-key="' + esc(it.key) + '"' +
        (checked ? " checked" : "") + ' aria-label="Tandai ' + esc(it.name) + ' sudah dibeli">' +
        '<span class="grow' + (checked ? " strike" : "") + '">' + esc(it.name) + (it.edited ? ' <span class="badge">diubah</span>' : "") + "</span>" +
        "<strong>" + fmtQty(it.qty) + " " + esc(it.unit) + "</strong>" +
        '<button type="button" class="edit-btn" data-action="shop-edit-auto" data-key="' + esc(it.key) + '" aria-label="Ubah ' + esc(it.name) + '">✏️</button>' +
        '<button type="button" class="del-btn" data-action="shop-remove-auto" data-key="' + esc(it.key) + '" aria-label="Hapus ' + esc(it.name) + ' dari daftar">×</button></div>';
    }).join("");
    var manualRows = state.shopping.manual.map(function (it) {
      return '<div class="row-item"><input type="checkbox" data-change="shop-manual-check" data-id="' + esc(it.id) + '"' +
        (it.done ? " checked" : "") + ' aria-label="Tandai ' + esc(it.name) + ' sudah dibeli">' +
        '<span class="grow' + (it.done ? " strike" : "") + '">' + esc(it.name) + ' <span class="badge">manual</span></span>' +
        "<strong>" + fmtQty(it.qty) + " " + esc(it.unit) + "</strong>" +
        '<button type="button" class="edit-btn" data-action="shop-edit-manual" data-id="' + esc(it.id) + '" aria-label="Ubah ' + esc(it.name) + '">✏️</button>' +
        '<button type="button" class="del-btn" data-action="shop-delete-manual" data-id="' + esc(it.id) + '" aria-label="Hapus ' + esc(it.name) + '">×</button></div>';
    }).join("");
    return "<h2>🍱 Menu &amp; belanja</h2>" +
      '<div class="weekbar"><button type="button" class="arrow-btn" data-action="week-prev" aria-label="Pekan sebelumnya" ' + (week <= 1 ? "disabled" : "") + ">‹</button>" +
      '<span class="week-title">Pekan ' + week + "</span>" +
      '<span class="muted">' + fmtDateShort(dayDate(days[0])) + " – " + fmtDateShort(dayDate(days[days.length - 1])) + "</span>" +
      '<button type="button" class="arrow-btn" data-action="week-next" aria-label="Pekan berikutnya" ' + (week >= weekCount() ? "disabled" : "") + ">›</button></div>" +
      '<div class="grid cols3">' + cards + "</div>" +
      '<div class="card"><h3>🛒 Daftar belanja pekan ' + week + "</h3>" +
      '<p class="muted small">Dihitung otomatis dari menu pekan ini × ' + state.settings.portions +
      " porsi. Centang yang sudah dibeli, ubah/hapus seperlunya, atau tambah item manual (centangnya tidak hilang saat porsi diubah).</p>" +
      (autoRows || '<p class="muted">Tidak ada bahan otomatis pekan ini.</p>') + manualRows +
      '<div class="btn-row"><button type="button" class="btn small" data-action="shop-add">+ Tambah item belanja</button>' +
      '<button type="button" class="btn secondary small" data-action="open-settings">Ubah porsi</button></div></div>';
  }

  function categoryLabel(id) {
    var c = DATA.CATEGORIES.find(function (x) { return x.id === id; });
    return c ? c.label : id;
  }
  function viewKeuangan() {
    var f = state.finance;
    var t = financeTotals(f);
    var sedekahPct = f.targetSedekah > 0 ? Math.min(100, Math.round((t.sedekah / f.targetSedekah) * 100)) : 0;
    var bars = DATA.CATEGORIES.filter(function (c) { return c.id !== "lainnya"; }).map(function (c) {
      var plan = Number(f.plans[c.id]) || 0;
      var actual = t.byCategory[c.id] || 0;
      var pct = plan > 0 ? Math.min(100, Math.round((actual / plan) * 100)) : (actual > 0 ? 100 : 0);
      return '<div class="bar-row"><div class="bar-head"><span>' + c.label + "</span><span>" +
        rupiah(actual) + ' <span class="muted">dari rencana ' + rupiah(plan) + "</span></span></div>" +
        '<div class="progress"><div style="width:' + pct + '%"></div></div></div>';
    }).join("");
    var rows = f.expenses.slice().reverse().map(function (e) {
      return '<div class="row-item"><span class="grow"><strong>' + esc(e.desc) + '</strong><br><span class="muted small">' +
        categoryLabel(e.category) + " · " + e.day + " Ramadan</span></span><strong>" + rupiah(e.amount) + "</strong>" +
        '<button type="button" class="del-btn" data-action="expense-delete" data-id="' + esc(e.id) +
        '" aria-label="Hapus pengeluaran ' + esc(e.desc) + '">×</button></div>';
    }).join("");
    return "<h2>💰 Keuangan Ramadan</h2>" +
      '<div class="grid cols4">' +
      '<div class="card"><h3>Dana tersedia</h3><div class="stat-num">' + rupiah(t.available) + '</div><p class="muted small">Dana Ramadan + THR</p></div>' +
      '<div class="card"><h3>Terpakai</h3><div class="stat-num">' + rupiah(t.spent) + '</div><p class="muted small">' + t.percentUsed + "% dari dana</p></div>" +
      '<div class="card"><h3>Sisa dana</h3><div class="stat-num">' + rupiah(t.remaining) + '</div><p class="muted small">Jaga sampai Lebaran ya</p></div>' +
      '<div class="card"><h3>🤲 Sedekah</h3><div class="stat-num">' + rupiah(t.sedekah) + '</div>' +
      '<p class="muted small">dari target ' + rupiah(f.targetSedekah) + " (" + sedekahPct + "%)</p>" +
      '<div class="progress"><div style="width:' + sedekahPct + '%"></div></div></div></div>' +
      '<div class="btn-row" style="margin-bottom:16px"><button type="button" class="btn" data-action="expense-add">+ Catat pengeluaran</button>' +
      '<button type="button" class="btn gold" data-action="sedekah-add">🤲 Catat sedekah</button>' +
      '<button type="button" class="btn secondary" data-action="finance-setup">Atur dana &amp; rencana</button></div>' +
      '<div class="card"><h3>Rencana vs realisasi</h3>' + bars + "</div>" +
      '<div class="card"><h3>Catatan pengeluaran</h3>' +
      (rows || '<p class="muted">Belum ada pengeluaran tercatat.</p>') + "</div>";
  }

  function viewMudik() {
    var m = state.mudik;
    var t = financeTotals(state.finance);
    var doneCount = m.checklist.filter(function (i) { return i.done; }).length;
    var countdown = "";
    if (m.depart) {
      var dd = daysUntil(parseDate(m.depart));
      countdown = dd > 0 ? dd + " hari lagi berangkat" : (dd === 0 ? "Berangkat hari ini! 🚗" : "Sudah berangkat");
    }
    var rows = m.checklist.map(function (it) {
      return '<div class="row-item"><input type="checkbox" data-change="mudik-check" data-id="' + esc(it.id) + '"' +
        (it.done ? " checked" : "") + ' aria-label="Tandai ' + esc(it.label) + ' selesai">' +
        '<span class="grow' + (it.done ? " strike" : "") + '">' + esc(it.label) + "</span>" +
        '<button type="button" class="del-btn" data-action="mudik-delete" data-id="' + esc(it.id) +
        '" aria-label="Hapus ' + esc(it.label) + '">×</button></div>';
    }).join("");
    return "<h2>🚗 Mudik</h2>" +
      '<div class="card"><h3>' + (m.tujuan ? "Tujuan: " + esc(m.tujuan) : "Rencanakan mudikmu") + "</h3>" +
      (m.depart
        ? "<p>Berangkat <strong>" + fmtDate(parseDate(m.depart)) + "</strong> · " + esc(m.transport) +
          (m.kembali ? "<br>Kembali <strong>" + fmtDate(parseDate(m.kembali)) + "</strong>" : "") +
          '</p><p><span class="badge">⏳ ' + countdown + "</span></p>"
        : '<p class="muted">Isi tujuan, tanggal berangkat &amp; kembali, dan moda transport supaya hitung mundurnya jalan.</p>') +
      '<div class="btn-row"><button type="button" class="btn small" data-action="mudik-setup">Atur mudik</button></div></div>' +
      '<div class="grid cols2"><div class="card"><h3>💸 Biaya mudik</h3><div class="stat-num">' + rupiah(t.mudik) + "</div>" +
      '<p class="muted small">Total pengeluaran kategori Mudik &amp; transport.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="mudik-cost">Catat biaya</button></div></div>' +
      '<div class="card"><h3>🧳 Persiapan mudik (' + doneCount + "/" + m.checklist.length + ")</h3>" +
      '<div class="progress"><div style="width:' + (m.checklist.length ? Math.round((doneCount / m.checklist.length) * 100) : 0) + '%"></div></div>' +
      rows +
      '<form data-form="mudik-add"><label for="newMudik">Tambah persiapan</label>' +
      '<div style="display:flex;gap:8px"><input id="newMudik" name="label" maxlength="60" placeholder="cth. Titip kunci ke tetangga" required>' +
      '<button type="submit" class="btn small" style="flex:none">Tambah</button></div></form></div></div>';
  }

  function viewRekap() {
    var dur = state.settings.duration;
    var k = khatamInfo();
    var t = financeTotals(state.finance);
    var toFitri = daysUntil(idulfitriDate());
    var puasa = 0;
    for (var d = 1; d <= dur; d++) if (dayData(d).ibadah.puasa) puasa++;
    var itemBars = ibadahItems().map(function (it) {
      var count = 0;
      for (var dd = 1; dd <= dur; dd++) if (dayData(dd).ibadah[it.id]) count++;
      return '<div class="bar-row"><div class="bar-head"><span>' + esc(it.icon || "✨") + " " + esc(it.label) +
        "</span><span>" + count + " dari " + dur + ' hari</span></div><div class="progress"><div style="width:' +
        Math.round((count / dur) * 100) + '%"></div></div></div>';
    }).join("");
    var rows = "";
    for (var day = 1; day <= dur; day++) {
      var dd2 = dayData(day);
      rows += "<tr><td><strong>" + day + " Ramadan</strong><br><span class=\"muted small\">" + fmtDateShort(dayDate(day)) + "</span></td>" +
        "<td>" + ibadahDone(day) + "/" + ibadahItems().length + "</td>" +
        "<td>" + (dd2.tilawah || 0) + " hal.</td>" +
        "<td>" + (dd2.reflection && dd2.reflection.trim() ? "Tercatat ✓" : "—") + "</td></tr>";
    }
    return "<h2>📊 Rekap perjalanan Ramadan</h2>" +
      '<p class="muted">⏳ ' + (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Idulfitri telah tiba") +
      " · Perkiraan Idulfitri " + fmtDate(idulfitriDate()) + " (menunggu isbat).</p>" +
      '<div class="grid cols4">' +
      '<div class="card"><h3>🌙 Puasa</h3><div class="stat-num">' + puasa + ' <span class="muted" style="font-size:1rem">dari ' + dur + " hari</span></div></div>" +
      '<div class="card"><h3>📖 Tilawah</h3><div class="stat-num">' + k.read + ' <span class="muted" style="font-size:1rem">halaman (' + k.percent + "%)</span></div></div>" +
      '<div class="card"><h3>🤲 Sedekah</h3><div class="stat-num">' + rupiah(t.sedekah) + '</div><p class="muted small">dari target ' + rupiah(state.finance.targetSedekah) + "</p></div>" +
      '<div class="card"><h3>💰 Pengeluaran</h3><div class="stat-num">' + rupiah(t.spent) + '</div><p class="muted small">sisa dana ' + rupiah(t.remaining) + "</p></div></div>" +
      '<div class="card"><h3>Catatan ibadah per amalan</h3>' + itemBars + "</div>" +
      '<div class="card"><h3>Rincian per hari</h3><div style="overflow-x:auto"><table class="rekap">' +
      "<thead><tr><th>Hari</th><th>Ibadah</th><th>Tilawah</th><th>Refleksi</th></tr></thead><tbody>" + rows + "</tbody></table></div></div>";
  }

  var VIEWS = { beranda: viewBeranda, ibadah: viewIbadah, menu: viewMenu, keuangan: viewKeuangan, mudik: viewMudik, rekap: viewRekap };
  function render() {
    document.body.classList.toggle("dark", !!state.settings.dark);
    document.getElementById("cityLabel").textContent = state.settings.city;
    document.querySelectorAll("[data-nav]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-nav") === state.view);
    });
    document.getElementById("app").innerHTML = VIEWS[state.view]();
    save();
  }
  function go(view) { state.view = view; render(); window.scrollTo({ top: 0 }); }

  /* ---------- Modal ---------- */
  function openModal(title, bodyHtml, wide) {
    var root = document.getElementById("modalRoot");
    root.innerHTML = '<div class="modal-backdrop" data-action="modal-backdrop"><div class="modal' + (wide ? " wide" : "") +
      '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2>' +
      '<button type="button" class="modal-close" data-action="modal-close" aria-label="Tutup">✕</button></div>' +
      bodyHtml + "</div></div>";
    var first = root.querySelector("input,select,textarea,button:not(.modal-close)");
    if (first) first.focus();
  }
  function closeModal() { document.getElementById("modalRoot").innerHTML = ""; }

  function openTilawah() {
    var day = state.selectedDay;
    var k = khatamInfo();
    openModal("Catat bacaan hari ini",
      '<form data-form="tilawah"><p class="muted">' + day + " Ramadan · saran " + k.perDay +
      " halaman agar target " + k.target + " halaman tercapai.</p>" +
      '<label for="tilawahPages">Halaman dibaca hari ini</label>' +
      '<input id="tilawahPages" name="pages" type="number" min="0" max="1000" step="1" required value="' +
      (dayData(day).tilawah || k.perDay) + '">' +
      '<div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }
  function openReflection() {
    openModal("Refleksi " + state.selectedDay + " Ramadan",
      '<form data-form="reflection"><label for="reflectionText">Catatan refleksi</label>' +
      '<textarea id="reflectionText" name="text" rows="6" maxlength="2000" placeholder="Satu hal yang disyukuri, dipelajari, atau ingin diperbaiki besok…">' +
      esc(dayData(state.selectedDay).reflection || "") + "</textarea>" +
      '<div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }
  function openPrayerManual() {
    var day = state.selectedDay;
    var p = prayerFor(day);
    var fields = PRAYER_KEYS.map(function (pk) {
      return '<div><label for="pm-' + pk[0] + '">' + pk[1] + '</label>' +
        '<input id="pm-' + pk[0] + '" name="' + pk[0] + '" type="time" required value="' + esc(p.times[pk[0]]) + '"></div>';
    }).join("");
    openModal("Jadwal manual",
      '<form data-form="prayer-manual"><p class="muted">Jadwal bawaan adalah perkiraan dari posisi matahari. ' +
      "Kalau masjid di sekitarmu memakai jadwal berbeda, sesuaikan di sini untuk " + fmtDate(dayDate(day)) +
      " di " + esc(state.settings.city) + ".</p>" +
      '<div class="form-grid two">' + fields + "</div>" +
      '<div class="btn-row"><button type="submit" class="btn">Simpan jadwal</button>' +
      (p.manual ? '<button type="button" class="btn secondary" data-action="prayer-revert">Pakai perkiraan lagi</button>' : "") +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }

  function menuOptions(slot, currentId) {
    var list = slot === "takjil" ? DATA.TAKJIL : DATA.MENUS;
    var opts = list.map(function (m) {
      return '<option value="' + m.id + '"' + (m.id === currentId ? " selected" : "") + ">" + esc(m.name) + "</option>";
    }).join("");
    return opts + '<option value="__custom"' + (currentId === "__custom" ? " selected" : "") + ">✍️ Tulis menu sendiri…</option>";
  }
  function ingredientRows(bahan) {
    var rows = (bahan && bahan.length ? bahan : [["", 1, ""]]).map(function (b) {
      return '<div class="ing-row"><input name="ing-name" placeholder="Nama bahan" value="' + esc(b[0]) + '" aria-label="Nama bahan">' +
        '<input name="ing-qty" type="number" min="0" step="any" value="' + b[1] + '" aria-label="Jumlah per porsi">' +
        '<input name="ing-unit" placeholder="Satuan" value="' + esc(b[2]) + '" aria-label="Satuan">' +
        '<button type="button" class="del-btn" data-action="ing-remove" aria-label="Hapus baris bahan">×</button></div>';
    }).join("");
    return rows;
  }
  function openMenuEdit(day) {
    state.selectedDay = day;
    var sections = SLOTS.map(function (s) {
      var menu = menuFor(day, s[0]);
      var isCustom = menu.kind === "custom";
      return "<fieldset style=\"border:1.5px solid var(--border);border-radius:14px;margin:14px 0;padding:6px 14px 14px\">" +
        "<legend style=\"font-weight:800;padding:0 6px\">" + s[1] + "</legend>" +
        '<label for="menu-' + s[0] + '">Pilih menu ' + s[1].toLowerCase() + "</label>" +
        '<select id="menu-' + s[0] + '" name="menu-' + s[0] + '" data-change="menu-select" data-slot="' + s[0] + '">' +
        menuOptions(s[0], isCustom ? "__custom" : menu.id) + "</select>" +
        '<div id="custom-' + s[0] + '"' + (isCustom ? "" : ' style="display:none"') + ">" +
        '<label for="custom-name-' + s[0] + '">Nama menu sendiri</label>' +
        '<input id="custom-name-' + s[0] + '" name="custom-name-' + s[0] + '" maxlength="80" value="' +
        (isCustom ? esc(menu.name) : "") + '" placeholder="cth. Nasi ayam kampung">' +
        '<label>Bahan per 1 porsi (untuk daftar belanja)</label>' +
        '<div id="ings-' + s[0] + '">' + ingredientRows(isCustom ? menu.bahan : []) + "</div>" +
        '<button type="button" class="btn secondary small" data-action="ing-add" data-slot="' + s[0] + '">+ Tambah bahan</button>' +
        "</div></fieldset>";
    }).join("");
    openModal("Ubah menu " + day + " Ramadan",
      '<form data-form="menu-edit" data-day="' + day + '"><p class="muted">' + fmtDate(dayDate(day)) +
      " · porsi per menu saat ini " + state.settings.portions + " (ubah di Pengaturan).</p>" + sections +
      '<div class="btn-row"><button type="submit" class="btn">Simpan menu</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>', true);
    render();
  }

  function openShopItem(kind, ref) {
    var item = null, title = "Tambah item belanja";
    if (kind === "manual" && ref) { item = state.shopping.manual.find(function (i) { return i.id === ref; }); title = "Ubah item belanja"; }
    if (kind === "auto" && ref) {
      item = shoppingAutoItems(Math.min(state.week, weekCount())).find(function (i) { return i.key === ref; });
      title = "Ubah item belanja";
    }
    item = item || { name: "", qty: 1, unit: "" };
    openModal(title,
      '<form data-form="shop-item" data-kind="' + kind + '" data-ref="' + esc(ref || "") + '">' +
      '<label for="shopName">Nama item</label><input id="shopName" name="name" maxlength="60" required value="' + esc(item.name) + '">' +
      '<div class="form-grid two"><div><label for="shopQty">Jumlah</label>' +
      '<input id="shopQty" name="qty" type="number" min="0" step="any" required value="' + item.qty + '"></div>' +
      '<div><label for="shopUnit">Satuan</label><input id="shopUnit" name="unit" maxlength="20" value="' + esc(item.unit) + '" placeholder="kg / butir / ikat"></div></div>' +
      '<div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }

  function openFinanceSetup() {
    var f = state.finance;
    function moneyField(id, label, value) {
      return '<div><label for="' + id + '">' + label + '</label>' +
        '<input id="' + id + '" name="' + id + '" type="number" min="0" step="1000" value="' + (value || 0) + '"></div>';
    }
    openModal("Atur dana & rencana",
      '<form data-form="finance-setup"><div class="form-grid two">' +
      moneyField("dana", "Dana Ramadan (Rp)", f.dana) +
      moneyField("thr", "THR (Rp)", f.thr) +
      moneyField("plan-belanja", "Rencana belanja & buka bersama (Rp)", f.plans.belanja) +
      moneyField("plan-mudik", "Rencana mudik & transport (Rp)", f.plans.mudik) +
      moneyField("plan-hadiah", "Rencana hadiah Lebaran (Rp)", f.plans.hadiah) +
      moneyField("plan-sedekah", "Rencana sedekah (Rp)", f.plans.sedekah) +
      moneyField("targetSedekah", "Target sedekah (Rp)", f.targetSedekah) +
      '</div><div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }
  function openExpense(presetCategory, presetDesc) {
    var opts = DATA.CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === presetCategory ? " selected" : "") + ">" + c.label + "</option>";
    }).join("");
    var dayOpts = "";
    for (var d = 1; d <= state.settings.duration; d++) {
      dayOpts += '<option value="' + d + '"' + (d === state.selectedDay ? " selected" : "") + ">" + d + " Ramadan</option>";
    }
    openModal(presetCategory === "sedekah" ? "Catat sedekah" : "Catat pengeluaran",
      '<form data-form="expense"><label for="expDesc">Keterangan</label>' +
      '<input id="expDesc" name="desc" maxlength="80" required value="' + esc(presetDesc || "") + '" placeholder="cth. Belanja dapur pekan 1">' +
      '<label for="expAmount">Jumlah (Rp)</label>' +
      '<input id="expAmount" name="amount" type="number" min="1" step="500" required placeholder="100000">' +
      '<div class="form-grid two"><div><label for="expCat">Kategori</label><select id="expCat" name="category">' + opts + "</select></div>" +
      '<div><label for="expDay">Hari Ramadan</label><select id="expDay" name="day">' + dayOpts + "</select></div></div>" +
      '<div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }
  function openMudikSetup() {
    var m = state.mudik;
    var opts = DATA.TRANSPORT.map(function (t) {
      return '<option' + (t === m.transport ? " selected" : "") + ">" + t + "</option>";
    }).join("");
    openModal("Atur mudik",
      '<form data-form="mudik-setup"><label for="mudikTujuan">Tujuan</label>' +
      '<input id="mudikTujuan" name="tujuan" maxlength="60" value="' + esc(m.tujuan) + '" placeholder="cth. Yogyakarta">' +
      '<div class="form-grid two"><div><label for="mudikDepart">Tanggal berangkat</label>' +
      '<input id="mudikDepart" name="depart" type="date" value="' + esc(m.depart) + '"></div>' +
      '<div><label for="mudikReturn">Tanggal kembali</label>' +
      '<input id="mudikReturn" name="kembali" type="date" value="' + esc(m.kembali) + '"></div></div>' +
      '<label for="mudikTransport">Moda transport</label><select id="mudikTransport" name="transport">' + opts + "</select>" +
      '<div class="btn-row"><button type="submit" class="btn">Simpan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>');
  }

  function openSettings() {
    var s = state.settings;
    var cityOpts = DATA.CITIES.map(function (c) {
      return '<option value="' + esc(c.name) + '"' + (c.name === s.city ? " selected" : "") + ">" +
        esc(c.name) + " (" + c.tzLabel + ")</option>";
    }).join("");
    openModal("Pengaturan",
      '<form data-form="settings">' +
      '<label for="setName">Nama panggilan (untuk sapaan)</label>' +
      '<input id="setName" name="name" maxlength="30" value="' + esc(s.name) + '" placeholder="cth. Kak Rina">' +
      '<label for="setCity">Kota jadwal salat</label><select id="setCity" name="city">' + cityOpts + "</select>" +
      '<div class="form-grid two"><div><label for="setStart">Awal Ramadan (perkiraan)</label>' +
      '<input id="setStart" name="startDate" type="date" required value="' + esc(s.startDate) + '"></div>' +
      '<div><label for="setDuration">Durasi Ramadan</label><select id="setDuration" name="duration">' +
      '<option value="30"' + (s.duration === 30 ? " selected" : "") + ">30 hari</option>" +
      '<option value="29"' + (s.duration === 29 ? " selected" : "") + ">29 hari</option></select></div></div>" +
      '<div class="form-grid two"><div><label for="setTarget">Target halaman khatam</label>' +
      '<input id="setTarget" name="targetPages" type="number" min="1" max="2000" required value="' + s.targetPages + '"></div>' +
      '<div><label for="setPortions">Porsi per menu</label>' +
      '<input id="setPortions" name="portions" type="number" min="1" max="50" required value="' + s.portions + '"></div></div>' +
      '<div class="switch-row"><span><strong>Mode gelap</strong><br><span class="muted small">Nyaman untuk sahur &amp; tarawih.</span></span>' +
      '<input type="checkbox" name="dark" aria-label="Mode gelap"' + (s.dark ? " checked" : "") + "></div>" +
      '<p class="muted small">Catatan tersimpan per nomor hari Ramadan. Mengganti durasi ke 29 hari menyembunyikan data hari ke-30 dari rekap, tapi datanya tetap tersimpan. Tanggal awal &amp; Idulfitri adalah perkiraan — sesuaikan setelah isbat.</p>' +
      '<div class="btn-row"><button type="submit" class="btn">Simpan pengaturan</button>' +
      '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div></form>' +
      "<hr style=\"border:0;border-top:1px solid var(--border);margin:20px 0\">" +
      "<h3>💾 Cadangan data</h3>" +
      '<p class="muted small">Data hanya ada di browser ini. Ekspor JSON secara berkala, terutama sebelum ganti perangkat. File cadangan <strong>tidak terenkripsi</strong> — simpan di tempat aman.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="backup-export">⬇️ Ekspor JSON</button>' +
      '<label class="btn secondary small" for="importFile" style="margin:0">⬆️ Pulihkan JSON</label>' +
      '<input id="importFile" type="file" accept="application/json,.json" hidden>' +
      '<button type="button" class="btn danger small" data-action="reset-confirm">Hapus semua data</button></div>');
    var fileInput = document.getElementById("importFile");
    fileInput.addEventListener("change", function () {
      if (fileInput.files && fileInput.files[0]) importBackup(fileInput.files[0]);
    });
  }
  function exportBackup() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ramadan-planner-" + toISO(new Date()) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast("Cadangan JSON diunduh 💾");
  }
  function importBackup(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || !parsed.settings || !parsed.days || !parsed.finance) {
          throw new Error("format tidak dikenal");
        }
        openModal("Pulihkan cadangan?",
          "<p>Data saat ini akan <strong>diganti</strong> dengan isi file cadangan. Lanjutkan?</p>" +
          '<div class="btn-row"><button type="button" class="btn" id="confirmImport">Ya, pulihkan</button>' +
          '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div>');
        document.getElementById("confirmImport").addEventListener("click", function () {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          state = load();
          closeModal();
          render();
          toast("Cadangan dipulihkan ✅");
        });
      } catch (e) {
        toast("File cadangan tidak valid ⚠️");
      }
    };
    reader.readAsText(file);
  }
  function openGuide() {
    openModal("Panduan & privasi",
      "<h3>Cara memakai</h3>" +
      "<p><strong>Beranda</strong> — ringkasan hari terpilih: jadwal salat, ibadah, tilawah, menu, dan Kampung Ramadan. Hari yang dipilih berlaku di semua tab; ganti lewat tombol ‹ › atau “Pilih hari”.</p>" +
      "<p><strong>Kampung Ramadan</strong> — tiap amalan yang dicentang menyalakan satu lentera di kampung. Geser untuk memutar 360°.</p>" +
      "<p><strong>Ibadah</strong> — centang 8 amalan dasar, tambah amalanmu sendiri, pakai penghitung zikir, catat halaman tilawah (saran halaman per hari dihitung otomatis), dan tulis refleksi.</p>" +
      "<p><strong>Menu</strong> — atur sahur, takjil, dan berbuka per hari dari menu preset atau menu sendiri. Daftar belanja sepekan terhitung otomatis dari bahan × porsi, dan bisa diubah/ditambah manual.</p>" +
      "<p><strong>Keuangan</strong> — isi dana + THR dan rencana per kategori, lalu catat pengeluaran. Sedekah punya target dan tombol catat sendiri.</p>" +
      "<p><strong>Mudik</strong> — tujuan, tanggal berangkat &amp; kembali, transport, biaya, dan checklist persiapan.</p>" +
      "<p><strong>Rekap</strong> — ringkasan puasa, tilawah, sedekah, pengeluaran, dan rincian 30 hari.</p>" +
      "<h3>Jadwal salat</h3><p>Jadwal di aplikasi ini <strong>perkiraan</strong> dari perhitungan posisi matahari untuk kota pilihanmu, bukan jadwal resmi. Ikuti jadwal masjid setempat; bila berbeda, atur jadwal manual per hari.</p>" +
      "<h3>Privasi &amp; data</h3><p>Tidak ada akun dan tidak ada server: semua catatan tersimpan di <strong>browser perangkat ini</strong> (localStorage) dan tidak dikirim ke mana pun. Konsekuensinya: ganti browser/perangkat berarti data tidak ikut — ekspor JSON di Pengaturan untuk cadangan, lalu pulihkan di perangkat baru. Hindari mode privat/incognito karena data bisa terhapus saat browser ditutup, dan jangan mengedit di dua tab sekaligus.</p>" +
      '<div class="btn-row"><button type="button" class="btn" data-action="modal-close">Mengerti</button></div>', true);
  }

  /* ---------- Kampung Ramadan (canvas isometrik prosedural) ---------- */
  var kampungAngle = 0.6;
  function openKampung() {
    var day = state.selectedDay;
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    openModal("🏘️ Kampung Ramadan",
      '<canvas id="kampungCanvas" width="760" height="460" aria-label="Desa Ramadan isometrik dengan ' +
      done + " dari " + total + ' lentera menyala"></canvas>' +
      '<p class="muted" style="text-align:center">🏮 ' + done + " dari " + total +
      " lentera menyala di " + day + " Ramadan. Centang amalan hari ini untuk menyalakan lentera berikutnya.</p>" +
      '<div class="btn-row" style="justify-content:center">' +
      '<button type="button" class="btn secondary small" data-action="kampung-left">⟲ Putar kiri</button>' +
      '<button type="button" class="btn secondary small" data-action="kampung-right">Putar kanan ⟳</button></div>' +
      '<p class="muted small" style="text-align:center">Geser (drag/swipe) pada gambar untuk memutar 360°.</p>', true);
    drawKampung();
    var canvas = document.getElementById("kampungCanvas");
    var dragging = false, lastX = 0;
    canvas.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      kampungAngle += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
      drawKampung();
    });
    canvas.addEventListener("pointerup", function () { dragging = false; });
    canvas.addEventListener("pointercancel", function () { dragging = false; });
  }
  function drawKampung() {
    var canvas = document.getElementById("kampungCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var day = state.selectedDay;
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    // langit malam
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#081f33"); sky.addColorStop(0.7, "#0e3a4d"); sky.addColorStop(1, "#14532d");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // bintang (posisi tetap)
    ctx.fillStyle = "rgba(255,240,200,.85)";
    for (var i = 0; i < 70; i++) {
      var sx = (i * 137.5) % W, sy = (i * 61.3) % (H * 0.42);
      ctx.beginPath(); ctx.arc(sx, sy, i % 5 === 0 ? 2 : 1.2, 0, Math.PI * 2); ctx.fill();
    }
    // bulan sabit
    ctx.fillStyle = "#f6d47c";
    ctx.beginPath(); ctx.arc(W - 86, 64, 27, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0a2a40";
    ctx.beginPath(); ctx.arc(W - 98, 56, 24, 0, Math.PI * 2); ctx.fill();

    var cosA = Math.cos(kampungAngle), sinA = Math.sin(kampungAngle);
    var scale = 34, cx = W / 2, cy = H * 0.52;
    function proj(x, y, z) {
      var rx = x * cosA - y * sinA;
      var ry = x * sinA + y * cosA;
      return [cx + (rx - ry) * 0.866 * scale, cy + (rx + ry) * 0.5 * scale - (z || 0) * scale];
    }
    function poly(points, fill) {
      ctx.beginPath();
      points.forEach(function (p, idx) { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    }
    function box(x, y, w, d, h, colors) {
      // sisi kanan, kiri, atas
      poly([proj(x + w, y, 0), proj(x + w, y + d, 0), proj(x + w, y + d, h), proj(x + w, y, h)], colors[0]);
      poly([proj(x, y + d, 0), proj(x + w, y + d, 0), proj(x + w, y + d, h), proj(x, y + d, h)], colors[1]);
      poly([proj(x, y, h), proj(x + w, y, h), proj(x + w, y + d, h), proj(x, y + d, h)], colors[2]);
    }
    function roof(x, y, w, d, h, rh, color, color2) {
      var midY = y + d / 2;
      poly([proj(x - 0.12, y - 0.12, h), proj(x + w + 0.12, y - 0.12, h), proj(x + w + 0.12, midY, h + rh), proj(x - 0.12, midY, h + rh)], color);
      poly([proj(x - 0.12, y + d + 0.12, h), proj(x + w + 0.12, y + d + 0.12, h), proj(x + w + 0.12, midY, h + rh), proj(x - 0.12, midY, h + rh)], color2);
    }
    // tanah kampung
    poly([proj(-4.6, -4.6, 0), proj(4.6, -4.6, 0), proj(4.6, 4.6, 0), proj(-4.6, 4.6, 0)], "#1d5c3a");
    // jalan menyilang
    poly([proj(-0.45, -4.6, 0.01), proj(0.45, -4.6, 0.01), proj(0.45, 4.6, 0.01), proj(-0.45, 4.6, 0.01)], "#8a7a5c");
    poly([proj(-4.6, -0.45, 0.01), proj(4.6, -0.45, 0.01), proj(4.6, 0.45, 0.01), proj(-4.6, 0.45, 0.01)], "#97865f");

    // kumpulkan objek lalu gambar dari belakang ke depan
    var objects = [];
    function addObj(x, y, draw) {
      var rx = x * cosA - y * sinA, ry = x * sinA + y * cosA;
      objects.push({ depth: rx + ry, draw: draw });
    }
    // masjid di tengah
    addObj(0, 0, function () {
      box(-1.1, -1.1, 2.2, 2.2, 1.15, ["#e8dcc0", "#d9c9a3", "#f4ecd6"]);
      // kubah
      var cTop = proj(0, 0, 1.15);
      ctx.fillStyle = "#0e7a67";
      ctx.beginPath(); ctx.ellipse(cTop[0], cTop[1], 62, 30, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cTop[0] - 62, cTop[1]); ctx.quadraticCurveTo(cTop[0], cTop[1] - 92, cTop[0] + 62, cTop[1]); ctx.fill();
      ctx.strokeStyle = "#e9b44c"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cTop[0], cTop[1] - 78); ctx.lineTo(cTop[0], cTop[1] - 98); ctx.stroke();
      ctx.fillStyle = "#e9b44c";
      ctx.beginPath(); ctx.arc(cTop[0], cTop[1] - 104, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0e3a4d";
      ctx.beginPath(); ctx.arc(cTop[0] - 4, cTop[1] - 108, 7, 0, Math.PI * 2); ctx.fill();
      // menara
      [[-1.75, -1.75], [1.45, -1.75], [-1.75, 1.45], [1.45, 1.45]].forEach(function (m) {
        box(m[0], m[1], 0.3, 0.3, 2.1, ["#e8dcc0", "#d9c9a3", "#f4ecd6"]);
        var mt = proj(m[0] + 0.15, m[1] + 0.15, 2.1);
        ctx.fillStyle = "#0b5e52";
        ctx.beginPath(); ctx.moveTo(mt[0] - 17, mt[1]); ctx.lineTo(mt[0], mt[1] - 42); ctx.lineTo(mt[0] + 17, mt[1]); ctx.closePath(); ctx.fill();
      });
      // jendela menyala
      ctx.fillStyle = "#ffd98a";
      [-0.6, 0, 0.6].forEach(function (off) {
        var p = proj(off, 1.11, 0.55);
        ctx.beginPath(); ctx.ellipse(p[0], p[1], 7, 12, 0, 0, Math.PI * 2); ctx.fill();
      });
    });
    // rumah-rumah
    var houses = [
      [-3.6, -3.4, "#f2e3c6", "#b3543f"], [-1.9, -3.7, "#e6d7b8", "#8a5a3b"], [1.8, -3.6, "#f2e3c6", "#0e7a67"],
      [3.4, -3.2, "#e9dcbf", "#b3543f"], [-3.7, 1.9, "#e9dcbf", "#0e7a67"], [-3.4, 3.5, "#f2e3c6", "#8a5a3b"],
      [3.5, 2.0, "#e6d7b8", "#b3543f"], [1.9, 3.6, "#f2e3c6", "#0e7a67"], [-1.8, 3.7, "#e9dcbf", "#b3543f"]
    ];
    houses.forEach(function (hs) {
      addObj(hs[0], hs[1], function () {
        box(hs[0], hs[1], 1.25, 1.1, 0.72, [hs[2], "#c9b48c", hs[2]]);
        roof(hs[0], hs[1], 1.25, 1.1, 0.72, 0.42, hs[3], hs[3]);
        var win = proj(hs[0] + 0.62, hs[1] + 1.11, 0.36);
        ctx.fillStyle = done > 0 ? "#ffd98a" : "#5b6b66";
        ctx.fillRect(win[0] - 6, win[1] - 8, 12, 16);
      });
    });
    // pohon
    [[-2.9, -1.6], [2.8, -1.7], [-2.8, 0.9], [2.9, 1.0], [-0.9, -3.9], [0.9, 3.95]].forEach(function (tr) {
      addObj(tr[0], tr[1], function () {
        var base = proj(tr[0], tr[1], 0);
        ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(base[0], base[1] - 34); ctx.stroke();
        ctx.fillStyle = "#2e7d4f";
        [[0, -52, 24], [-17, -40, 17], [17, -40, 17]].forEach(function (c) {
          ctx.beginPath(); ctx.arc(base[0] + c[0], base[1] + c[1], c[2], 0, Math.PI * 2); ctx.fill();
        });
      });
    });
    // lentera mengelilingi masjid: satu per item ibadah
    for (var li = 0; li < total; li++) {
      (function (idx) {
        var ang = (idx / Math.max(1, total)) * Math.PI * 2;
        var lx = Math.cos(ang) * 2.55, ly = Math.sin(ang) * 2.55;
        addObj(lx, ly, function () {
          var base = proj(lx, ly, 0);
          var lit = idx < done;
          ctx.strokeStyle = "#3d2c1c"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(base[0], base[1]); ctx.lineTo(base[0], base[1] - 58); ctx.stroke();
          if (lit) {
            var glow = ctx.createRadialGradient(base[0], base[1] - 70, 2, base[0], base[1] - 70, 44);
            glow.addColorStop(0, "rgba(255,205,90,.95)");
            glow.addColorStop(0.4, "rgba(255,180,60,.45)");
            glow.addColorStop(1, "rgba(255,180,60,0)");
            ctx.fillStyle = glow;
            ctx.beginPath(); ctx.arc(base[0], base[1] - 70, 44, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = lit ? "#ffcf5c" : "#7d8a84";
          ctx.strokeStyle = lit ? "#c98f1b" : "#55635c"; ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(base[0] - 10, base[1] - 58);
          ctx.lineTo(base[0] + 10, base[1] - 58);
          ctx.lineTo(base[0] + 7, base[1] - 84);
          ctx.lineTo(base[0] - 7, base[1] - 84);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = lit ? "#c98f1b" : "#55635c";
          ctx.fillRect(base[0] - 8, base[1] - 90, 16, 6);
        });
      })(li);
    }
    objects.sort(function (a, b) { return a.depth - b.depth; });
    objects.forEach(function (o) { o.draw(); });
  }

  /* ---------- Aksi klik ---------- */
  document.addEventListener("click", function (e) {
    var navBtn = e.target.closest("[data-nav]");
    if (navBtn) { go(navBtn.getAttribute("data-nav")); return; }
    var btn = e.target.closest("[data-action]");
    if (!btn) return;
    var action = btn.getAttribute("data-action");
    var day = state.selectedDay;
    switch (action) {
      case "nav": go(btn.getAttribute("data-view")); break;
      case "modal-close": closeModal(); break;
      case "modal-backdrop":
        if (e.target === btn) closeModal();
        break;
      case "open-settings": openSettings(); break;
      case "open-kampung": openKampung(); break;
      case "kampung-left": kampungAngle -= Math.PI / 8; drawKampung(); break;
      case "kampung-right": kampungAngle += Math.PI / 8; drawKampung(); break;
      case "toggle-daygrid": state.showDayGrid = !state.showDayGrid; render(); break;
      case "select-day":
        state.selectedDay = Number(btn.getAttribute("data-day"));
        state.week = Math.ceil(state.selectedDay / 7);
        render();
        break;
      case "day-prev": if (day > 1) { state.selectedDay--; state.week = Math.ceil(state.selectedDay / 7); render(); } break;
      case "day-next":
        if (day < state.settings.duration) { state.selectedDay++; state.week = Math.ceil(state.selectedDay / 7); render(); }
        break;
      case "toggle-ibadah": {
        var d = dayData(day);
        var id = btn.getAttribute("data-id");
        d.ibadah[id] = !d.ibadah[id];
        render();
        toast(d.ibadah[id] ? "MasyaAllah, tercatat ✓ 🏮" : "Centang dilepas");
        break;
      }
      case "ibadah-delete": {
        var delId = btn.getAttribute("data-id");
        state.customIbadah = state.customIbadah.filter(function (i) { return i.id !== delId; });
        render(); toast("Item ibadah dihapus");
        break;
      }
      case "zikir-plus": {
        var dz = dayData(day);
        dz.zikirCount = (dz.zikirCount || 0) + 1;
        dz.ibadah.zikir = true;
        render();
        break;
      }
      case "zikir-minus": {
        var dm = dayData(day);
        dm.zikirCount = Math.max(0, (dm.zikirCount || 0) - 1);
        render();
        break;
      }
      case "zikir-reset": dayData(day).zikirCount = 0; render(); toast("Hitungan zikir diulangi"); break;
      case "tilawah-input": openTilawah(); break;
      case "reflection-edit": openReflection(); break;
      case "prayer-manual": openPrayerManual(); break;
      case "prayer-revert": {
        var key = toISO(dayDate(day)) + "|" + state.settings.city;
        delete state.manualPrayer[key];
        closeModal(); render(); toast("Kembali ke jadwal perkiraan");
        break;
      }
      case "menu-edit": openMenuEdit(Number(btn.getAttribute("data-day"))); break;
      case "ing-add": {
        var slot = btn.getAttribute("data-slot");
        var wrap = document.getElementById("ings-" + slot);
        var div = document.createElement("div");
        div.innerHTML = ingredientRows([["", 1, ""]]);
        wrap.appendChild(div.firstChild);
        break;
      }
      case "ing-remove": btn.closest(".ing-row").remove(); break;
      case "week-prev": if (state.week > 1) { state.week--; render(); } break;
      case "week-next": if (state.week < weekCount()) { state.week++; render(); } break;
      case "shop-add": openShopItem("manual", ""); break;
      case "shop-edit-manual": openShopItem("manual", btn.getAttribute("data-id")); break;
      case "shop-edit-auto": openShopItem("auto", btn.getAttribute("data-key")); break;
      case "shop-delete-manual":
        state.shopping.manual = state.shopping.manual.filter(function (i) { return i.id !== btn.getAttribute("data-id"); });
        render(); toast("Item belanja dihapus");
        break;
      case "shop-remove-auto":
        state.shopping.removed.push(btn.getAttribute("data-key"));
        render(); toast("Item dihapus dari daftar pekan ini");
        break;
      case "finance-setup": openFinanceSetup(); break;
      case "expense-add": openExpense("belanja", ""); break;
      case "sedekah-add": openExpense("sedekah", "Sedekah"); break;
      case "mudik-cost": openExpense("mudik", "Biaya mudik"); break;
      case "expense-delete":
        state.finance.expenses = state.finance.expenses.filter(function (x) { return x.id !== btn.getAttribute("data-id"); });
        render(); toast("Pengeluaran dihapus");
        break;
      case "mudik-setup": openMudikSetup(); break;
      case "mudik-delete":
        state.mudik.checklist = state.mudik.checklist.filter(function (i) { return i.id !== btn.getAttribute("data-id"); });
        render(); toast("Item persiapan dihapus");
        break;
      case "backup-export": exportBackup(); break;
      case "reset-confirm":
        openModal("Hapus semua data?",
          "<p>Semua catatan ibadah, menu, keuangan, dan pengaturan di browser ini akan dihapus permanen. " +
          "Sudah ekspor cadangan JSON?</p>" +
          '<div class="btn-row"><button type="button" class="btn danger" data-action="reset-do">Ya, hapus semua</button>' +
          '<button type="button" class="btn secondary" data-action="modal-close">Batal</button></div>');
        break;
      case "reset-do":
        localStorage.removeItem(STORAGE_KEY);
        state = defaultState();
        closeModal(); render(); toast("Semua data dihapus");
        break;
    }
  });

  document.addEventListener("change", function (e) {
    var el = e.target.closest("[data-change]");
    if (!el) return;
    var kind = el.getAttribute("data-change");
    if (kind === "shop-check") {
      state.shopping.checked[el.getAttribute("data-key")] = el.checked;
      render();
    } else if (kind === "shop-manual-check") {
      var item = state.shopping.manual.find(function (i) { return i.id === el.getAttribute("data-id"); });
      if (item) item.done = el.checked;
      render();
    } else if (kind === "mudik-check") {
      var mi = state.mudik.checklist.find(function (i) { return i.id === el.getAttribute("data-id"); });
      if (mi) mi.done = el.checked;
      render();
    } else if (kind === "menu-select") {
      var slot = el.getAttribute("data-slot");
      document.getElementById("custom-" + slot).style.display = el.value === "__custom" ? "" : "none";
    }
  });

  /* ---------- Form ---------- */
  document.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-form]");
    if (!form) return;
    e.preventDefault();
    var kind = form.getAttribute("data-form");
    var fd = new FormData(form);
    var day = state.selectedDay;
    if (kind === "tilawah") {
      dayData(day).tilawah = Math.max(0, Number(fd.get("pages")) || 0);
      closeModal(); render(); toast("Bacaan tercatat 📖");
    } else if (kind === "reflection") {
      dayData(day).reflection = String(fd.get("text") || "").trim();
      closeModal(); render(); toast("Refleksi tersimpan 💭");
    } else if (kind === "prayer-manual") {
      var times = {};
      PRAYER_KEYS.forEach(function (pk) { times[pk[0]] = String(fd.get(pk[0])); });
      state.manualPrayer[toISO(dayDate(day)) + "|" + state.settings.city] = times;
      closeModal(); render(); toast("Jadwal manual tersimpan 🕌");
    } else if (kind === "ibadah-add") {
      var label = String(fd.get("label") || "").trim();
      if (label) {
        state.customIbadah.push({ id: uid("ibadah"), label: label, icon: "✨" });
        render(); toast("Amalan “" + label + "” ditambahkan");
      }
    } else if (kind === "menu-edit") {
      var mDay = Number(form.getAttribute("data-day"));
      SLOTS.forEach(function (s) {
        var slot = s[0];
        var val = String(fd.get("menu-" + slot));
        if (val === "__custom") {
          var wrap = document.getElementById("ings-" + slot);
          var names = wrap.querySelectorAll('[name="ing-name"]');
          var qtys = wrap.querySelectorAll('[name="ing-qty"]');
          var units = wrap.querySelectorAll('[name="ing-unit"]');
          var bahan = [];
          names.forEach(function (n, i) {
            var nm = n.value.trim();
            if (nm) bahan.push([nm, Number(qtys[i].value) || 0, units[i].value.trim() || "buah"]);
          });
          dayData(mDay).menu[slot] = {
            kind: "custom",
            name: String(fd.get("custom-name-" + slot) || "").trim() || "Menu sendiri",
            bahan: bahan
          };
        } else {
          dayData(mDay).menu[slot] = { kind: "preset", id: val };
        }
      });
      state.selectedDay = mDay;
      closeModal(); render(); toast("Menu tersimpan 🍱");
    } else if (kind === "shop-item") {
      var itemKind = form.getAttribute("data-kind");
      var ref = form.getAttribute("data-ref");
      var data = {
        name: String(fd.get("name") || "").trim(),
        qty: Number(fd.get("qty")) || 0,
        unit: String(fd.get("unit") || "").trim() || "buah"
      };
      if (itemKind === "auto" && ref) {
        state.shopping.edits[ref] = data;
      } else if (ref) {
        var existing = state.shopping.manual.find(function (i) { return i.id === ref; });
        if (existing) Object.assign(existing, data);
      } else {
        state.shopping.manual.push(Object.assign({ id: uid("belanja"), done: false }, data));
      }
      closeModal(); render(); toast("Daftar belanja diperbarui 🛒");
    } else if (kind === "finance-setup") {
      var f = state.finance;
      f.dana = Number(fd.get("dana")) || 0;
      f.thr = Number(fd.get("thr")) || 0;
      f.plans.belanja = Number(fd.get("plan-belanja")) || 0;
      f.plans.mudik = Number(fd.get("plan-mudik")) || 0;
      f.plans.hadiah = Number(fd.get("plan-hadiah")) || 0;
      f.plans.sedekah = Number(fd.get("plan-sedekah")) || 0;
      f.targetSedekah = Number(fd.get("targetSedekah")) || 0;
      closeModal(); render(); toast("Dana & rencana tersimpan 💰");
    } else if (kind === "expense") {
      state.finance.expenses.push({
        id: uid("pengeluaran"),
        desc: String(fd.get("desc") || "").trim(),
        amount: Math.max(0, Number(fd.get("amount")) || 0),
        category: String(fd.get("category")),
        day: Number(fd.get("day")) || day
      });
      closeModal(); render(); toast("Pengeluaran tercatat ✓");
    } else if (kind === "mudik-setup") {
      state.mudik.tujuan = String(fd.get("tujuan") || "").trim();
      state.mudik.depart = String(fd.get("depart") || "");
      state.mudik.kembali = String(fd.get("kembali") || "");
      state.mudik.transport = String(fd.get("transport"));
      closeModal(); render(); toast("Rencana mudik tersimpan 🚗");
    } else if (kind === "mudik-add") {
      var mLabel = String(fd.get("label") || "").trim();
      if (mLabel) {
        state.mudik.checklist.push({ id: uid("mudik"), label: mLabel, done: false });
        render(); toast("Persiapan ditambahkan 🧳");
      }
    } else if (kind === "settings") {
      var s = state.settings;
      s.name = String(fd.get("name") || "").trim();
      s.city = String(fd.get("city"));
      s.startDate = String(fd.get("startDate")) || s.startDate;
      s.duration = Number(fd.get("duration")) === 29 ? 29 : 30;
      s.targetPages = Math.max(1, Number(fd.get("targetPages")) || 604);
      s.portions = Math.max(1, Number(fd.get("portions")) || 2);
      s.dark = fd.get("dark") === "on";
      if (state.selectedDay > s.duration) state.selectedDay = s.duration;
      state.week = Math.min(state.week, weekCount());
      closeModal(); render(); toast("Pengaturan tersimpan ⚙️");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  /* ---------- Inisialisasi ---------- */
  document.getElementById("cityBtn").addEventListener("click", openSettings);
  document.getElementById("guideBtn").addEventListener("click", openGuide);
  document.getElementById("guideBtn2").addEventListener("click", openGuide);
  document.getElementById("settingsBtn").addEventListener("click", openSettings);
  document.getElementById("settingsBtn2").addEventListener("click", openSettings);
  render();
})();
