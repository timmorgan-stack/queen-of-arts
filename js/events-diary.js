/* codanomiq - the diary with a calendar (cdnmxUF_Events(mode=diary)).
 *
 * The page arrives whole: every month in order, one row per date
 * (Events\DiaryHtml). This turns it into a month at a time with a pager,
 * pills for the kinds of event, and a calendar beside the rows whose busy
 * days jump to their row. The months, the days and the kinds are all read
 * back off the rows (data-date, data-fam, data-fam-label) - nothing is
 * written into the page twice, so a new event in the admin changes the
 * list, the pager, the pills and the calendar together.
 *
 * Generalised from one site's diary: its layout and behaviour, none of its
 * look. Every control is a house primitive (.cnxw-pill, .cnxw-btn) and the
 * new shapes are widgets.events.css's .cnxw-diary-*, which read the site's
 * --cnx-* tokens. No inline style is ever written, so the site's style-src
 * needs no 'unsafe-inline' for this, and a row filtered away is [hidden].
 *
 * The words a placement chose (the Everything pill, Details, the calendar's
 * key line) ride on the fragment's [data-cnxw-diary-words] wrapper; without
 * them the house defaults stand.
 */
(function () {
  "use strict";
  /* cdnmxT() belongs to the admin - see the note in eventreg-embed.js */
  var cdnmxT = window.cdnmxT || function (k, d) { return d === undefined ? k : d; };
  if (window.cdnmxEventsDiary) { return; }
  window.cdnmxEventsDiary = true;

  var LANG = document.documentElement.lang || undefined;
  function monthName(y, m, form) {
    try { return new Date(y, m, 1).toLocaleString(LANG, { month: form }); }
    catch (e) { return new Date(y, m, 1).toLocaleString(undefined, { month: form }); }
  }
  /* Monday first, in the page's language */
  var DOW = [];
  for (var d0 = 0; d0 < 7; d0++) {
    DOW.push(new Date(2024, 0, 1 + d0).toLocaleString(LANG, { weekday: "short" }));   /* 1 Jan 2024 was a Monday */
  }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function word(box, key, dflt) {
    var w = box.closest("[data-cnxw-diary-words]");
    var v = w ? (w.getAttribute("data-" + key) || "").trim() : "";
    return v !== "" ? v : dflt;
  }

  function boot(box) {
    var main = box.querySelector(".cnxw-diary-main");
    var side = box.querySelector(".cnxw-diary-side");
    var months = $$(".cnxw-diary-month", box);
    if (!main || !months.length) { return; }

    var details = word(box, "details", "");
    if (details) { $$("[data-cnxw-word='details']", box).forEach(function (s) { s.textContent = details; }); }

    var at = 0, fam = "all", picked = "";
    var rowsOf = function (b) { return $$(".cnxw-diary-row", b); };
    var showing = function (r) { return fam === "all" || (r.getAttribute("data-fam") || "") === fam; };
    var countIn = function (b) { return rowsOf(b).filter(showing).length; };
    var ym = function (b) {
      var p = (b.getAttribute("data-month") || "").split("-");
      return { y: parseInt(p[0], 10), m: parseInt(p[1], 10) - 1 };
    };
    var label = function (b, form) {
      var k = ym(b);
      return isNaN(k.y) ? "" : (form === "long" ? monthName(k.y, k.m, "long") + " " + k.y : monthName(k.y, k.m, "short"));
    };

    /* the kinds present, in the order their names sort */
    var fams = [], famLabel = {};
    months.forEach(function (b) {
      rowsOf(b).forEach(function (r) {
        var f = r.getAttribute("data-fam") || "";
        if (f && !famLabel[f]) { famLabel[f] = r.getAttribute("data-fam-label") || f; fams.push(f); }
      });
    });
    fams.sort(function (a, b) { return famLabel[a].localeCompare(famLabel[b]); });

    /* --- the kind pills ---------------------------------------------- */
    if (box.getAttribute("data-pills") !== "0" && fams.length > 1) {
      var pills = document.createElement("div");
      pills.className = "cnxw-pills cnxw-diary-pills";
      pills.setAttribute("role", "group");
      pills.setAttribute("aria-label", cdnmxT("appevents.diary_kinds", "Kind of event"));
      [{ key: "all", label: word(box, "all", cdnmxT("appevents.diary_everything", "Everything")) }]
        .concat(fams.map(function (f) { return { key: f, label: famLabel[f] }; }))
        .forEach(function (k) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "cnxw-pill";
          b.setAttribute("aria-pressed", k.key === "all" ? "true" : "false");
          b.textContent = k.label;
          b.addEventListener("click", function () {
            $$(".cnxw-pill", pills).forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
            fam = k.key; picked = "";
            /* a kind can empty the month on show - move to the first that
               still has something rather than showing an empty month */
            if (!countIn(months[at])) {
              for (var i = 0; i < months.length; i++) { if (countIn(months[i])) { at = i; break; } }
            }
            paint();
          });
          pills.appendChild(b);
        });
      main.insertBefore(pills, main.firstChild);
    }

    /* --- the month pager, above the rows and again below them --------- */
    function pager(where) {
      var nav = document.createElement("nav");
      nav.className = "cnxw-diary-bar cnxw-diary-" + where;
      nav.setAttribute("aria-label", cdnmxT("appevents.diary_months", "Months"));
      return nav;
    }
    /* THE STRIP OF MONTHS CAN BE LEFT OFF (data-months="0", the widget's "Show the month strip"): a diary
       spanning years reads as the same months over and over, and the calendar's own arrows turn the month.
       Only where there IS a calendar - with neither, the strip is the one way to another month, so it stays.
       The count line above the dates stays either way. */
    var strip = box.getAttribute("data-months") !== "0" || !side || box.getAttribute("data-calendar") === "0";
    var top = pager("top"), foot = pager("foot");
    if (!strip) { foot.hidden = true; }
    main.insertBefore(top, months[0]);
    main.appendChild(foot);
    var none = document.createElement("div");
    none.className = "cnxw-empty cnxw-diary-none";
    none.hidden = true;
    none.textContent = cdnmxT("appevents.diary_none", "Nothing on in this month. Try another, or show everything.");
    main.insertBefore(none, foot);

    function paintPager(nav, count) {
      var h = "";
      if (strip) {
        h += '<div class="cnxw-diary-pages">'
          + '<button type="button" class="cnxw-pill" data-go="prev"' + (at === 0 ? " disabled" : "") + ">&larr; "
          + esc(cdnmxT("appevents.diary_prev", "Previous")) + "</button>";
        months.forEach(function (b, i) {
          h += '<button type="button" class="cnxw-pill" data-go="' + i + '"' + (i === at ? ' aria-current="true"' : "")
            + (countIn(b) ? "" : " disabled") + ' aria-label="' + esc(label(b, "long")) + '">' + esc(label(b, "short")) + "</button>";
        });
        h += '<button type="button" class="cnxw-pill" data-go="next"' + (at === months.length - 1 ? " disabled" : "") + ">"
          + esc(cdnmxT("appevents.diary_next", "Next")) + " &rarr;</button></div>";
      }
      if (count !== null) { h += '<p class="cnxw-mut cnxw-diary-count" aria-live="polite">' + esc(count) + "</p>"; }
      nav.innerHTML = h;
    }
    function go(to, fromFoot) {
      if (to < 0 || to >= months.length) { return; }
      at = to; picked = ""; paint();
      /* turning the month from the foot should not leave you at the foot of another */
      if (fromFoot) { top.scrollIntoView({ block: "start" }); }
    }
    [top, foot].forEach(function (nav) {
      nav.addEventListener("click", function (e) {
        var b = e.target.closest ? e.target.closest("button[data-go]") : null;
        if (!b || b.disabled) { return; }
        var g = b.getAttribute("data-go");
        go(g === "prev" ? at - 1 : g === "next" ? at + 1 : parseInt(g, 10), nav === foot);
      });
    });

    /* --- the calendar -------------------------------------------------- */
    var cal = null;
    if (side && box.getAttribute("data-calendar") !== "0") {
      side.innerHTML = '<div class="cnxw-diary-calhd"><span class="cnxw-diary-calm" aria-live="polite"></span>'
        + '<span class="cnxw-diary-calnav">'
        + '<button type="button" class="cnxw-btn cnxw-btn-quiet cnxw-btn-sm" data-cal="-1" aria-label="' + esc(cdnmxT("appevents.diary_prev_month", "Previous month")) + '">&larr;</button>'
        + '<button type="button" class="cnxw-btn cnxw-btn-quiet cnxw-btn-sm" data-cal="1" aria-label="' + esc(cdnmxT("appevents.diary_next_month", "Next month")) + '">&rarr;</button>'
        + "</span></div>"
        + '<div class="cnxw-diary-cal" role="group" aria-label="' + esc(cdnmxT("appevents.diary_days", "Days with something on")) + '"></div>'
        + '<p class="cnxw-mut cnxw-diary-key"><span class="cnxw-diary-dot" aria-hidden="true"></span><span></span></p>';
      cal = { month: side.querySelector(".cnxw-diary-calm"), grid: side.querySelector(".cnxw-diary-cal"),
              key: side.querySelector(".cnxw-diary-key span:last-child") };
      $$("[data-cal]", side).forEach(function (b) {
        b.addEventListener("click", function () { go(at + parseInt(b.getAttribute("data-cal"), 10), false); });
      });
      cal.grid.addEventListener("click", function (e) {
        var c = e.target.closest ? e.target.closest(".cnxw-diary-d.is-on") : null;
        if (c) { jump(c.getAttribute("data-d")); }
      });
      /* the arrow keys walk the days, as a calendar's do; Tab leaves it */
      cal.grid.addEventListener("keydown", function (e) {
        var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
        var days = $$(".cnxw-diary-d", cal.grid);
        var i = days.indexOf(document.activeElement);
        if (step === undefined || i < 0) { return; }
        var to = days[Math.max(0, Math.min(days.length - 1, i + step))];
        days.forEach(function (x) { x.tabIndex = -1; });
        to.tabIndex = 0; to.focus();
        e.preventDefault();
      });
      side.hidden = false;
    } else if (side) {
      side.parentNode.removeChild(side);
      side = null;
    }

    function paint() {
      months.forEach(function (b, i) { b.hidden = i !== at; });
      months.forEach(function (b) { rowsOf(b).forEach(function (r) { r.hidden = !showing(r); }); });
      var block = months[at], shown = countIn(block), name = label(block, "long");
      var count = (shown === 1 ? cdnmxT("appevents.diary_one_in", "1 event in {month}")
        : cdnmxT("appevents.diary_n_in", "{n} events in {month}")).replace("{n}", shown).replace("{month}", name)
        + (fam === "all" ? "" : " · " + famLabel[fam]);
      paintPager(top, count);
      paintPager(foot, null);
      none.hidden = shown !== 0;
      if (!cal) { return; }

      var k = ym(block);
      cal.month.textContent = name;
      side.querySelector('[data-cal="-1"]').disabled = at === 0;
      side.querySelector('[data-cal="1"]').disabled = at === months.length - 1;
      var days = {};
      rowsOf(block).forEach(function (r) {
        if (!showing(r)) { return; }
        var dd = r.getAttribute("data-date") || "";
        if (dd) { days[dd] = (days[dd] || 0) + 1; }
      });
      var h = DOW.map(function (x) { return '<span class="cnxw-diary-dow" aria-hidden="true">' + esc(x) + "</span>"; }).join("");
      var first = "";
      if (!isNaN(k.y)) {
        var lead = (new Date(k.y, k.m, 1).getDay() + 6) % 7;      /* weeks start on Monday */
        var last = new Date(k.y, k.m + 1, 0).getDate();
        for (var i = 0; i < lead; i++) { h += "<span></span>"; }
        for (i = 1; i <= last; i++) {
          var iso = k.y + "-" + ("0" + (k.m + 1)).slice(-2) + "-" + ("0" + i).slice(-2);
          var n = days[iso] || 0;
          if (n && !first) { first = iso; }
          var said = n === 0 ? cdnmxT("appevents.diary_day_none", "Nothing on {day}")
            : n === 1 ? cdnmxT("appevents.diary_day_one", "1 event on {day}") : cdnmxT("appevents.diary_day_n", "{n} events on {day}");
          h += '<button type="button" class="cnxw-diary-d' + (n ? " is-on" : "") + '" data-d="' + iso + '" tabindex="-1"'
            + (n ? ' aria-pressed="' + (picked === iso ? "true" : "false") + '"' : ' aria-disabled="true"')
            + ' aria-label="' + esc(said.replace("{n}", n).replace("{day}", i + " " + monthName(k.y, k.m, "long"))) + '">' + i + "</button>";
        }
      }
      cal.grid.innerHTML = h;
      /* one day takes the Tab stop: the one picked, or the first with something on */
      var stop = cal.grid.querySelector('[data-d="' + (picked || first) + '"]') || cal.grid.querySelector(".cnxw-diary-d");
      if (stop) { stop.tabIndex = 0; }
      cal.key.textContent = shown === 0
        ? cdnmxT("appevents.diary_nothing_in", "Nothing in {month}").replace("{month}", name)
        : word(box, "key", cdnmxT("appevents.diary_key", "has something on - pick a day to jump to it"));
    }

    function jump(iso) {
      picked = iso;
      $$(".cnxw-diary-d.is-on", cal.grid).forEach(function (c) {
        c.setAttribute("aria-pressed", String(c.getAttribute("data-d") === iso));
      });
      var r = rowsOf(months[at]).filter(function (x) { return !x.hidden && x.getAttribute("data-date") === iso; })[0];
      if (!r) { return; }
      $$(".cnxw-diary-row.is-lit", box).forEach(function (x) { x.classList.remove("is-lit"); });
      r.classList.add("is-lit");
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      r.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      /* the row takes the focus too, so a keyboard reader lands where the eye does */
      r.tabIndex = -1;
      r.focus({ preventScroll: true });
      window.setTimeout(function () { r.classList.remove("is-lit"); }, 1800);
    }

    /* open on this month - or the next with something on - unless the
       placement asked for the first month */
    if (box.getAttribute("data-start") !== "first") {
      var now = new Date(), here = now.getFullYear() * 12 + now.getMonth();
      at = months.length - 1;
      for (var j = 0; j < months.length; j++) {
        var mk = ym(months[j]);
        if (mk.y * 12 + mk.m >= here) { at = j; break; }
      }
    }
    box.classList.add("is-live");
    paint();
  }

  function start() { $$("[data-cnxw-diary]:not(.is-live)").forEach(boot); }
  /* a diary redrawn by events-live.js is new markup: set it up like the first */
  document.addEventListener("cdnmx:events-live", start);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else { start(); }
})();
