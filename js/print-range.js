/* Queen of Arts - the print-on-demand range, as a stand-in for the Shop feed.
   QOA_PRINT_RANGE(ratio) answers the same list the codanomiq catalogue feed puts
   on each work as `options` (name "Format · size · finish", price, type), so the
   artwork page reads either. Once the site is in the CMS the range and its prices
   come from Shop > Catalogue and this file is dropped. PRICES HERE ARE EXAMPLES. */
(function () {
  "use strict";
  var P = "prints-and-posters/", W = "wall-art/", G = "gifts/";
  /* sizes are keyed by the SHORT edge in inches; the long edge follows the picture */
  var RANGE = [
    { type: P + "photo-prints", label: "Photo prints", name: "Lustre Photo Paper",
      sizes: { 9: 12, 12: 33, 15: 56, 18: 60, 24: 150, 30: 207 },
      finishes: [["Borderless", {}], ["Mounted on aluminium", { 12: 41, 18: 55, 24: 95 }]] },
    { type: P + "fine-art", label: "Fine art prints", name: "Watercolour Fine Art Paper",
      sizes: { 9: 41, 12: 68, 15: 92, 18: 101, 24: 156, 30: 226 } },
    { type: P + "framed", label: "Framed prints", name: "Framed Prints",
      sizes: { 9: 219, 12: 239, 15: 322, 18: 308, 24: 583, 30: 758 },
      finishes: [["Box frame", {}], ["Classic frame", {}],
                 ["Box frame with mount", { 9: 8, 12: 80, 15: 110, 18: 185, 24: 114, 30: 115 }],
                 ["Classic frame with mount", { 9: 8, 12: 80, 18: 185, 24: 114, 30: 115 }]] },
    { type: W + "canvas", label: "Canvas", name: "Canvas Gallery Wraps",
      sizes: { 9: 157, 12: 184, 15: 223, 18: 290, 21: 352, 24: 418, 30: 617 },
      finishes: [["0.75 in deep", { 12: 0, 18: 0, 24: 0, 30: 0 }], ["1.5 in deep", {}],
                 ["Float frame", { 9: 170, 12: 203, 18: 365, 24: 454, 30: 567 }]] },
    { type: W + "acrylic", label: "Acrylic", name: "Acrylic Prints", sizes: { 12: 369, 24: 1182, 30: 1479 } },
    { type: W + "metal", label: "Metal", name: "Metal Prints", sizes: { 9: 83, 12: 134, 30: 848 } },
    { type: W + "wood", label: "Wood", name: "Wood Prints", sizes: { 18: 360, 30: 705 },
      finishes: [["Natural, no border", {}], ["Natural, ½ in border", {}], ["White, no border", {}], ["White, ½ in border", {}]] },
    { type: G + "cards", label: "Cards", name: "Greeting Cards", choices: [["Single card", 5], ["Pack of 10", 53], ["Pack of 20", 105]] },
    { type: G + "mugs", label: "Mugs", name: "Mugs", choices: [["11oz", 13], ["15oz", 15]] },
    { type: G + "puzzles", label: "Puzzles", name: "Puzzles", choices: [["252 pieces", 32], ["500 pieces", 37]] },
    { type: G + "tote-bags", label: "Bags", name: "Tote Bags", choices: [["One size", 41]] },
    { type: G + "t-shirts", label: "Clothing", name: "T-Shirts", choices: [["Brand: Bella+Canvas", 21], ["Brand: Gildan", 21]] },
    { type: G + "tank-tops", label: "Clothing", name: "Tank Tops", choices: [["Brand: Bella+Canvas", 25], ["Brand: Gildan", 25]] },
    { type: G + "phone-cases", label: "Phone cases", name: "Phone Cases",
      models: ["iPhone 16", "iPhone 16 Plus", "iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 15", "iPhone 15 Plus", "iPhone 15 Pro",
               "iPhone 15 Pro Max", "iPhone 14", "iPhone 14 Plus", "iPhone 14 Pro", "iPhone 14 Pro Max",
               "Samsung Galaxy S24", "Samsung Galaxy S23", "Samsung Galaxy S22"],
      finishes: [["Snap", {}], ["Tough", {}]], price: 31 },
    { type: G + "metal-ornaments", label: "Ornaments", name: "Metal Ornaments", choices: [["Shape: Rectangle", 15], ["Shape: Square", 15], ["Shape: Berlin", 24]] },
    { type: G + "porcelain-ornaments", label: "Ornaments", name: "Porcelain Ornaments", choices: [["One size", 30]] }
  ];

  window.QOA_PRINT_RANGE = function (ratio) {
    var out = [], id = 1;
    var push = function (r, name, price) { out.push({ print: true, id: id++, type: r.type, typeLabel: r.label, name: name, price: price, priceMinor: Math.round(price * 100) }); };
    var size = function (s) {                       /* 3:4 papers, turned to suit; square for a square picture */
      s = Number(s);
      var l = ratio > 0.95 && ratio < 1.05 ? s : Math.round(s * 4 / 3);
      return (ratio > 1.05 ? l + " x " + s : s + " x " + l) + " in";
    };
    RANGE.forEach(function (r) {
      if (r.sizes) {
        Object.keys(r.sizes).forEach(function (s) {
          if (!r.finishes) { push(r, r.name + " · " + size(s), r.sizes[s]); return; }
          r.finishes.forEach(function (f) {
            var add = f[1], any = Object.keys(add).length;
            if (any && add[s] === undefined) return;          /* that finish is not made at this size */
            push(r, r.name + " · " + size(s) + " · " + f[0], r.sizes[s] + (add[s] || 0));
          });
        });
      } else if (r.models) {
        r.models.forEach(function (m) { r.finishes.forEach(function (f) { push(r, r.name + " · Model: " + m + " · " + f[0], r.price); }); });
      } else {
        r.choices.forEach(function (c) { push(r, r.name + " · " + c[0], c[1]); });
      }
    });
    return out;
  };
})();
