/* Queen of Arts - one artwork: the original, and the prints and gifts made from it.
   Reads window.QOA_CATALOG (js/catalogue.js now; the Shop feed once in the CMS) and
   each work's `options` list (QOA_PRINT_RANGE until the feed carries them). */
(function () {
  "use strict";
  var me = document.currentScript, base = "/";
  try { if (me && me.src) base = new URL("..", me.src).pathname; } catch (err) { base = "/"; }
  var root = document.querySelector("[data-artwork]"), cat = window.QOA_CATALOG;
  if (!root || !cat || !cat.artworks || !cat.artworks.length) return;

  var $ = function (s) { return root.querySelector(s); };
  var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  var url = function (p) { return base + String(p).replace(/^\//, ""); };
  var money = function (n) { return cat.currency.symbol + Number(n).toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var nice = function (s) { return String(s).replace(/(\d)\s*x\s*(\d)/g, "$1 × $2"); };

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
  document.title = work.title + " by " + work.artist + " | Queen of Arts";
  $("[data-title]").textContent = work.title;
  var who = $("[data-artist]"); who.textContent = work.artist; who.href = url("artists/" + work.artistId + "/");
  $("[data-crumb]").textContent = work.title;
  $("[data-story]").textContent = work.description;
  var pics = root.querySelectorAll("[data-pic]");
  Array.prototype.forEach.call(pics, function (p) { p.src = url(work.image.large); p.alt = work.title + " by " + work.artist; p.width = work.image.w; p.height = work.image.h; });

  /* ---- what is chosen ---- */
  var chosen = function () {
    if (state.mode !== "print") return null;
    return (formats[state.format] || []).filter(function (o) {
      var p = parts(o).slice(1);
      return state.picks.every(function (v, i) { return p[i] === v; }) && p.length === state.picks.length;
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
    if (/\d\s*x\s*\d/.test(values[0] || "")) return ["Size", 0];
    return [i ? "Finish" : "Option", 0];
  };

  /* ---- drawing ---- */
  var buy = $("[data-buy]");
  var draw = function () {
    var opt = chosen(), n = 1;
    buy.textContent = "";

    var modes = el("div", "aw-modes");
    [["original", "The original", sold ? "Sold" : money(work.price)], ["print", "Prints and gifts", options.length ? "from " + money(from(options)) : ""]].forEach(function (m) {
      if (m[0] === "print" && !options.length) return;
      var b = el("button", "aw-mode"); b.type = "button"; b.setAttribute("aria-pressed", state.mode === m[0] ? "true" : "false");
      b.appendChild(el("span", "aw-mode-name", m[1])); b.appendChild(el("span", "aw-mode-price", m[2]));
      b.addEventListener("click", function () { state.mode = m[0]; if (m[0] === "original") state.view = "art"; draw(); });
      modes.appendChild(b);
    });
    buy.appendChild(modes);

    if (state.mode === "original") {
      buy.appendChild(el("p", "aw-price", sold ? "Sold" : money(work.price)));
      buy.appendChild(el("p", "aw-note", sold
        ? "The original has found a home. Prints and gifts made from it are still available, and the artist may take a commission."
        : "One of a kind, signed by the artist. Delivered insured; ask us about framing and viewings."));
    } else {
      var step = function (label, value) {
        var h = el("div", "aw-step");
        h.appendChild(el("span", "aw-step-n", "0" + (n++))); h.appendChild(el("span", "aw-step-label", label)); h.appendChild(el("span", "aw-step-value", value || ""));
        buy.appendChild(h);
      };
      step("Format", state.format);
      var tabs = el("div", "aw-tabs");
      GROUPS.forEach(function (g) {
        var count = Object.keys(formats).filter(function (f) { return groupOf(formats[f][0]) === g[1]; }).length;
        if (!count) return;
        var t = el("button", "aw-tab", g[1]); t.type = "button"; t.setAttribute("aria-pressed", state.group === g[1] ? "true" : "false");
        t.appendChild(el("sup", "", String(count)));
        t.addEventListener("click", function () { pickFormat(firstIn(g[1])); if (g[1] === "Gifts") state.view = "art"; draw(); });
        tabs.appendChild(t);
      });
      buy.appendChild(tabs);
      var cards = el("div", "aw-formats");
      Object.keys(formats).forEach(function (f) {
        if (groupOf(formats[f][0]) !== state.group) return;
        var list = formats[f], sizes = {};
        list.forEach(function (o) { sizes[parts(o)[1] || ""] = 1; });
        var c = el("button", "aw-format"); c.type = "button"; c.setAttribute("aria-pressed", state.format === f ? "true" : "false");
        c.appendChild(el("span", "aw-format-name", f));
        var k = Object.keys(sizes).length;
        c.appendChild(el("span", "aw-format-from", (k > 1 ? k + " options · " : "") + "from " + money(from(list))));
        c.addEventListener("click", function () { pickFormat(f); draw(); });
        cards.appendChild(c);
      });
      buy.appendChild(cards);

      state.picks.forEach(function (picked, i) {
        var open = (formats[state.format] || []).filter(function (o) { var p = parts(o).slice(1); return state.picks.slice(0, i).every(function (v, k) { return p[k] === v; }); });
        var values = []; open.forEach(function (o) { var v = parts(o)[i + 1]; if (v !== undefined && values.indexOf(v) < 0) values.push(v); });
        if (values.length < 2) return;
        var lab = stepLabel(values, i), show = function (v) { return nice(v.slice(lab[1])); };
        step(lab[0], show(picked));
        var choose = function (v) { state.picks[i] = v; settle(i + 1); draw(); };
        if (values.length > 8) {
          var sel = el("select", "aw-select"); sel.setAttribute("aria-label", lab[0]);
          values.forEach(function (v) { var o = el("option", "", show(v)); o.value = v; o.selected = v === picked; sel.appendChild(o); });
          sel.addEventListener("change", function () { choose(sel.value); });
          buy.appendChild(sel);
        } else {
          var row = el("div", "aw-pills");
          values.forEach(function (v) {
            var b = el("button", "pill", show(v)); b.type = "button"; b.setAttribute("aria-pressed", v === picked ? "true" : "false");
            b.addEventListener("click", function () { choose(v); });
            row.appendChild(b);
          });
          buy.appendChild(row);
        }
      });
      buy.appendChild(el("p", "aw-price", opt ? money(opt.price) : ""));
    }

    var can = state.mode === "print" ? !!opt : !sold;
    var acts = el("div", "actions aw-actions");
    if (can) {
      var add = el("button", "btn aw-add", "Add to basket · " + money(state.mode === "print" ? opt.price : work.price)); add.type = "button";
      add.addEventListener("click", function () { done.hidden = false; });
      acts.appendChild(add);
    }
    var ask = el("a", "btn btn-line", state.mode === "print" ? "Ask about a print" : "Enquire about this work"); ask.href = url("contact/?work=" + work.id);
    acts.appendChild(ask);
    buy.appendChild(acts);
    var done = el("p", "form-done", "Added to your basket (preview only: the basket and checkout go live at launch)."); done.hidden = true; done.setAttribute("role", "status");
    buy.appendChild(done);

    /* facts */
    var facts = $("[data-facts]"); facts.textContent = "";
    var fact = function (k, v) { if (!v) return; facts.appendChild(el("dt", "", k)); facts.appendChild(el("dd", "", v)); };
    if (state.mode === "print" && opt) {
      fact("Format", nice(parts(opt).filter(function (p, i) { return i !== 1 || !/\d\s*x\s*\d/.test(p); }).join(", ")));
      fact("Print size", /\d\s*x\s*\d/.test(state.picks[0] || "") ? nice(state.picks[0]) : "");
      fact("Edition", "Open edition, printed to order");
    } else {
      fact("Medium", work.medium); fact("Size", nice(work.size)); fact("Year", String(work.year)); fact("Edition", "Original, one of a kind");
    }
    fact("Artist", work.artist);
    fact("Reference", "QOA-" + work.id);
    $("[data-small]").textContent = state.mode === "print"
      ? "Printed to order from the artist's own file and checked before it leaves. Prints are sent rolled or flat, tracked; framed pieces arrive ready to hang."
      : "Every original is sold with the artist's agreement and delivered insured. Prefer to see it first? We can arrange a viewing.";

    /* the picture: on its own, or on a wall at the chosen size */
    var isGift = state.mode === "print" && state.group === "Gifts";
    var wallBtn = $("[data-view=wall]"); wallBtn.hidden = isGift;
    if (isGift) state.view = "art";
    Array.prototype.forEach.call(root.querySelectorAll("[data-view]"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === state.view ? "true" : "false"); });
    $("[data-stage=art]").hidden = state.view !== "art";
    var room = $("[data-stage=wall]"); room.hidden = state.view !== "wall";
    var inches = 0, m;
    if (state.mode === "print" && (m = /([\d.]+)\s*x\s*([\d.]+)/.exec(state.picks[0] || ""))) inches = Number(m[1]);
    else if ((m = /([\d.]+)\s*x\s*([\d.]+)\s*cm/.exec(work.size))) inches = (ratio >= 1 ? Math.max(m[1], m[2]) : Math.min(m[1], m[2])) / 2.54;
    var hung = $("[data-hung]");
    hung.style.width = Math.max(6, Math.min(70, inches / 120 * 100)) + "%";   /* the wall shown is about 3 m wide */
    hung.className = "aw-hung" + (state.mode === "print" ? " is-" + (formats[state.format][0].type.split("/")[1] || "") + (/mount/.test(state.picks[1] || "") ? " has-mount" : "") : " is-original");
    $("[data-wall-size]").textContent = state.mode === "print" ? (opt ? nice(parts(opt).slice(0, 2).join(", ")) : "") : "The original, " + nice(work.size);
  };

  Array.prototype.forEach.call(root.querySelectorAll("[data-view]"), function (b) {
    b.addEventListener("click", function () { state.view = b.getAttribute("data-view"); draw(); });
  });
  draw();

  /* more by the same artist */
  var more = document.querySelector("[data-more]");
  if (more) {
    var others = cat.artworks.filter(function (a) { return a.artistId === work.artistId && a.id !== work.id; });
    if (!others.length) more.closest("section").hidden = true;
    var heading = document.querySelector("[data-more-title]"); if (heading) heading.textContent = "More by " + work.artist;
    others.forEach(function (a) {
      var li = el("li", "work-card"), fig = el("figure", "work-pic"), link = el("a"), img = el("img");
      link.href = url("artwork/?id=" + a.id); img.src = url(a.image.large); img.alt = a.title + " by " + a.artist; img.width = a.image.w; img.height = a.image.h; img.loading = "lazy";
      link.appendChild(img); fig.appendChild(link); li.appendChild(fig);
      li.appendChild(el("h3", "work-title", a.title));
      li.appendChild(el("p", "work-meta", a.medium + ", " + nice(a.size)));
      li.appendChild(el("p", "work-price", a.status === "sold" ? "Sold · prints available" : money(a.price)));
      more.appendChild(li);
    });
  }
})();
