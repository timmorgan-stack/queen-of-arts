/* Queen of Arts - one artwork: the original, and the prints and gifts made from it.
   Reads window.QOA_CATALOG (js/catalogue.js now; the Shop feed once in the CMS) and
   each work's `options` list (QOA_PRINT_RANGE until the feed carries them). */
(function () {
  "use strict";
  var me = document.currentScript, base = "/";
  try { if (me && me.src) base = new URL("..", me.src).pathname; } catch (err) { base = "/"; }
  var root = document.querySelector("[data-artwork]"), cat = window.QOA_CATALOG;
  if (!root || !cat || !cat.artworks || !cat.artworks.length) return;

  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  var url = function (p) { return base + String(p).replace(/^\//, ""); };
  var money = function (n) { return cat.currency.symbol + Number(n).toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var nice = function (s) { return String(s).replace(/(\d)\s*x\s*(\d)/g, "$1 × $2"); };
  var isSize = function (s) { return /\d\s*x\s*\d/.test(s || ""); };

  var id = (/[?&]id=([a-z0-9-]+)/.exec(location.search) || [])[1];
  var work = cat.artworks.filter(function (a) { return a.id === id; })[0] || cat.artworks[0];
  var ratio = work.image.w / work.image.h;
  var options = work.options && work.options.length ? work.options : (window.QOA_PRINT_RANGE ? window.QOA_PRINT_RANGE(ratio) : []);
  var sold = work.status === "sold";
  var GROUPS = [["prints-and-posters/", "Prints"], ["wall-art/", "Wall art"], ["", "Gifts"]];
  var groupOf = function (o) { for (var i = 0; i < GROUPS.length; i++) { if (o.type.indexOf(GROUPS[i][0]) === 0) return GROUPS[i][1]; } return "Gifts"; };
  var parts = function (o) { return o.name.split(" · "); };
  var formats = {};                                 /* format name -> its options */
  options.forEach(function (o) { var f = parts(o)[0]; (formats[f] = formats[f] || []).push(o); });
  var from = function (list) { return Math.min.apply(null, list.map(function (o) { return o.price; })); };

  var state = { mode: sold || !work.price ? "print" : "original", group: "Prints", format: "", picks: [], view: "art" };
  if (!options.length) state.mode = "original";

  /* ---- the fixed parts ---- */
  var set = function (sel, text) { all(sel).forEach(function (n) { n.textContent = text; }); };
  document.title = work.title + " by " + work.artist + " | Queen of Arts";
  set("[data-title]", work.title); set("[data-crumb]", work.title); set("[data-story]", work.description);
  set("[data-meta]", [work.medium, nice(work.size), work.year].filter(Boolean).join("  ·  "));
  all("[data-artist]").forEach(function (a) { a.textContent = work.artist; a.href = url("artists/" + work.artistId + "/"); });
  all("[data-pic]").forEach(function (p) { p.src = url(work.image.large); p.alt = work.title + " by " + work.artist; p.width = work.image.w; p.height = work.image.h; });
  all("[data-zoom],[data-thumb-zoom]").forEach(function (z) { z.style.backgroundImage = 'url("' + url(work.image.large) + '")'; });
  var card = $("[data-artist-card]");
  if (card && work.artistBio) {
    set("[data-artist-name]", work.artist); set("[data-artist-line]", work.artistLine || ""); set("[data-artist-bio]", work.artistBio);
    $("[data-artist-link]").href = url("artists/" + work.artistId + "/");
    card.hidden = false;
  }
  var zoom = $("[data-zoom]");
  if (zoom) {
    zoom.addEventListener("pointermove", function (e) {
      var r = zoom.getBoundingClientRect();
      zoom.style.backgroundPosition = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%";
    });
  }

  /* ---- what is chosen ---- */
  var chosen = function () {
    if (state.mode !== "print") return null;
    return (formats[state.format] || []).filter(function (o) {
      var p = parts(o).slice(1);
      return p.length === state.picks.length && state.picks.every(function (v, i) { return p[i] === v; });
    })[0] || null;
  };
  var settle = function (fromStep) {                /* keep every later step on something that exists */
    var list = formats[state.format] || [], depth = Math.max.apply(null, list.map(function (o) { return parts(o).length - 1; }).concat([0]));
    state.picks.length = Math.min(state.picks.length, fromStep);
    for (var i = fromStep; i < depth; i++) {
      var open = list.filter(function (o) { var p = parts(o).slice(1); return state.picks.every(function (v, k) { return p[k] === v; }) && p[i] !== undefined; });
      if (!open.length) break;
      state.picks[i] = parts(open[0])[i + 1];
    }
  };
  var pickFormat = function (name) { state.format = name; state.group = groupOf(formats[name][0]); settle(0); };
  var firstIn = function (group) { for (var f in formats) { if (groupOf(formats[f][0]) === group) return f; } return ""; };
  if (options.length) pickFormat(firstIn("Prints") || Object.keys(formats)[0]);

  var stepLabel = function (values, i) {
    var m = /^([A-Za-z]+): /.exec(values[0] || "");
    if (m && values.every(function (v) { return v.indexOf(m[1] + ": ") === 0; })) return [m[1], m[1].length + 2];
    if (isSize(values[0])) return ["Size", 0];
    return [i ? "Finish" : "Option", 0];
  };
  var press = function (b, on) { b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false"); return b; };

  /* ---- drawing ---- */
  var buy = $("[data-buy]");
  var draw = function () {
    var opt = chosen(), print = state.mode === "print";
    buy.textContent = "";

    if (options.length) {                            /* original | prints */
      var seg = el("div", "aw-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "What to buy");
      [["original", "Original"], ["print", "Prints and gifts"]].forEach(function (m) {
        var b = press(el("button", "aw-seg-btn", m[1]), state.mode === m[0]);
        b.addEventListener("click", function () { state.mode = m[0]; draw(); });
        seg.appendChild(b);
      });
      buy.appendChild(seg);
    }

    var group = function (label, value) {
      var g = el("div", "aw-group"), h = el("div", "aw-group-head");
      h.appendChild(el("span", "aw-label", label)); if (value) h.appendChild(el("span", "aw-value", value));
      g.appendChild(h); buy.appendChild(g); return g;
    };

    if (print) {
      var g1 = group("Format", state.format), tabs = el("div", "aw-tabs");
      GROUPS.forEach(function (g) {
        if (!firstIn(g[1])) return;
        var t = press(el("button", "aw-tab", g[1]), state.group === g[1]);
        t.addEventListener("click", function () { pickFormat(firstIn(g[1])); draw(); });
        tabs.appendChild(t);
      });
      g1.appendChild(tabs);
      var rows = el("div", "aw-rows");
      Object.keys(formats).forEach(function (f) {
        if (groupOf(formats[f][0]) !== state.group) return;
        var r = press(el("button", "aw-row"), state.format === f);
        r.appendChild(el("span", "aw-row-mark")); r.appendChild(el("span", "aw-row-name", f));
        r.appendChild(el("span", "aw-row-from", "from " + money(from(formats[f]))));
        r.addEventListener("click", function () { pickFormat(f); draw(); });
        rows.appendChild(r);
      });
      g1.appendChild(rows);

      state.picks.forEach(function (picked, i) {
        var open = (formats[state.format] || []).filter(function (o) { var p = parts(o).slice(1); return state.picks.slice(0, i).every(function (v, k) { return p[k] === v; }); });
        var values = []; open.forEach(function (o) { var v = parts(o)[i + 1]; if (v !== undefined && values.indexOf(v) < 0) values.push(v); });
        if (values.length < 2) return;
        var lab = stepLabel(values, i), show = function (v) { return nice(v.slice(lab[1])); };
        var g = group(lab[0], show(picked));
        var choose = function (v) { state.picks[i] = v; settle(i + 1); draw(); };
        if (values.length > 8) {
          var sel = el("select", "aw-select"); sel.setAttribute("aria-label", lab[0]);
          values.forEach(function (v) { var o = el("option", "", show(v)); o.value = v; o.selected = v === picked; sel.appendChild(o); });
          sel.addEventListener("change", function () { choose(sel.value); });
          g.appendChild(sel);
        } else {
          var chips = el("div", "aw-chips");
          values.forEach(function (v) {
            var b = press(el("button", "aw-chip", show(v)), v === picked);
            b.addEventListener("click", function () { choose(v); });
            chips.appendChild(b);
          });
          g.appendChild(chips);
        }
      });
    }

    /* the price line */
    var total = el("div", "aw-total"), left = el("div", "aw-total-what"), can = print ? !!opt : !sold;
    if (print) {
      left.appendChild(el("span", "aw-label", "Your print"));
      left.appendChild(el("span", "aw-total-name", opt ? nice(parts(opt).map(function (p) { return p.replace(/^[A-Za-z]+: /, ""); }).join(", ")) : ""));
    } else {
      var st = el("span", "aw-status" + (sold ? " is-sold" : ""), sold ? "Sold" : "Available"); left.appendChild(st);
      left.appendChild(el("span", "aw-total-name", sold ? "The original has found a home" : "The original, one of a kind"));
    }
    total.appendChild(left);
    if (print ? opt : !sold) total.appendChild(el("span", "aw-price", money(print ? opt.price : work.price)));
    buy.appendChild(total);

    var done = el("p", "form-done", "Added to your basket. "); done.hidden = true; done.setAttribute("role", "status");
    var go = el("a", "", "View basket and check out"); go.href = url("basket/"); done.appendChild(go);
    if (can) {
      var add = el("button", "btn aw-add", "Add to basket"); add.type = "button";
      add.addEventListener("click", function () {
        var item = { id: work.id, title: work.title, artist: work.artist, image: work.image.large };
        if (print) { item.key = work.id + "|" + opt.name; item.kind = "print"; item.price = opt.price; item.detail = nice(parts(opt).map(function (p) { return p.replace(/^[A-Za-z]+: /, ""); }).join(", ")); }
        else { item.key = work.id + "|original"; item.kind = "original"; item.price = work.price; item.detail = "The original · " + work.medium + ", " + nice(work.size); }
        if (window.QOABasket) window.QOABasket.add(item);
        done.hidden = false; add.textContent = print ? "Add another" : "In your basket";
      });
      buy.appendChild(add);
    } else if (!print && options.length) {
      var see = el("button", "btn aw-add", "See prints of this work"); see.type = "button";
      see.addEventListener("click", function () { state.mode = "print"; draw(); });
      buy.appendChild(see);
    }
    var ask = el("a", "btn btn-line aw-ask", print ? "Ask about a print" : (sold ? "Ask about a commission" : "Enquire about this work")); ask.href = url("contact/?work=" + work.id);
    buy.appendChild(ask);
    buy.appendChild(done);

    var ticks = el("ul", "aw-ticks");
    (print ? ["Printed to order from the artist's own file", "Checked by hand before it leaves", "Tracked delivery; framed pieces arrive ready to hang"]
           : ["Signed by the artist", "Insured delivery, arranged by us", "Viewings by arrangement"]).forEach(function (t) { ticks.appendChild(el("li", "", t)); });
    buy.appendChild(ticks);

    /* details, below the fold */
    var facts = $("[data-facts]");
    if (facts) {
      facts.textContent = "";
      var fact = function (k, v) { if (!v) return; facts.appendChild(el("dt", "", k)); facts.appendChild(el("dd", "", v)); };
      fact("Artist", work.artist); fact("Medium", work.medium); fact("Size", nice(work.size)); fact("Year", String(work.year));
      fact("Original", sold ? "Sold" : "Available, one of a kind"); fact("Prints", options.length ? "Open edition, made to order" : "");
      fact("Reference", "QOA-" + work.id);
    }

    /* the stage */
    var isGift = print && state.group === "Gifts";
    var wallBtn = $("[data-view=wall]"); if (wallBtn) wallBtn.hidden = isGift;
    if (isGift && state.view === "wall") state.view = "art";
    all("[data-view]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === state.view ? "true" : "false"); });
    all("[data-stage]").forEach(function (s) { s.hidden = s.getAttribute("data-stage") !== state.view; });
    var inches = 0, m;
    if (print && (m = /([\d.]+)\s*x\s*([\d.]+)/.exec(state.picks[0] || ""))) inches = Number(m[1]);
    else if ((m = /([\d.]+)\s*x\s*([\d.]+)\s*cm/.exec(work.size))) inches = (ratio >= 1 ? Math.max(m[1], m[2]) : Math.min(m[1], m[2])) / 2.54;
    var hung = $("[data-hung]");
    if (hung) {
      hung.style.width = Math.max(5, Math.min(66, inches / 130 * 100)) + "%";      /* the wall drawn is about 3.3 m wide */
      hung.className = "aw-hung" + (print && formats[state.format] ? " is-" + (formats[state.format][0].type.split("/")[1] || "") + (/mount/.test(state.picks[1] || "") ? " has-mount" : "") : " is-original");
      set("[data-wall-size]", print ? (opt && isSize(state.picks[0]) ? nice(state.picks[0]) + " print" : "") : "The original, " + nice(work.size));
    }
  };

  all("[data-view]").forEach(function (b) { b.addEventListener("click", function () { state.view = b.getAttribute("data-view"); draw(); }); });
  draw();

  /* about the artist: read from the artist's own page, so there is one place to edit it */
  var modal = $("[data-artist-modal]");
  if (modal && modal.showModal) {
    var page = url("artists/" + work.artistId + "/"), loaded = false;
    var open = function (e) {
      e.preventDefault();
      set("[data-am-name]", work.artist); set("[data-am-line]", work.artistLine || "");
      $("[data-am-page]").href = page; $("[data-am-works]").href = url("artworks/#" + work.artistId);
      var pic = $("[data-am-pic]"); pic.src = url(work.image.large); pic.alt = "Work by " + work.artist;
      modal.showModal();
      if (loaded) return;
      fetch(page).then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html"), story = doc.querySelector(".artist-story"), body = $("[data-am-body]");
        var line = doc.querySelector("main .lede"); if (line) set("[data-am-line]", line.textContent.trim());
        if (!story) throw new Error("no story");
        body.textContent = "";
        Array.prototype.forEach.call(story.children, function (n) {
          if (n.tagName === "P") body.appendChild(el("p", "", n.textContent));
          if (n.tagName === "DL") { var dl = el("dl", "artist-facts"); Array.prototype.forEach.call(n.children, function (c) { dl.appendChild(el(c.tagName.toLowerCase(), "", c.textContent)); }); body.appendChild(dl); }
        });
        loaded = true;
      }).catch(function () { var body = $("[data-am-body]"); body.textContent = ""; body.appendChild(el("p", "", work.artistBio || "")); });
    };
    all("[data-artist-open]").forEach(function (b) { b.addEventListener("click", open); });
    $("[data-artist-close]").addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
  }

  /* more by the same artist */
  var more = $("[data-more]");
  if (more) {
    var others = cat.artworks.filter(function (a) { return a.artistId === work.artistId && a.id !== work.id; });
    if (!others.length) more.closest("section").hidden = true;
    set("[data-more-title]", "More by " + work.artist);
    others.forEach(function (a) {
      var li = el("li", "work-card"), fig = el("figure", "work-pic"), link = el("a"), img = el("img"), h = el("h3", "work-title"), t = el("a", "", a.title);
      link.href = t.href = url("artwork/?id=" + a.id); img.src = url(a.image.large); img.alt = a.title + " by " + a.artist; img.width = a.image.w; img.height = a.image.h; img.loading = "lazy";
      link.appendChild(img); fig.appendChild(link); li.appendChild(fig); h.appendChild(t); li.appendChild(h);
      li.appendChild(el("p", "work-meta", a.medium + ", " + nice(a.size)));
      li.appendChild(el("p", "work-price", a.status === "sold" ? "Sold · prints available" : money(a.price)));
      more.appendChild(li);
    });
  }
})();
