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

  /* Sanitasi state dari localStorage/backup: semua field dipaksa ke tipe dan
     rentang yang aman sebelum dirender, supaya file cadangan yang rusak atau
     jahat tidak bisa menyuntikkan markup lewat field numerik/enum. */
  function sanitizeState(s) {
    function num(v, min, max, def) {
      var n = Number(v);
      if (!isFinite(n)) return def;
      return Math.min(max, Math.max(min, n));
    }
    function int(v, min, max, def) { return Math.round(num(v, min, max, def)); }
    function str(v, max) { return String(v == null ? "" : v).slice(0, max || 200); }
    function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    function arr(v, max) { return Array.isArray(v) ? v.slice(0, max || 500) : []; }
    var set = obj(s.settings);
    s.settings = {
      name: str(set.name, 60),
      city: DATA.CITIES.some(function (c) { return c[0] === set.city; }) ? set.city : "Jakarta",
      startDate: /^\d{4}-\d{2}-\d{2}$/.test(set.startDate) ? set.startDate : "2027-02-08",
      duration: Number(set.duration) === 29 ? 29 : 30,
      targetPages: int(set.targetPages, 1, 5000, 604),
      portions: int(set.portions, 1, 50, 2),
      dark: !!set.dark
    };
    s.selectedDay = int(s.selectedDay, 1, 30, 1);
    s.week = int(s.week, 1, 5, 1);
    s.view = ["beranda", "ibadah", "menu", "keuangan", "mudik", "rekap"].indexOf(s.view) >= 0 ? s.view : "beranda";
    var days = {};
    Object.keys(obj(s.days)).forEach(function (k) {
      var dNum = int(k, 1, 30, 0);
      if (!dNum) return;
      var d = obj(s.days[k]);
      var ibadah = {};
      Object.keys(obj(d.ibadah)).forEach(function (ik) { ibadah[str(ik, 60)] = !!d.ibadah[ik]; });
      var menu = {};
      ["sahur", "takjil", "berbuka"].forEach(function (slot) {
        var m = obj(obj(d.menu)[slot]);
        if (m.kind === "preset" && typeof m.id === "string") {
          menu[slot] = { kind: "preset", id: str(m.id, 80) };
        } else if (m.kind === "custom") {
          menu[slot] = {
            kind: "custom",
            name: str(m.name, 120) || "Menu sendiri",
            bahan: arr(m.bahan, 40).map(function (b) {
              b = Array.isArray(b) ? b : [];
              return [str(b[0], 80), num(b[1], 0, 100000, 0), str(b[2], 30) || "buah"];
            }).filter(function (b) { return b[0]; })
          };
        }
      });
      days[dNum] = {
        ibadah: ibadah,
        zikirCount: int(d.zikirCount, 0, 100000, 0),
        reflection: str(d.reflection, 2000),
        tilawah: int(d.tilawah, 0, 5000, 0),
        menu: menu
      };
    });
    s.days = days;
    s.customIbadah = arr(s.customIbadah, 50).map(function (it) {
      it = obj(it);
      return { id: str(it.id, 80), label: str(it.label, 80), icon: str(it.icon, 40) || "sparkle" };
    }).filter(function (it) { return it.id && it.label; });
    var manual = {};
    Object.keys(obj(s.manualPrayer)).forEach(function (k) {
      var t = obj(s.manualPrayer[k]);
      var clean = {};
      ["imsak", "subuh", "zuhur", "asar", "magrib", "isya"].forEach(function (p) {
        if (/^\d{2}:\d{2}$/.test(t[p])) clean[p] = t[p];
      });
      if (Object.keys(clean).length) manual[str(k, 80)] = clean;
    });
    s.manualPrayer = manual;
    var f = obj(s.finance);
    var plans = obj(f.plans);
    s.finance = {
      dana: num(f.dana, 0, 1e12, 0),
      thr: num(f.thr, 0, 1e12, 0),
      targetSedekah: num(f.targetSedekah, 0, 1e12, 0),
      plans: {
        belanja: num(plans.belanja, 0, 1e12, 0),
        mudik: num(plans.mudik, 0, 1e12, 0),
        hadiah: num(plans.hadiah, 0, 1e12, 0),
        sedekah: num(plans.sedekah, 0, 1e12, 0)
      },
      expenses: arr(f.expenses, 2000).map(function (e) {
        e = obj(e);
        return {
          id: str(e.id, 80),
          desc: str(e.desc, 200),
          amount: num(e.amount, 0, 1e12, 0),
          category: ["belanja", "mudik", "hadiah", "sedekah", "lainnya"].indexOf(e.category) >= 0 ? e.category : "lainnya",
          day: int(e.day, 1, 30, 1)
        };
      })
    };
    var md = obj(s.mudik);
    s.mudik = {
      tujuan: str(md.tujuan, 120),
      depart: /^\d{4}-\d{2}-\d{2}$/.test(md.depart) ? md.depart : "",
      kembali: /^\d{4}-\d{2}-\d{2}$/.test(md.kembali) ? md.kembali : "",
      transport: str(md.transport, 60) || "Mobil pribadi",
      checklist: arr(md.checklist, 100).map(function (it) {
        it = obj(it);
        return { id: str(it.id, 80), label: str(it.label, 160), done: !!it.done };
      }).filter(function (it) { return it.id && it.label; })
    };
    var sh = obj(s.shopping);
    var checked = {};
    Object.keys(obj(sh.checked)).forEach(function (k) { checked[str(k, 120)] = !!sh.checked[k]; });
    var edits = {};
    Object.keys(obj(sh.edits)).forEach(function (k) {
      var e = obj(sh.edits[k]);
      edits[str(k, 120)] = { name: str(e.name, 120), qty: num(e.qty, 0, 100000, 0), unit: str(e.unit, 30) || "buah" };
    });
    s.shopping = {
      checked: checked,
      manual: arr(sh.manual, 500).map(function (it) {
        it = obj(it);
        return {
          id: str(it.id, 80), name: str(it.name, 120),
          qty: num(it.qty, 0, 100000, 0), unit: str(it.unit, 30) || "buah", done: !!it.done
        };
      }).filter(function (it) { return it.id && it.name; }),
      edits: edits,
      removed: arr(sh.removed, 500).map(function (k) { return str(k, 120); })
    };
    return s;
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
      return sanitizeState(Object.assign(base, parsed));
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

  /* ---------- Ikon SVG garis 1.5px (digambar sendiri, gaya Lucide) ---------- */
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    mosque: '<path d="M12 2v1.5"/><path d="M12 3.5c3 2.6 5 4.8 5 7.5H7c0-2.7 2-4.9 5-7.5Z"/><path d="M4 21v-7h16v7"/><path d="M2.5 21h19"/><path d="M10 21v-3.5a2 2 0 0 1 4 0V21"/>',
    utensils: '<path d="M7 3v6"/><path d="M4.5 3v3.5a2.5 2.5 0 0 0 5 0V3"/><path d="M7 9.5V21"/><ellipse cx="17" cy="7" rx="3" ry="4"/><path d="M17 11v10"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10.5h18"/><circle cx="16.5" cy="15" r="1.1" fill="currentColor" stroke="none"/>',
    car: '<path d="M4.5 15 6 9.6A2 2 0 0 1 7.9 8h8.2a2 2 0 0 1 1.9 1.6L19.5 15"/><path d="M3 15h18v4h-2.6"/><path d="M3 19h2.6"/><path d="M8.6 19h6.8"/><circle cx="7" cy="17" r="1.4"/><circle cx="17" cy="17" r="1.4"/>',
    chart: '<path d="M3 20.5h18"/><path d="M6.5 20.5v-6"/><path d="M11 20.5V5"/><path d="M15.5 20.5v-9"/><path d="M20 20.5v-13"/>',
    pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4A2.6 2.6 0 1 1 12 12.6V14"/><path d="M12 17.2h.01"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
    sunrise: '<path d="M12 8.5V3"/><path d="M8.6 5.6 12 2.2l3.4 3.4"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M3 18h18"/><path d="M5.5 21.5h13"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/>',
    "cloud-sun": '<circle cx="8" cy="8" r="3"/><path d="M8 2.5v1.6M2.5 8h1.6M4.1 4.1l1.1 1.1M11.9 4.1l-1.1 1.1"/><path d="M7.5 20.5h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 13.4a3.7 3.7 0 0 0-.1 7.1Z"/>',
    sunset: '<path d="M12 3v5.5"/><path d="M8.6 5.6 12 9l3.4-3.4"/><path d="M6 18a6 6 0 0 1 12 0"/><path d="M3 18h18"/><path d="M5.5 21.5h13"/>',
    stars: '<path d="M17.5 15.5A7.5 7.5 0 1 1 8.5 6a6.2 6.2 0 0 0 9 9.5Z"/><path d="M17.5 3.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/>',
    beads: '<circle cx="12" cy="11.5" r="7.5" stroke-dasharray="0.1 3.93" stroke-width="2.8"/><path d="M12 19v3"/>',
    book: '<path d="M5 20.5V5a1.5 1.5 0 0 1 1.5-1.5H19v16H6.5A1.5 1.5 0 0 0 5 21Z"/><path d="M5 20.5A1.5 1.5 0 0 0 6.5 22H19"/>',
    pen: '<path d="M14.5 4.5 19.5 9.5 8 21H3v-5Z"/><path d="M13 6l5 5"/>',
    cart: '<path d="M3 4h2l2.3 11.2A1.8 1.8 0 0 0 9.1 16.5h8.6a1.8 1.8 0 0 0 1.8-1.4L21 8H6"/><circle cx="9.5" cy="20.3" r="1.2"/><circle cx="17.5" cy="20.3" r="1.2"/>',
    heart: '<path d="M12 20.5S4.7 16 3 11.4A5 5 0 0 1 12 7.6a5 5 0 0 1 9 3.8C19.3 16 12 20.5 12 20.5Z"/>',
    suitcase: '<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M3 13h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    lantern: '<path d="M9.5 3h5"/><path d="M12 3v2.5"/><path d="M9 5.5h6l1.2 3H7.8Z"/><path d="M8.6 8.5h6.8l1 10.5H7.6Z"/><path d="M12 8.5V19"/><path d="M10 21.5h4"/>',
    village: '<path d="M3 20.5v-6.5L8 9.5l5 4.5v6.5"/><path d="M6 20.5v-4h4v4"/><path d="M13 20.5v-5.5l4-3.5 4 3.5v5.5"/><path d="M2.5 20.5h19"/>',
    check: '<path d="M4.5 12.5 10 18 19.5 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    "rotate-left": '<path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.2L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
    "rotate-right": '<path d="M20.5 12a8.5 8.5 0 1 1-2.8-6.2l2.8 2.7"/><path d="M20.5 3.5v5h-5"/>',
    download: '<path d="M12 4v10.5"/><path d="M6.8 10.3 12 15.5l5.2-5.2"/><path d="M4 20h16"/>',
    upload: '<path d="M12 14.5V4"/><path d="M6.8 8.7 12 3.5l5.2 5.2"/><path d="M4 20h16"/>',
    database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8v-13"/><path d="M4.5 12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8"/>',
    trash: '<path d="M4 7h16"/><path d="M9.5 7V4h5v3"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/>',
    "chevron-left": '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
    "chevron-right": '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17"/><path d="M8 3v4M16 3v4"/>',
    sparkle: '<path d="M11 3.5 12.8 9 18.5 10.8 12.8 12.6 11 18.5 9.2 12.6 3.5 10.8 9.2 9Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
    message: '<path d="M21 14.5a2 2 0 0 1-2 2H8.5L4 20.5v-14A2 2 0 0 1 6 4.5h13a2 2 0 0 1 2 2Z"/>',
    gift: '<rect x="4" y="10" width="16" height="10.5"/><path d="M12 10v10.5"/><path d="M3.5 6.5h17V10h-17Z"/><path d="M12 6.5a2.8 2.8 0 1 1 2.8-2.8c0 1.9-2.8 2.8-2.8 2.8Zm0 0a2.8 2.8 0 1 0-2.8-2.8c0 1.9 2.8 2.8 2.8 2.8Z"/>',
    receipt: '<path d="M6 3h12v18l-2-1.6L14 21l-2-1.6L10 21l-2-1.6L6 21Z"/><path d="M9.2 8h5.6"/><path d="M9.2 12h5.6"/>',
    checklist: '<path d="M10 6h10.5"/><path d="M10 12h10.5"/><path d="M10 18h10.5"/><path d="m3.5 6 1.6 1.6L8 4.7"/><path d="m3.5 12 1.6 1.6L8 10.7"/><path d="m3.5 18 1.6 1.6L8 16.7"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || ICONS.sparkle) + "</svg>";
  }
  function ibadahIcon(it) {
    if (it.icon && ICONS[it.icon]) return icon(it.icon);
    if (it.icon) return '<span class="custom-icon" aria-hidden="true">' + esc(it.icon) + "</span>";
    return icon("sparkle");
  }
  function pageHead(title, sub) {
    return '<div class="page-head"><h2>' + title + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + "</div>";
  }
  function emptyState(ic, text, actionHtml) {
    return '<div class="empty-state"><div class="empty-art">' + icon(ic) + "</div><p>" + text + "</p>" +
      (actionHtml ? '<div class="btn-row">' + actionHtml + "</div>" : "") + "</div>";
  }
  function cardHead(title, meta, ic) {
    return '<div class="card-head">' +
      (ic ? '<span class="head-icon">' + icon(ic) + "</span>" : "") +
      "<h3>" + title + "</h3>" +
      (meta ? '<span class="head-meta">' + meta + "</span>" : "") + "</div>";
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
    el.innerHTML = icon("check") + "<span></span>";
    el.lastChild.textContent = msg;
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
    var now = new Date();
    var isToday = toISO(dayDate(day)) === toISO(now);
    var nowHM = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    var nextKey = null;
    if (isToday) {
      for (var i = 0; i < PRAYER_KEYS.length; i++) {
        if (p.times[PRAYER_KEYS[i][0]] > nowHM) { nextKey = PRAYER_KEYS[i][0]; break; }
      }
    }
    var stops = PRAYER_KEYS.map(function (pk) {
      var cls = pk[0] === "magrib" ? " highlight" : (pk[0] === nextKey ? " next" : "");
      return '<div class="prayer-row' + cls + '"><span class="pdot" aria-hidden="true"></span>' +
        '<span class="pname">' + pk[1] + "</span>" +
        (pk[0] === nextKey ? '<span class="pnext">Berikutnya</span>' : "") +
        '<span class="ptime">' + esc(p.times[pk[0]]) + "</span></div>";
    }).join("");
    return '<section class="card">' + cardHead("Jadwal imsak &amp; salat",
      (p.manual ? '<span class="badge quiet">Manual</span>' : '<span class="badge">Perkiraan</span>'), "clock") +
      '<p class="prayer-meta">' + esc(city.name) + " (" + city.tzLabel + ") · " + fmtDate(dayDate(day)) + "</p>" +
      '<div class="prayer-list">' + stops + "</div>" +
      '<p class="caption" style="margin-top:16px">Perkiraan dari posisi matahari — ikuti jadwal masjid setempat atau jadwal resmi.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="prayer-manual">' +
      icon("clock") + "Atur jadwal manual</button></div></section>";
  }

  /* ---------- Komponen bersama ---------- */
  function dayBar() {
    var day = state.selectedDay;
    var dur = state.settings.duration;
    var cells = "";
    for (var d = 1; d <= dur; d++) {
      cells += '<button type="button" class="daycell' + (d === day ? " active" : "") + '" data-action="select-day" data-day="' + d + '" aria-label="Pilih ' + d + ' Ramadan" aria-current="' + (d === day) + '">' +
        (dayHasRecord(d) ? '<span class="dot" aria-hidden="true"></span>' : "") + d +
        "<small>" + fmtDateShort(dayDate(d)) + "</small></button>";
    }
    var rel = daysUntil(dayDate(day));
    var status = rel > 0 ? "Rencana" : (rel === 0 ? "Hari ini" : "Sudah lewat");
    return '<div class="daybar' + (state.showDayGrid ? " has-grid" : "") + '"><div class="daybar-row">' +
      '<button type="button" class="arrow-btn" data-action="day-prev" aria-label="Hari sebelumnya" ' + (day <= 1 ? "disabled" : "") + ">" + icon("chevron-left") + "</button>" +
      '<div style="flex:1;min-width:0"><div class="day-title">' + day + " Ramadan — " + fmtDate(dayDate(day)) +
      ' · <span class="day-status">' + status + "</span></div></div>" +
      '<button type="button" class="arrow-btn" data-action="day-next" aria-label="Hari berikutnya" ' + (day >= dur ? "disabled" : "") + ">" + icon("chevron-right") + "</button>" +
      '<button type="button" class="btn secondary small" data-action="toggle-daygrid" aria-expanded="' + !!state.showDayGrid + '">' +
      icon("calendar") + "Pilih hari</button>" +
      "</div>" + (state.showDayGrid ? '<div class="daygrid">' + cells + "</div>" : "") + "</div>";
  }
  function ibadahList(day) {
    var d = dayData(day);
    return '<div class="ibadah-list">' + ibadahItems().map(function (it) {
      var done = !!d.ibadah[it.id];
      return '<button type="button" class="ibadah-row' + (done ? " done" : "") + '" data-action="toggle-ibadah" data-id="' + esc(it.id) +
        '" aria-pressed="' + done + '"><span class="check-circle">' + icon("check") + "</span>" +
        '<span class="ib-icon">' + ibadahIcon(it) + "</span>" +
        '<span class="ib-label">' + esc(it.label) + "</span>" +
        (done ? '<span class="ib-state">Selesai</span>' : "") + "</button>";
    }).join("") + "</div>";
  }
  function ibadahChips(day) {
    var d = dayData(day);
    return '<div class="ibadah-chips">' + ibadahItems().map(function (it) {
      var done = !!d.ibadah[it.id];
      return '<button type="button" class="ibadah-chip' + (done ? " done" : "") + '" data-action="toggle-ibadah" data-id="' + esc(it.id) +
        '" aria-pressed="' + done + '">' + ibadahIcon(it) + "<span>" + esc(it.label) + "</span></button>";
    }).join("") + "</div>";
  }
  function donut(percent) {
    var r = 42, c = 2 * Math.PI * r;
    var filled = (Math.min(100, percent) / 100) * c;
    return '<svg class="donut" viewBox="0 0 104 104" role="img" aria-label="Progres tilawah ' + percent + ' persen">' +
      '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="var(--surface-sunken)" stroke-width="11"/>' +
      '<circle cx="52" cy="52" r="' + r + '" fill="none" stroke="var(--primary)" stroke-width="11" stroke-linecap="round" ' +
      'stroke-dasharray="' + filled + " " + c + '" transform="rotate(-90 52 52)"/>' +
      '<text x="52" y="58" text-anchor="middle" font-size="20">' + percent + "%</text></svg>";
  }
  function heroArt() {
    // Adegan prosedural buatan sendiri: langit hijau dalam, bintang, sabit emas,
    // lengkung arch, lentera gantung berkedip, masjid berkubah, rumah, palem.
    var stars = "";
    var starPos = [[70,52],[150,30],[235,66],[330,38],[430,58],[520,30],[615,52],[705,34],[800,60],[905,36],[1010,58],[1105,40],[1150,86],[60,120],[300,110],[960,112],[540,96],[180,140],[1080,150]];
    starPos.forEach(function (pt, i) {
      stars += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="' + (i % 4 === 0 ? 2.2 : 1.4) + '" fill="#F3E3C2" opacity="' + (0.45 + (i % 3) * 0.2) + '"/>';
    });
    function lantern(x, len, cls) {
      var y = len;
      return '<g><line x1="' + x + '" y1="0" x2="' + x + '" y2="' + y + '" stroke="#C9A24B" stroke-width="1.6"/>' +
        '<ellipse class="lantern-glow ' + cls + '" cx="' + x + '" cy="' + (y + 30) + '" rx="30" ry="34" fill="#E9C46A" opacity="0.28"/>' +
        '<path d="M' + (x - 9) + " " + y + "h18l3 9h-24Z\" fill=\"#C98A1B\"/>" +
        '<path d="M' + (x - 11) + " " + (y + 9) + "h22l3.5 34h-29Z\" fill=\"#F2C94C\"/>" +
        '<path d="M' + x + " " + (y + 9) + "v34M" + (x - 7) + " " + (y + 9) + "l2 34M" + (x + 7) + " " + (y + 9) + 'l-2 34" stroke="#C98A1B" stroke-width="1.6" fill="none"/>' +
        '<path d="M' + (x - 8) + " " + (y + 43) + "h16l-3 8h-10Z\" fill=\"#C98A1B\"/></g>";
    }
    function house(x, w, h, roof) {
      var base = 420;
      return '<g><rect x="' + x + '" y="' + (base - h) + '" width="' + w + '" height="' + h + '" fill="#04231D"/>' +
        '<path d="M' + (x - 10) + " " + (base - h) + " L" + (x + w / 2) + " " + (base - h - roof) + " L" + (x + w + 10) + " " + (base - h) + 'Z" fill="#03201A"/>' +
        '<rect x="' + (x + w / 2 - 9) + '" y="' + (base - h + 22) + '" width="18" height="26" rx="9" fill="#FFD98A" opacity="0.92"/></g>';
    }
    function palm(x, flip) {
      var d = flip ? -1 : 1;
      return '<g stroke="#04231D" fill="none" stroke-width="7" stroke-linecap="round">' +
        '<path d="M' + x + ' 420 C ' + (x + 6 * d) + ' 370, ' + (x + 16 * d) + ' 336, ' + (x + 30 * d) + ' 312"/>' +
        '<g stroke-width="6">' +
        '<path d="M' + (x + 30 * d) + ' 312 C ' + (x + 2 * d) + ' 288, ' + (x - 34 * d) + ' 288, ' + (x - 58 * d) + ' 306"/>' +
        '<path d="M' + (x + 30 * d) + ' 312 C ' + (x + 34 * d) + ' 282, ' + (x + 62 * d) + ' 272, ' + (x + 88 * d) + ' 282"/>' +
        '<path d="M' + (x + 30 * d) + ' 312 C ' + (x + 52 * d) + ' 292, ' + (x + 84 * d) + ' 296, ' + (x + 102 * d) + ' 316"/>' +
        '<path d="M' + (x + 30 * d) + ' 312 C ' + (x + 10 * d) + ' 284, ' + (x - 16 * d) + ' 276, ' + (x - 40 * d) + ' 282"/>' +
        "</g></g>";
    }
    return '<svg class="hero-art" viewBox="0 0 1200 420" aria-hidden="true" preserveAspectRatio="xMidYMax slice">' +
      '<defs><linearGradient id="heroSky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#063F35" stop-opacity="0"/><stop offset="1" stop-color="#04231D" stop-opacity="0.55"/>' +
      '</linearGradient></defs>' +
      '<rect width="1200" height="420" fill="url(#heroSky)"/>' + stars +
      // lengkung arch dekoratif
      '<path d="M90 420V230a150 150 0 0 1 300 0v190" fill="none" stroke="#E9C46A" stroke-width="1.6" opacity="0.22"/>' +
      '<path d="M810 420V230a150 150 0 0 1 300 0v190" fill="none" stroke="#E9C46A" stroke-width="1.6" opacity="0.22"/>' +
      // sabit emas
      '<g><circle cx="1064" cy="74" r="30" fill="#E9C46A"/><circle cx="1051" cy="65" r="26" fill="#084C40"/>' +
      '<path d="M1108 44l2.6 6.8 6.8 2.6-6.8 2.6-2.6 6.8-2.6-6.8-6.8-2.6 6.8-2.6Z" fill="#F3E3C2"/></g>' +
      lantern(150, 58, "") + lantern(1058, 92, "d1") + lantern(1136, 44, "d2") +
      // masjid tengah
      '<g>' +
      '<rect x="438" y="318" width="324" height="102" fill="#04231D"/>' +
      '<path d="M600 196c58 44 82 72 82 104H518c0-32 24-60 82-104Z" fill="#C9973F"/>' +
      '<path d="M600 196c58 44 82 72 82 104h-30c0-34-18-66-52-104Z" fill="#C98A1B" opacity="0.55"/>' +
      '<rect x="596" y="164" width="8" height="36" fill="#C9973F"/>' +
      '<circle cx="600" cy="154" r="11" fill="#E9C46A"/><circle cx="594" cy="149" r="9.5" fill="#084C40"/>' +
      '<rect x="392" y="248" width="34" height="172" fill="#04231D"/>' +
      '<path d="M409 196l24 54h-48Z" fill="#0E6B5C"/><rect x="406" y="178" width="6" height="22" fill="#C9973F"/><circle cx="409" cy="172" r="6" fill="#E9C46A"/>' +
      '<rect x="774" y="248" width="34" height="172" fill="#04231D"/>' +
      '<path d="M791 196l24 54h-48Z" fill="#0E6B5C"/><rect x="788" y="178" width="6" height="22" fill="#C9973F"/><circle cx="791" cy="172" r="6" fill="#E9C46A"/>' +
      '<g fill="#FFD98A"><rect x="500" y="348" width="22" height="40" rx="11"/><rect x="556" y="348" width="22" height="40" rx="11"/>' +
      '<rect x="622" y="348" width="22" height="40" rx="11"/><rect x="678" y="348" width="22" height="40" rx="11"/>' +
      '<rect x="401" y="282" width="16" height="28" rx="8"/><rect x="783" y="282" width="16" height="28" rx="8"/></g>' +
      '<path d="M578 420v-52a22 22 0 0 1 44 0v52Z" fill="#03201A"/>' +
      "</g>" +
      house(96, 128, 84, 44) + house(248, 104, 64, 36) + house(848, 104, 64, 36) + house(976, 128, 84, 44) +
      palm(52, false) + palm(1148, true) +
      '<rect x="0" y="414" width="1200" height="6" fill="#03201A"/>' +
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
      : (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Selamat Idulfitri");
    var menuRows = SLOTS.map(function (s) {
      return '<div class="menu-slot"><span class="slot-name">' + s[1] + "</span>" +
        '<span class="slot-dish">' + esc(resolveMenu(menuFor(day, s[0]), s[0]).name) + "</span></div>";
    }).join("");
    return '<section class="hero">' + heroArt() +
      '<div class="hero-inner"><h1>Assalamu’alaikum' + name + "</h1>" +
      '<p class="hero-sub">Pendamping Ramadan kamu: ibadah, tilawah, menu, keuangan, sedekah, sampai mudik — satu tempat, tanpa login.</p>' +
      '<div class="hero-pills"><span class="pill countdown">' + icon("clock") + countdown + "</span>" +
      '<span class="pill">' + icon("lantern") + done + " dari " + total + " lentera menyala</span></div>" +
      '<button type="button" class="btn-hero" data-action="open-kampung">' + icon("village") + "Kampung 3D</button>" +
      "</div></section>" +
      dayBar() +
      '<div class="grid home-grid">' + prayerCard(day) +
      '<section class="card">' + cardHead("Ibadah harian", done + "/" + total, "mosque") +
      ibadahChips(day) +
      '<p class="caption" style="margin-top:14px">Ketuk chip untuk mencatat. Tiap amalan menyalakan satu lentera di Kampung 3D.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="nav" data-view="ibadah">Buka tab Ibadah</button></div></section>' +
      '<section class="card tilawah-home">' + cardHead("Tilawah", null, "book") +
      '<div class="donut-wrap">' + donut(k.percent) +
      '<div><div class="stat-num">' + k.read + ' <span class="stat-unit">/ ' + k.target + " halaman dibaca</span></div>" +
      '<p class="muted small">Saran hari ini: <strong>' + k.perDay + " halaman</strong> agar khatam tepat waktu.</p></div></div>" +
      '<div class="btn-row"><button type="button" class="btn small" data-action="tilawah-input">' + icon("book") + "Catat bacaan hari ini</button>" +
      '<button type="button" class="btn secondary small" data-action="open-settings">Atur target</button></div></section>' +
      "</div>" +
      '<section class="card menu-home">' + cardHead("Menu " + day + " Ramadan", fmtDateShort(dayDate(day)), "utensils") +
      '<div class="menu-home-grid">' + menuRows + "</div>" +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="menu-edit" data-day="' + day + '">' + icon("pen") + "Ubah menu</button>" +
      '<button type="button" class="btn secondary small" data-action="nav" data-view="menu">Sepekan &amp; belanja</button></div></section>';
  }

  function viewIbadah() {
    var day = state.selectedDay;
    var d = dayData(day);
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    var k = khatamInfo();
    var toFitri = daysUntil(idulfitriDate());
    var customRows = state.customIbadah.map(function (it) {
      return '<div class="row-item"><span class="ib-icon" style="color:var(--ink-muted);display:inline-flex">' + ibadahIcon(it) + '</span><span class="grow">' + esc(it.label) +
        '</span><button type="button" class="del-btn" data-action="ibadah-delete" data-id="' + esc(it.id) +
        '" aria-label="Hapus item ' + esc(it.label) + '">' + icon("trash") + "</button></div>";
    }).join("");
    return pageHead("Ibadah",
      (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Idulfitri telah tiba") +
      " · perkiraan Idulfitri " + fmtDate(idulfitriDate()) + " (menunggu isbat).") +
      dayBar() +
      '<div class="grid split-grid"><div><section class="card">' +
      cardHead("Amalan " + day + " Ramadan", done + " dari " + total + " selesai", "mosque") +
      '<div class="progress"><div style="width:' + Math.round((done / total) * 100) + '%"></div></div>' +
      ibadahList(day) +
      '<div class="zikir-box"><div class="zikir-info"><strong>' + icon("beads") + "Penghitung zikir</strong>" +
      '<div class="muted small">Ketuk tombol tambah setiap selesai satu hitungan.</div></div>' +
      '<button type="button" class="counter-btn minus" data-action="zikir-minus" aria-label="Kurangi hitungan zikir">' + icon("minus", "lg") + "</button>" +
      '<div class="zikir-count" aria-live="polite">' + (d.zikirCount || 0) + "</div>" +
      '<button type="button" class="counter-btn" data-action="zikir-plus" aria-label="Tambah hitungan zikir">' + icon("plus", "lg") + "</button>" +
      '<button type="button" class="btn secondary small" data-action="zikir-reset">Ulangi</button></div>' +
      '<h3 style="font-size:1rem;font-weight:650;margin:24px 0 4px">Amalan tambahan</h3>' +
      (customRows || '<p class="muted small">Belum ada amalan tambahan. Tambahkan amalanmu sendiri, misalnya Duha, Witir, atau sedekah subuh.</p>') +
      '<form data-form="ibadah-add"><label for="newIbadah">Nama amalan baru</label>' +
      '<div class="inline-form"><input id="newIbadah" name="label" maxlength="40" placeholder="cth. Salat Duha" required>' +
      '<button type="submit" class="btn small">' + icon("plus") + "Tambah</button></div></form></section>" +
      prayerCard(day) + "</div><div>" +
      '<section class="card">' + cardHead("Tilawah &amp; target khatam", null, "book") +
      '<div class="donut-wrap">' + donut(k.percent) +
      '<div><div class="stat-num">' + k.read + ' <span class="stat-unit">/ ' + k.target + " halaman</span></div>" +
      '<p class="muted small">Sisa ' + k.remaining + " halaman · saran <strong>" + k.perDay + " halaman/hari</strong> mulai hari terpilih.</p>" +
      '<p class="muted small">Hari ini tercatat: <strong>' + (d.tilawah || 0) + " halaman</strong></p></div></div>" +
      '<div class="btn-row"><button type="button" class="btn small" data-action="tilawah-input">' + icon("book") + "Catat bacaan hari ini</button>" +
      '<button type="button" class="btn secondary small" data-action="open-settings">Atur target halaman</button></div></section>' +
      '<section class="card">' + cardHead("Refleksi hari ini", null, "message") +
      (d.reflection
        ? "<p>" + esc(d.reflection).replace(/\n/g, "<br>") + "</p>" +
          '<div class="btn-row"><button type="button" class="btn secondary small" data-action="reflection-edit">' + icon("pen") + "Ubah refleksi</button></div>"
        : emptyState("message", "Belum ada catatan. Tulis satu hal yang kamu syukuri atau pelajari hari ini.",
            '<button type="button" class="btn small" data-action="reflection-edit">' + icon("pen") + "Tulis refleksi</button>")) +
      "</section></div></div>";
  }

  function viewMenu() {
    var week = Math.min(state.week, weekCount());
    var days = weekDays(week);
    var cards = days.map(function (day) {
      var rows = SLOTS.map(function (sl) {
        return '<div class="menu-slot"><span class="slot-name">' + sl[1] + "</span>" +
          '<span class="slot-dish">' + esc(resolveMenu(menuFor(day, sl[0]), sl[0]).name) + "</span></div>";
      }).join("");
      return '<button type="button" class="card menu-day' + (day === state.selectedDay ? " selected" : "") +
        '" data-action="menu-edit" data-day="' + day + '" aria-label="Ubah menu ' + day + ' Ramadan">' +
        '<span class="menu-day-head"><h3>' + day + " Ramadan</h3>" +
        '<span class="caption">' + fmtDateShort(dayDate(day)) + (day === state.selectedDay ? " · terpilih" : "") + "</span></span>" +
        rows + '<span class="menu-edit-hint">' + icon("pen") + "Ubah menu</span></button>";
    }).join("");
    var auto = shoppingAutoItems(week);
    var autoRows = auto.map(function (it) {
      var checked = !!state.shopping.checked[it.key];
      return '<div class="row-item"><input type="checkbox" data-change="shop-check" data-key="' + esc(it.key) + '"' +
        (checked ? " checked" : "") + ' aria-label="Tandai ' + esc(it.name) + ' sudah dibeli">' +
        '<span class="grow' + (checked ? " strike" : "") + '">' + esc(it.name) + (it.edited ? ' <span class="badge quiet">diubah</span>' : "") + "</span>" +
        '<span class="row-qty">' + fmtQty(it.qty) + " " + esc(it.unit) + "</span>" +
        '<button type="button" class="edit-btn" data-action="shop-edit-auto" data-key="' + esc(it.key) + '" aria-label="Ubah ' + esc(it.name) + '">' + icon("pen") + "</button>" +
        '<button type="button" class="del-btn" data-action="shop-remove-auto" data-key="' + esc(it.key) + '" aria-label="Hapus ' + esc(it.name) + ' dari daftar">' + icon("trash") + "</button></div>";
    }).join("");
    var manualRows = state.shopping.manual.map(function (it) {
      return '<div class="row-item"><input type="checkbox" data-change="shop-manual-check" data-id="' + esc(it.id) + '"' +
        (it.done ? " checked" : "") + ' aria-label="Tandai ' + esc(it.name) + ' sudah dibeli">' +
        '<span class="grow' + (it.done ? " strike" : "") + '">' + esc(it.name) + ' <span class="badge quiet">manual</span></span>' +
        '<span class="row-qty">' + fmtQty(it.qty) + " " + esc(it.unit) + "</span>" +
        '<button type="button" class="edit-btn" data-action="shop-edit-manual" data-id="' + esc(it.id) + '" aria-label="Ubah ' + esc(it.name) + '">' + icon("pen") + "</button>" +
        '<button type="button" class="del-btn" data-action="shop-delete-manual" data-id="' + esc(it.id) + '" aria-label="Hapus ' + esc(it.name) + '">' + icon("trash") + "</button></div>";
    }).join("");
    var shopBody = (autoRows + manualRows)
      ? autoRows + manualRows
      : emptyState("cart", "Daftar belanja pekan ini kosong. Tambahkan item manual untuk mulai.",
          '<button type="button" class="btn small" data-action="shop-add">' + icon("plus") + "Tambah item belanja</button>");
    return pageHead("Menu &amp; belanja", "Sahur, takjil, dan berbuka sepekan — ketuk hari untuk mengubah menunya.") +
      '<div class="weekbar"><button type="button" class="arrow-btn" data-action="week-prev" aria-label="Pekan sebelumnya" ' + (week <= 1 ? "disabled" : "") + ">" + icon("chevron-left") + "</button>" +
      '<span class="week-title">Pekan ' + week + "</span>" +
      '<span class="week-range">' + fmtDateShort(dayDate(days[0])) + " – " + fmtDateShort(dayDate(days[days.length - 1])) + "</span>" +
      '<button type="button" class="arrow-btn" data-action="week-next" aria-label="Pekan berikutnya" ' + (week >= weekCount() ? "disabled" : "") + ">" + icon("chevron-right") + "</button></div>" +
      '<div class="grid menu-grid" style="margin-bottom:16px">' + cards + "</div>" +
      '<section class="card">' + cardHead("Daftar belanja pekan " + week, state.settings.portions + " porsi per menu", "cart") +
      '<p class="muted small">Dihitung otomatis dari menu pekan ini. Centang yang sudah dibeli, ubah atau hapus seperlunya, atau tambah item manual — centang manual tidak hilang saat porsi diubah.</p>' +
      shopBody +
      '<div class="btn-row"><button type="button" class="btn small" data-action="shop-add">' + icon("plus") + "Tambah item belanja</button>" +
      '<button type="button" class="btn secondary small" data-action="open-settings">Ubah porsi</button></div></section>';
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
      return '<div class="bar-row"><div class="bar-head"><span>' + c.label + '</span><span class="bar-amt">' +
        rupiah(actual) + ' <span class="muted">dari rencana ' + rupiah(plan) + "</span></span></div>" +
        '<div class="progress"><div style="width:' + pct + '%"></div></div></div>';
    }).join("");
    var rows = f.expenses.slice().reverse().map(function (e) {
      return '<div class="row-item"><span class="grow"><strong>' + esc(e.desc) + '</strong><br><span class="muted small">' +
        categoryLabel(e.category) + " · " + e.day + " Ramadan</span></span>" +
        '<span class="row-qty">' + rupiah(e.amount) + "</span>" +
        '<button type="button" class="del-btn" data-action="expense-delete" data-id="' + esc(e.id) +
        '" aria-label="Hapus pengeluaran ' + esc(e.desc) + '">' + icon("trash") + "</button></div>";
    }).join("");
    return pageHead("Keuangan Ramadan", "Dana, THR, rencana per kategori, dan sedekah — semua tercatat di browser ini.") +
      '<section class="card"><div class="summary-band cols-3">' +
      '<div class="summary-cell"><div class="stat-label">Dana tersedia</div><div class="stat-num">' + rupiah(t.available) + '</div><div class="caption">Dana Ramadan + THR</div></div>' +
      '<div class="summary-cell"><div class="stat-label">Terpakai</div><div class="stat-num">' + rupiah(t.spent) + '</div><div class="caption">' + t.percentUsed + "% dari dana</div></div>" +
      '<div class="summary-cell"><div class="stat-label">Sisa dana</div><div class="stat-num">' + rupiah(t.remaining) + '</div><div class="caption">Jaga sampai Lebaran ya</div></div>' +
      "</div>" +
      '<div class="btn-row"><button type="button" class="btn" data-action="expense-add">' + icon("plus") + "Catat pengeluaran</button>" +
      '<button type="button" class="btn secondary" data-action="finance-setup">Atur dana &amp; rencana</button></div></section>' +
      '<div class="grid split-grid flip"><section class="card">' + cardHead("Sedekah", sedekahPct + "% dari target", "heart") +
      '<div class="stat-num">' + rupiah(t.sedekah) + '</div>' +
      '<p class="muted small">dari target ' + rupiah(f.targetSedekah) + "</p>" +
      '<div class="progress gold"><div style="width:' + sedekahPct + '%"></div></div>' +
      '<div class="btn-row"><button type="button" class="btn accent-soft small" data-action="sedekah-add">' + icon("heart") + "Catat sedekah</button></div></section>" +
      '<section class="card">' + cardHead("Rencana vs realisasi", null, "chart") + bars + "</section></div>" +
      '<section class="card">' + cardHead("Catatan pengeluaran", f.expenses.length + " catatan", "receipt") +
      (rows || emptyState("receipt", "Belum ada pengeluaran tercatat. Catat belanja atau buka bersama pertamamu.",
        '<button type="button" class="btn small" data-action="expense-add">' + icon("plus") + "Catat pengeluaran</button>")) + "</section>";
  }

  function viewMudik() {
    var m = state.mudik;
    var t = financeTotals(state.finance);
    var doneCount = m.checklist.filter(function (i) { return i.done; }).length;
    var countdown = "";
    if (m.depart) {
      var dd = daysUntil(parseDate(m.depart));
      countdown = dd > 0 ? dd + " hari lagi berangkat" : (dd === 0 ? "Berangkat hari ini" : "Sudah berangkat");
    }
    var rows = m.checklist.map(function (it) {
      return '<div class="row-item"><input type="checkbox" data-change="mudik-check" data-id="' + esc(it.id) + '"' +
        (it.done ? " checked" : "") + ' aria-label="Tandai ' + esc(it.label) + ' selesai">' +
        '<span class="grow' + (it.done ? " strike" : "") + '">' + esc(it.label) + "</span>" +
        '<button type="button" class="del-btn" data-action="mudik-delete" data-id="' + esc(it.id) +
        '" aria-label="Hapus ' + esc(it.label) + '">' + icon("trash") + "</button></div>";
    }).join("");
    return pageHead("Mudik", "Tujuan, jadwal, biaya, dan checklist persiapan pulang kampung.") +
      '<section class="card">' + cardHead(m.tujuan ? "Tujuan: " + esc(m.tujuan) : "Rencanakan mudikmu",
        countdown ? '<span class="badge">' + icon("clock") + countdown + "</span>" : "", "pin") +
      (m.depart
        ? "<p>Berangkat <strong>" + fmtDate(parseDate(m.depart)) + "</strong> · " + esc(m.transport) +
          (m.kembali ? "<br>Kembali <strong>" + fmtDate(parseDate(m.kembali)) + "</strong>" : "") + "</p>"
        : '<p class="muted">Isi tujuan, tanggal berangkat &amp; kembali, dan moda transport supaya hitung mundurnya jalan.</p>') +
      '<div class="btn-row"><button type="button" class="btn small" data-action="mudik-setup">' + icon("pin") + "Atur mudik</button></div></section>" +
      '<div class="grid split-grid flip"><section class="card">' + cardHead("Biaya mudik", null, "wallet") +
      '<div class="stat-num">' + rupiah(t.mudik) + "</div>" +
      '<p class="muted small">Total pengeluaran kategori Mudik &amp; transport.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="mudik-cost">' + icon("plus") + "Catat biaya</button></div></section>" +
      '<section class="card">' + cardHead("Persiapan mudik", doneCount + " dari " + m.checklist.length + " selesai", "checklist") +
      '<div class="progress"><div style="width:' + (m.checklist.length ? Math.round((doneCount / m.checklist.length) * 100) : 0) + '%"></div></div>' +
      (rows || emptyState("checklist", "Checklist kosong. Tambahkan persiapan pertamamu di bawah ini.", "")) +
      '<form data-form="mudik-add"><label for="newMudik">Tambah persiapan</label>' +
      '<div class="inline-form"><input id="newMudik" name="label" maxlength="60" placeholder="cth. Titip kunci ke tetangga" required>' +
      '<button type="submit" class="btn small">' + icon("plus") + "Tambah</button></div></form></section></div>";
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
      return '<div class="bar-row"><div class="bar-head"><span>' + esc(it.label) +
        '</span><span class="bar-amt">' + count + ' <span class="muted">dari ' + dur + ' hari</span></span></div>' +
        '<div class="progress"><div style="width:' + Math.round((count / dur) * 100) + '%"></div></div></div>';
    }).join("");
    var rows = "";
    for (var day = 1; day <= dur; day++) {
      var dd2 = dayData(day);
      var isToday = toISO(dayDate(day)) === toISO(new Date());
      rows += '<tr' + (isToday ? ' class="today-row"' : "") + "><td><strong>" + day + " Ramadan</strong>" +
        (isToday ? ' <span class="badge quiet">hari ini</span>' : "") +
        '<br><span class="muted small">' + fmtDateShort(dayDate(day)) + "</span></td>" +
        "<td>" + ibadahDone(day) + "/" + ibadahItems().length + "</td>" +
        "<td>" + (dd2.tilawah || 0) + " hal.</td>" +
        "<td>" + (dd2.reflection && dd2.reflection.trim() ? icon("check") + ' <span class="small">Tercatat</span>' : '<span class="muted">—</span>') + "</td></tr>";
    }
    return pageHead("Rekap perjalanan Ramadan",
      (toFitri > 0 ? toFitri + " hari menuju Idulfitri" : "Idulfitri telah tiba") +
      " · perkiraan Idulfitri " + fmtDate(idulfitriDate()) + " (menunggu isbat).") +
      '<section class="card"><div class="summary-band cols-4">' +
      '<div class="summary-cell"><div class="stat-label">Puasa</div><div class="stat-num">' + puasa + ' <span class="stat-unit">dari ' + dur + ' hari</span></div></div>' +
      '<div class="summary-cell"><div class="stat-label">Tilawah</div><div class="stat-num">' + k.read + ' <span class="stat-unit">halaman · ' + k.percent + '%</span></div></div>' +
      '<div class="summary-cell"><div class="stat-label">Sedekah</div><div class="stat-num">' + rupiah(t.sedekah) + '</div><div class="caption">dari target ' + rupiah(state.finance.targetSedekah) + "</div></div>" +
      '<div class="summary-cell"><div class="stat-label">Pengeluaran</div><div class="stat-num">' + rupiah(t.spent) + '</div><div class="caption">sisa dana ' + rupiah(t.remaining) + "</div></div>" +
      "</div></section>" +
      '<div class="grid split-grid flip"><section class="card">' + cardHead("Catatan ibadah per amalan", null, "checklist") + itemBars + "</section>" +
      '<section class="card">' + cardHead("Rincian per hari", null, "calendar") +
      '<div class="table-wrap"><table class="rekap">' +
      "<thead><tr><th>Hari</th><th>Ibadah</th><th>Tilawah</th><th>Refleksi</th></tr></thead><tbody>" + rows + "</tbody></table></div></section></div>";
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
      '<button type="button" class="modal-close" data-action="modal-close" aria-label="Tutup">' + icon("x") + '</button></div>' +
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
    return opts + '<option value="__custom"' + (currentId === "__custom" ? " selected" : "") + ">Tulis menu sendiri…</option>";
  }
  function ingredientRows(bahan) {
    var rows = (bahan && bahan.length ? bahan : [["", 1, ""]]).map(function (b) {
      return '<div class="ing-row"><input name="ing-name" placeholder="Nama bahan" value="' + esc(b[0]) + '" aria-label="Nama bahan">' +
        '<input name="ing-qty" type="number" min="0" step="any" value="' + b[1] + '" aria-label="Jumlah per porsi">' +
        '<input name="ing-unit" placeholder="Satuan" value="' + esc(b[2]) + '" aria-label="Satuan">' +
        '<button type="button" class="del-btn" data-action="ing-remove" aria-label="Hapus baris bahan">' + icon("trash") + '</button></div>';
    }).join("");
    return rows;
  }
  function openMenuEdit(day) {
    state.selectedDay = day;
    var sections = SLOTS.map(function (s) {
      var menu = menuFor(day, s[0]);
      var isCustom = menu.kind === "custom";
      return '<fieldset class="slot-field">' +
        "<legend>" + s[1] + "</legend>" +
        '<label for="menu-' + s[0] + '">Pilih menu ' + s[1].toLowerCase() + "</label>" +
        '<select id="menu-' + s[0] + '" name="menu-' + s[0] + '" data-change="menu-select" data-slot="' + s[0] + '">' +
        menuOptions(s[0], isCustom ? "__custom" : menu.id) + "</select>" +
        '<div id="custom-' + s[0] + '"' + (isCustom ? "" : ' style="display:none"') + ">" +
        '<label for="custom-name-' + s[0] + '">Nama menu sendiri</label>' +
        '<input id="custom-name-' + s[0] + '" name="custom-name-' + s[0] + '" maxlength="80" value="' +
        (isCustom ? esc(menu.name) : "") + '" placeholder="cth. Nasi ayam kampung">' +
        '<label>Bahan per 1 porsi (untuk daftar belanja)</label>' +
        '<div id="ings-' + s[0] + '">' + ingredientRows(isCustom ? menu.bahan : []) + "</div>" +
        '<button type="button" class="btn secondary small" data-action="ing-add" data-slot="' + s[0] + '">' + icon("plus") + "Tambah bahan</button>" +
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
      '<hr class="sep">' +
      '<h3 style="font-size:1rem;font-weight:650;display:flex;align-items:center;gap:8px">' + icon("database") + "Cadangan data</h3>" +
      '<p class="muted small">Data hanya ada di browser ini. Ekspor JSON secara berkala, terutama sebelum ganti perangkat. File cadangan <strong>tidak terenkripsi</strong> — simpan di tempat aman.</p>' +
      '<div class="btn-row"><button type="button" class="btn secondary small" data-action="backup-export">' + icon("download") + 'Ekspor JSON</button>' +
      '<label class="btn secondary small" for="importFile" style="margin:0">' + icon("upload") + 'Pulihkan JSON</label>' +
      '<input id="importFile" type="file" accept="application/json,.json" hidden>' +
      '<button type="button" class="btn danger small" data-action="reset-confirm">' + icon("trash") + 'Hapus semua data</button></div>');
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
    toast("Cadangan JSON diunduh");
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
          toast("Cadangan dipulihkan");
        });
      } catch (e) {
        toast("File cadangan tidak valid");
      }
    };
    reader.readAsText(file);
  }
  function openGuide() {
    openModal("Panduan & privasi",
      '<div class="guide"><h3>Cara memakai</h3>' +
      "<p><strong>Beranda</strong> — ringkasan hari terpilih: jadwal salat, ibadah, tilawah, menu, dan Kampung 3D. Hari yang dipilih berlaku di semua tab; ganti lewat tombol ‹ › atau “Pilih hari”.</p>" +
      "<p><strong>Kampung 3D</strong> — tiap amalan yang dicentang menyalakan satu lentera di kampung. Geser untuk memutar 360°.</p>" +
      "<p><strong>Ibadah</strong> — centang 8 amalan dasar, tambah amalanmu sendiri, pakai penghitung zikir, catat halaman tilawah (saran halaman per hari dihitung otomatis), dan tulis refleksi.</p>" +
      "<p><strong>Menu</strong> — atur sahur, takjil, dan berbuka per hari dari menu preset atau menu sendiri. Daftar belanja sepekan terhitung otomatis dari bahan × porsi, dan bisa diubah/ditambah manual.</p>" +
      "<p><strong>Keuangan</strong> — isi dana + THR dan rencana per kategori, lalu catat pengeluaran. Sedekah punya target dan tombol catat sendiri.</p>" +
      "<p><strong>Mudik</strong> — tujuan, tanggal berangkat &amp; kembali, transport, biaya, dan checklist persiapan.</p>" +
      "<p><strong>Rekap</strong> — ringkasan puasa, tilawah, sedekah, pengeluaran, dan rincian 30 hari.</p>" +
      "<h3>Jadwal salat</h3><p>Jadwal di aplikasi ini <strong>perkiraan</strong> dari perhitungan posisi matahari untuk kota pilihanmu, bukan jadwal resmi. Ikuti jadwal masjid setempat; bila berbeda, atur jadwal manual per hari.</p>" +
      "<h3>Privasi &amp; data</h3><p>Tidak ada akun dan tidak ada server: semua catatan tersimpan di <strong>browser perangkat ini</strong> (localStorage) dan tidak dikirim ke mana pun. Konsekuensinya: ganti browser/perangkat berarti data tidak ikut — ekspor JSON di Pengaturan untuk cadangan, lalu pulihkan di perangkat baru. Hindari mode privat/incognito karena data bisa terhapus saat browser ditutup, dan jangan mengedit di dua tab sekaligus.</p>" +
      '<div class="btn-row"><button type="button" class="btn" data-action="modal-close">Mengerti</button></div></div>', true);
  }

  /* ---------- Kampung Ramadan (canvas isometrik prosedural) ---------- */
  var kampungAngle = 0.6;
  function openKampung() {
    var day = state.selectedDay;
    var total = ibadahItems().length;
    var done = ibadahDone(day);
    openModal("Kampung Ramadan",
      '<canvas id="kampungCanvas" width="760" height="460" aria-label="Desa Ramadan isometrik dengan ' +
      done + " dari " + total + ' lentera menyala"></canvas>' +
      '<p class="kampung-caption">' + icon("lantern") + "<span>" + done + " dari " + total +
      " lentera menyala di " + day + " Ramadan. Centang amalan hari ini untuk menyalakan lentera berikutnya.</span></p>" +
      '<div class="btn-row" style="justify-content:center">' +
      '<button type="button" class="btn secondary small" data-action="kampung-left">' + icon("rotate-left") + 'Putar kiri</button>' +
      '<button type="button" class="btn secondary small" data-action="kampung-right">Putar kanan' + icon("rotate-right") + '</button></div>' +
      '<p class="caption" style="text-align:center;margin-top:10px">Geser pada gambar untuk memutar 360°.</p>', true);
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
    sky.addColorStop(0, "#063F35"); sky.addColorStop(0.7, "#084C40"); sky.addColorStop(1, "#0E6B5C");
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
    ctx.fillStyle = "#084C40";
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
      ctx.fillStyle = "#084C40";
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
        toast(d.ibadah[id] ? "MasyaAllah, tercatat" : "Centang dilepas");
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
      closeModal(); render(); toast("Bacaan tercatat");
    } else if (kind === "reflection") {
      dayData(day).reflection = String(fd.get("text") || "").trim();
      closeModal(); render(); toast("Refleksi tersimpan");
    } else if (kind === "prayer-manual") {
      var times = {};
      PRAYER_KEYS.forEach(function (pk) { times[pk[0]] = String(fd.get(pk[0])); });
      state.manualPrayer[toISO(dayDate(day)) + "|" + state.settings.city] = times;
      closeModal(); render(); toast("Jadwal manual tersimpan");
    } else if (kind === "ibadah-add") {
      var label = String(fd.get("label") || "").trim();
      if (label) {
        state.customIbadah.push({ id: uid("ibadah"), label: label, icon: "sparkle" });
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
      closeModal(); render(); toast("Menu tersimpan");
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
      closeModal(); render(); toast("Daftar belanja diperbarui");
    } else if (kind === "finance-setup") {
      var f = state.finance;
      f.dana = Number(fd.get("dana")) || 0;
      f.thr = Number(fd.get("thr")) || 0;
      f.plans.belanja = Number(fd.get("plan-belanja")) || 0;
      f.plans.mudik = Number(fd.get("plan-mudik")) || 0;
      f.plans.hadiah = Number(fd.get("plan-hadiah")) || 0;
      f.plans.sedekah = Number(fd.get("plan-sedekah")) || 0;
      f.targetSedekah = Number(fd.get("targetSedekah")) || 0;
      closeModal(); render(); toast("Dana & rencana tersimpan");
    } else if (kind === "expense") {
      state.finance.expenses.push({
        id: uid("pengeluaran"),
        desc: String(fd.get("desc") || "").trim(),
        amount: Math.max(0, Number(fd.get("amount")) || 0),
        category: String(fd.get("category")),
        day: Number(fd.get("day")) || day
      });
      closeModal(); render(); toast("Pengeluaran tercatat");
    } else if (kind === "mudik-setup") {
      state.mudik.tujuan = String(fd.get("tujuan") || "").trim();
      state.mudik.depart = String(fd.get("depart") || "");
      state.mudik.kembali = String(fd.get("kembali") || "");
      state.mudik.transport = String(fd.get("transport"));
      closeModal(); render(); toast("Rencana mudik tersimpan");
    } else if (kind === "mudik-add") {
      var mLabel = String(fd.get("label") || "").trim();
      if (mLabel) {
        state.mudik.checklist.push({ id: uid("mudik"), label: mLabel, done: false });
        render(); toast("Persiapan ditambahkan");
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
      closeModal(); render(); toast("Pengaturan tersimpan");
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  /* ---------- Inisialisasi ---------- */
  document.querySelectorAll("[data-icon]").forEach(function (el) {
    el.innerHTML = icon(el.getAttribute("data-icon"));
  });
  document.getElementById("cityBtn").addEventListener("click", openSettings);
  document.getElementById("guideBtn").addEventListener("click", openGuide);
  document.getElementById("guideBtn2").addEventListener("click", openGuide);
  document.getElementById("settingsBtn").addEventListener("click", openSettings);
  document.getElementById("settingsBtn2").addEventListener("click", openSettings);
  render();
})();
