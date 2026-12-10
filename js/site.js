/* Queen of Arts - small behaviours. Every block checks for its own markup first,
   so the script is harmless on a page (or after an import) that lacks it. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* phone menu */
  var btn = $("[data-menu]"), nav = $("#main-nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* where the site's root is: "/" on its own domain, "/<folder>/" on a preview host.
     This file is always <root>js/site.js, so the root is one step up from it. */
  var me = document.currentScript, base = "/";
  try { if (me && me.src) base = new URL("..", me.src).pathname; } catch (err) { base = "/"; }
  var section = function (path) { return path.indexOf(base) === 0 ? path.slice(base.length).split("/")[0] : ""; };

  /* which section of the site we are in */
  var here = section(location.pathname);
  $$(".nav a").forEach(function (a) {
    var seg = section(a.pathname || "");
    if (seg && seg === here) a.setAttribute("aria-current", "page");
  });

  /* artworks: filter pills built from the cards themselves */
  var grid = $("[data-works]"), pills = $("[data-pills]");
  var cards = grid ? $$(".work-card", grid) : [];
  if (pills && cards.length) {
    var seen = {}, names = [];
    cards.forEach(function (c) {
      var k = c.getAttribute("data-artist");
      if (k && !seen[k]) { seen[k] = 1; names.push([k, ($(".work-artist", c) || c).textContent.trim()]); }
    });
    var show = function (key) {
      cards.forEach(function (c) {
        var on = key === "all" || (key === "available" ? !c.hasAttribute("data-sold") : c.getAttribute("data-artist") === key);
        c.hidden = !on;
      });
      $$(".pill", pills).forEach(function (p) { p.setAttribute("aria-pressed", p.getAttribute("data-key") === key ? "true" : "false"); });
    };
    [["all", "All works"], ["available", "Available now"]].concat(names).forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pill"; b.textContent = n[1]; b.setAttribute("data-key", n[0]);
      b.addEventListener("click", function () { show(n[0]); history.replaceState(null, "", n[0] === "all" ? location.pathname : "#" + n[0]); });
      pills.appendChild(b);
    });
    var first = location.hash.slice(1);
    show(first && (seen[first] || first === "available") ? first : "all");
  }

  /* artworks: a larger look, with the details beside it */
  var viewer = $("[data-viewer]");
  if (viewer && viewer.showModal) {
    $$(".work-open").forEach(function (b) {
      b.addEventListener("click", function () {
        var c = b.closest(".work-card"), img = $("img", b), text = function (s) { var e = $(s, c); return e ? e.textContent.trim() : ""; };
        var pic = $("img", viewer);
        pic.src = img.currentSrc || img.src; pic.alt = img.alt;
        $("[data-v-title]", viewer).textContent = text(".work-title");
        $("[data-v-artist]", viewer).textContent = text(".work-artist");
        $("[data-v-meta]", viewer).textContent = text(".work-meta");
        $("[data-v-price]", viewer).textContent = c.hasAttribute("data-sold") ? "Sold" : text(".work-price");
        $("[data-v-enquire]", viewer).href = base + "contact/?work=" + encodeURIComponent(c.id || "");
        viewer.showModal();
      });
    });
    $("[data-v-close]", viewer).addEventListener("click", function () { viewer.close(); });
    viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });
  }

  /* contact: arriving from a work, say which one */
  var workField = $("[data-work-field]");
  if (workField) {
    var m = /[?&]work=([a-z0-9-]+)/.exec(location.search);
    if (m) {
      workField.value = "I would like to know more about: " + m[1].replace(/-/g, " ") + "\n\n";
      var subj = $("#contact-subject"); if (subj) subj.value = "Buying a work";
    }
  }

  /* exhibitions: a card's button picks that exhibition in the form */
  $$("[data-register]").forEach(function (b) {
    b.addEventListener("click", function () {
      var sel = $("#reg-exhibition"), form = $("#register");
      if (sel) sel.value = b.getAttribute("data-register");
      if (form) { form.scrollIntoView({ behavior: "smooth" }); var f = $("input", form); if (f) f.focus({ preventScroll: true }); }
    });
  });

  /* a row of pictures shown one at a time: arrows, dots and a count */
  $$("[data-gallery-row]").forEach(function (row) {
    var slides = $$("figure", row); if (slides.length < 2) return;
    var nav = document.createElement("div"), dots = document.createElement("div"), count = document.createElement("span"), btns = document.createElement("div");
    nav.className = "ag-nav"; dots.className = "ag-dots"; count.className = "ag-count"; btns.className = "ag-btns";
    var at = 0, go = function (i) { row.scrollTo({ left: slides[Math.max(0, Math.min(slides.length - 1, i))].offsetLeft - row.offsetLeft, behavior: "smooth" }); };
    var mk = function (label, text, by) { var b = document.createElement("button"); b.type = "button"; b.className = "ag-btn"; b.setAttribute("aria-label", label); b.textContent = text; b.addEventListener("click", function () { go(at + by); }); btns.appendChild(b); return b; };
    var prev = mk("Previous work", "\u2190", -1), next = mk("Next work", "\u2192", 1);
    slides.forEach(function (s, i) { var d = document.createElement("button"); d.type = "button"; d.className = "ag-dot"; d.setAttribute("aria-label", "Work " + (i + 1)); d.addEventListener("click", function () { go(i); }); dots.appendChild(d); });
    var paint = function () {
      at = Math.round(row.scrollLeft / row.clientWidth);
      count.textContent = (at + 1) + " / " + slides.length; prev.disabled = at === 0; next.disabled = at === slides.length - 1;
      $$(".ag-dot", dots).forEach(function (d, i) { d.setAttribute("aria-current", i === at ? "true" : "false"); });
    };
    row.addEventListener("scroll", paint);
    row.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); });
    nav.appendChild(count); nav.appendChild(dots); nav.appendChild(btns); row.parentNode.appendChild(nav); paint();
  });

  /* preview only: the forms are wired up when the site goes into the CMS */
  $$("form[data-preview]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = $(".form-done", f) || f.appendChild(document.createElement("p"));
      p.className = "form-done"; p.setAttribute("role", "status");
      p.textContent = f.getAttribute("data-preview");
    });
  });

  var y = $("[data-year]"); if (y) y.textContent = new Date().getFullYear();
})();
