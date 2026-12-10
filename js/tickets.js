/* Queen of Arts - exhibition tickets in the PREVIEW.
   Free tickets go straight to a confirmation; paid ones go into the basket and on
   to the checkout. Nothing is sent anywhere: in the CMS the Events tool's own
   registration, tickets and emails replace this. */
(function () {
  "use strict";
  var me = document.currentScript, base = "/";
  try { if (me && me.src) base = new URL("..", me.src).pathname; } catch (err) { base = "/"; }
  var KEY = "qoa-ticket";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var url = function (p) { return base + String(p).replace(/^\//, ""); };
  var money = function (n) { return n ? "£" + Number(n).toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0 }) : "Free"; };

  /* the registration panel on an exhibition's page */
  var form = $("[data-ticket-form]");
  if (form) {
    var qty = form.elements.tickets, btn = $("[data-ticket-go]", form), sum = $("[data-ticket-total]", form);
    var picked = function () { return all("input[name=ticket]", form).filter(function (r) { return r.checked; })[0]; };
    var paint = function () {
      var t = picked(), total = Number(t.getAttribute("data-price")) * Number(qty.value);
      sum.textContent = money(total);
      btn.textContent = total ? "Continue to payment" : "Reserve free tickets";
    };
    form.addEventListener("change", paint); paint();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = picked(), price = Number(t.getAttribute("data-price")), n = Number(qty.value), day = form.elements.day;
      var reg = { ref: "QOA-T" + String(Date.now()).slice(-5), event: form.getAttribute("data-event"), slug: form.getAttribute("data-slug"),
                  venue: form.getAttribute("data-venue"), day: day.value, dayText: day.options[day.selectedIndex].text,
                  type: t.value, qty: n, name: form.elements.name.value.trim(), email: form.elements.email.value.trim() };
      if (!price) {
        try { sessionStorage.setItem(KEY, JSON.stringify(reg)); } catch (err) { /* carry on */ }
        location.href = url("exhibitions/confirmed/");
        return;
      }
      if (window.QOABasket) {
        window.QOABasket.add({ key: "ticket|" + reg.slug + "|" + reg.type + "|" + reg.day, id: reg.slug, href: "exhibitions/" + reg.slug + "/",
          title: reg.event, artist: "Exhibition ticket", image: "/img/brand/qoa-roundel.png", kind: "ticket",
          detail: reg.type + ", " + reg.dayText, price: price, qty: n });
      }
      location.href = url("checkout/");
    });
  }

  /* the confirmation of a free registration */
  var done = $("[data-ticket-done]");
  if (done) {
    var r = null; try { r = JSON.parse(sessionStorage.getItem(KEY)); } catch (err) { r = null; }
    all("[data-ticket-full]").forEach(function (x) { x.hidden = !r; });
    all("[data-ticket-empty]").forEach(function (x) { x.hidden = !!r; });
    if (r) {
      var put = function (k, v) { all("[data-t-" + k + "]").forEach(function (x) { x.textContent = v; }); };
      put("name", r.name ? ", " + r.name.split(" ")[0] : ""); put("ref", r.ref); put("event", r.event); put("day", r.dayText);
      put("venue", r.venue); put("type", r.type); put("qty", r.qty + (r.qty === 1 ? " ticket" : " tickets")); put("email", r.email || "your email address");
      all("[data-t-page]").forEach(function (a) { a.href = url("exhibitions/" + r.slug + "/"); });
      var cal = $("[data-t-ics]");
      if (cal && window.Blob && window.URL) {
        var d = r.day.replace(/-/g, ""), next = new Date(r.day + "T00:00:00Z"); next.setUTCDate(next.getUTCDate() + 1);
        var end = next.toISOString().slice(0, 10).replace(/-/g, "");
        var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Queen of Arts//Exhibitions//EN", "BEGIN:VEVENT", "UID:" + r.ref + "@qoagallery.com",
          "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", "DTSTART;VALUE=DATE:" + d, "DTEND;VALUE=DATE:" + end,
          "SUMMARY:" + r.event + " (Queen of Arts)", "LOCATION:" + r.venue, "DESCRIPTION:" + r.qty + " x " + r.type + ". Reference " + r.ref, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
        cal.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
        cal.download = r.slug + ".ics";
      }
    }
  }
})();
