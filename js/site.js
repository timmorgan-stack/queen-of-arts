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
