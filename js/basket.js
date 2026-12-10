/* Queen of Arts - the basket, checkout and order pages of the PREVIEW.
   The basket lives in this browser only (localStorage); nothing is sent anywhere
   and no payment is taken. In the CMS the Shop's own basket and checkout replace
   all of this, wearing the same page design. DELIVERY PRICES ARE EXAMPLES. */
(function () {
  "use strict";
  var me = document.currentScript, base = "/";
  try { if (me && me.src) base = new URL("..", me.src).pathname; } catch (err) { base = "/"; }
  var KEY = "qoa-basket", ORDER = "qoa-order", SYMBOL = "£";
  var DELIVERY = { original: 35, print: 4.95 };

  var $ = function (s) { return document.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var el = function (tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  var url = function (p) { return base + String(p).replace(/^\//, ""); };
  var money = function (n) { return SYMBOL + Number(n).toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
  var read = function () { try { var l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (err) { return []; } };
  var write = function (l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (err) { /* private mode: the page still works */ } paint(); };
  var count = function (l) { return l.reduce(function (n, i) { return n + i.qty; }, 0); };
  var subtotal = function (l) { return l.reduce(function (n, i) { return n + i.price * i.qty; }, 0); };
  var delivery = function (l) {
    var lines = [];
    if (l.some(function (i) { return i.kind === "original"; })) lines.push(["Insured art delivery (originals)", DELIVERY.original]);
    if (l.some(function (i) { return i.kind === "print"; })) lines.push(["Tracked delivery (prints and gifts)", DELIVERY.print]);
    if (!lines.length && l.length) lines.push(["Tickets, sent by email", 0]);
    return lines;
  };
  var total = function (l) { return subtotal(l) + delivery(l).reduce(function (n, d) { return n + d[1]; }, 0); };

  window.QOABasket = {
    items: read,
    add: function (item) {
      var l = read(), had = l.filter(function (i) { return i.key === item.key; })[0];
      var q = item.qty || 1;
      if (had) { if (had.kind !== "original") had.qty += q; } else { item.qty = q; l.push(item); }
      write(l);
    }
  };

  /* one line of the basket, as a row */
  var line = function (i, edit) {
    var li = el("li", "bk-line"), pic = el("a", "bk-pic"), img = el("img"), body = el("div", "bk-body"), t = el("a", "bk-title", i.title);
    pic.href = t.href = url(i.href || "artwork/?id=" + i.id); img.src = url(i.image); img.alt = ""; img.loading = "lazy"; pic.appendChild(img);
    body.appendChild(t); body.appendChild(el("p", "bk-artist", i.artist)); body.appendChild(el("p", "bk-detail", i.detail));
    li.appendChild(pic); li.appendChild(body);
    if (edit) {
      var tools = el("div", "bk-tools");
      if (i.kind !== "original") {
        var q = el("div", "bk-qty"), less = el("button", "", "−"), more = el("button", "", "+");
        less.type = more.type = "button"; less.setAttribute("aria-label", "One fewer"); more.setAttribute("aria-label", "One more");
        less.addEventListener("click", function () { change(i.key, -1); }); more.addEventListener("click", function () { change(i.key, 1); });
        q.appendChild(less); q.appendChild(el("span", "", String(i.qty))); q.appendChild(more); tools.appendChild(q);
      } else { tools.appendChild(el("span", "bk-one", "One of a kind")); }
      var rm = el("button", "bk-remove", "Remove"); rm.type = "button"; rm.addEventListener("click", function () { change(i.key, -i.qty); });
      tools.appendChild(rm); body.appendChild(tools);
    } else if (i.qty > 1) { body.appendChild(el("p", "bk-detail", "Quantity " + i.qty)); }
    li.appendChild(el("p", "bk-price", money(i.price * i.qty)));
    return li;
  };
  var change = function (key, by) {
    var l = read();
    l.forEach(function (i) { if (i.key === key) i.qty += by; });
    write(l.filter(function (i) { return i.qty > 0; }));
  };
  var sums = function (box, l, withDelivery) {
    box.textContent = "";
    var row = function (k, v, cls) { var r = el("div", "bk-sum" + (cls ? " " + cls : "")); r.appendChild(el("span", "", k)); r.appendChild(el("span", "", v)); box.appendChild(r); };
    row("Subtotal", money(subtotal(l)));
    if (withDelivery) { delivery(l).forEach(function (d) { row(d[0], d[1] ? money(d[1]) : "Free"); }); row("Total", money(total(l)), "is-total"); }
    else { row("Delivery", "Worked out at checkout"); row("Total so far", money(subtotal(l)), "is-total"); }
  };

  function paint() {
    var l = read(), n = count(l);
    all("[data-basket-count]").forEach(function (c) { c.textContent = String(n); c.hidden = !n; });

    /* the bar along the foot of the window: everywhere but the basket and checkout pages themselves */
    var quiet = /\/(basket|checkout|order)\/$/.test(location.pathname), bar = $(".bbar");
    if (!quiet) {
      if (!bar && n) {
        bar = el("div", "bbar"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Your basket");
        var inn = el("div", "bbar-in"), text = el("p", "bbar-text"), view = el("a", "bbar-view", "View basket"), go = el("a", "btn btn-gold", "Checkout");
        view.href = url("basket/"); go.href = url("checkout/");
        inn.appendChild(text); inn.appendChild(view); inn.appendChild(go); bar.appendChild(inn); document.body.appendChild(bar);
        bar.offsetHeight;                       /* so the first showing slides in */
      }
      if (bar) {
        var words = $(".bbar-text", bar); words.textContent = "";
        words.appendChild(el("b", "", n + (n === 1 ? " item" : " items") + " in your basket"));
        words.appendChild(document.createTextNode("  ")); words.appendChild(el("span", "", money(subtotal(l))));
        bar.classList.toggle("is-on", n > 0); bar.setAttribute("aria-hidden", n > 0 ? "false" : "true");
        document.body.classList.toggle("has-bbar", n > 0);
      }
    }

    var list = $("[data-basket-lines]");
    if (list) {
      list.textContent = ""; l.forEach(function (i) { list.appendChild(line(i, true)); });
      all("[data-basket-full]").forEach(function (x) { x.hidden = !l.length; });
      all("[data-basket-empty]").forEach(function (x) { x.hidden = !!l.length; });
      var s = $("[data-basket-sums]"); if (s) sums(s, l, false);
    }
    var co = $("[data-checkout-lines]");
    if (co) {
      co.textContent = ""; l.forEach(function (i) { co.appendChild(line(i, false)); });
      all("[data-checkout-full]").forEach(function (x) { x.hidden = !l.length; });
      all("[data-checkout-empty]").forEach(function (x) { x.hidden = !!l.length; });
      var cs = $("[data-checkout-sums]"); if (cs) sums(cs, l, true);
      var pay = $("[data-pay-total]"); if (pay) pay.textContent = money(total(l));
      var posted = l.some(function (i) { return i.kind !== "ticket"; });      /* tickets alone need no address */
      all("[data-needs-delivery]").forEach(function (box) {
        box.hidden = !posted;
        all("[data-needs-delivery] input, [data-needs-delivery] select, [data-needs-delivery] textarea").forEach(function (f) { f.disabled = !posted; });
      });
    }
  }

  /* checkout: placing the order (preview) */
  var form = $("[data-checkout-form]");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var l = read(); if (!l.length) return;
      var f = function (n) { var i = form.elements[n]; return i ? String(i.value).trim() : ""; };
      var order = { number: "QOA-" + String(Date.now()).slice(-6), lines: l, subtotal: subtotal(l), delivery: delivery(l), total: total(l),
                    name: f("name"), email: f("email"), town: f("town"), postcode: f("postcode") };
      try { sessionStorage.setItem(ORDER, JSON.stringify(order)); localStorage.removeItem(KEY); } catch (err) { /* carry on */ }
      location.href = url("order/");
    });
  }

  /* order: the confirmation */
  var done = $("[data-order]");
  if (done) {
    var o = null; try { o = JSON.parse(sessionStorage.getItem(ORDER)); } catch (err) { o = null; }
    all("[data-order-full]").forEach(function (x) { x.hidden = !o; });
    all("[data-order-empty]").forEach(function (x) { x.hidden = !!o; });
    if (o) {
      var put = function (sel, text) { all(sel).forEach(function (x) { x.textContent = text; }); };
      put("[data-order-number]", o.number); put("[data-order-name]", o.name ? ", " + o.name.split(" ")[0] : "");
      put("[data-order-email]", o.email || "your email address"); put("[data-order-to]", [o.town, o.postcode].filter(Boolean).join(", "));
      var ol = $("[data-order-lines]"); o.lines.forEach(function (i) { ol.appendChild(line(i, false)); });
      var os = $("[data-order-sums]"), row = function (k, v, cls) { var r = el("div", "bk-sum" + (cls ? " " + cls : "")); r.appendChild(el("span", "", k)); r.appendChild(el("span", "", v)); os.appendChild(r); };
      row("Subtotal", money(o.subtotal)); o.delivery.forEach(function (d) { row(d[0], d[1] ? money(d[1]) : "Free"); }); row("Total", money(o.total), "is-total");
      var hasO = o.lines.some(function (i) { return i.kind === "original"; }), hasP = o.lines.some(function (i) { return i.kind === "print"; }), hasT = o.lines.some(function (i) { return i.kind === "ticket"; });
      all("[data-next-original]").forEach(function (x) { x.hidden = !hasO; }); all("[data-next-print]").forEach(function (x) { x.hidden = !hasP; }); all("[data-next-ticket]").forEach(function (x) { x.hidden = !hasT; });
      all("[data-order-to-line]").forEach(function (x) { x.hidden = !(hasO || hasP); });
    }
  }

  paint();
  window.addEventListener("storage", paint);
})();
