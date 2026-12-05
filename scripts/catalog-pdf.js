// Hotel Luxury Supply — The Collection: product catalog and price guide (PDF).
//
// Generated at build time from the same data as the site (js/categories.js,
// js/products.js, js/collections.js, the process steps in js/pages.js), so a
// price, a name or a minimum changed on the site is changed here on the next
// build and the two can never disagree.
//
// It is set in the site's own typefaces (static instances in scripts/fonts/),
// on the site's palette, with the full-resolution product photographs
// (assets/catalog/<file>-print.jpg, written by `npm run images`).
//
// Usage from build.js:  catalog.build({ CATS, PRODS, COLS, STEPS, root }) -> Buffer
//
// Layout notes for whoever edits this next:
//   - US Letter, measured in points from the top-left corner. M is the side margin.
//   - Every text call goes through draw()/para(), which shape with real kerning and
//     ligatures and fall back to the serif for the one character the sans lacks (″).
//   - compose() runs twice: the first pass learns the page numbers the contents,
//     chapter openers and price index print in the second.
//   - A piece of text that does not fit its box throws (fit()), so a longer name or
//     description fails the build instead of overprinting its neighbour.

const path = require("path");
const { Doc, hex } = require("./pdf");

const SITE = "hotelluxurysupply.com";
const ORIGIN = "https://hotelluxurysupply.com";
const EMAIL = "info@hotelluxurysupply.com";
const PHONE = "+1 (302) 203-9882";
const PHONE_HREF = "tel:+13022039882";
const STREET = "24a Trolley Sq. Unit #4143";
const CITY = "Wilmington, DE 19806";
const ESSENCE = "We don’t simply put hotel names on products. We help hotels create products worthy of carrying their names.";
const PDF_FILE = "hotel-luxury-supply-catalog.pdf";

// the site palette (css/styles.css); the hairline is rgba(17,34,75,.16) resolved on sun white
const C = {
  sun: hex("#FCF8EE"), chalk: hex("#FFFDF8"), navy: hex("#11224B"), navySoft: hex("#2A3A66"),
  clem: hex("#EE5E22"), clemText: hex("#B5410F"), canvas: hex("#F1E9D8"),
  chromeText: hex("#56617A"), beige: hex("#F1ECE6"), hair: hex("#D6D6D4"), onNavySoft: hex("#C9CEDB")
};

const W = 612, H = 792, M = 48, CW = W - 2 * M;
const TOP = 70, BOTTOM = 730; // content band on interior pages

const up = (s) => String(s).toUpperCase();
const money = (n) => "$" + Number(n).toFixed(2);
const qty = (n) => Number(n).toLocaleString("en-US");
const bare = (name) => String(name).replace(/^The /, "");
// Same rule as HLPricing.priceUnit: the singular of unitLabel ("pairs" → "pair", "units" → "unit").
const priceUnit = (unitLabel) => {
  const label = String(unitLabel || "units").toLowerCase();
  return /s$/.test(label) ? label.slice(0, -1) : label;
};

/* ---------------- text ---------------- */

// runs of one font: the body sans has no double prime (″), the serif supplies it
function runs(str, style) {
  const out = [];
  for (const ch of String(str)) {
    const cp = ch.codePointAt(0);
    const f = style.font.font.has(cp) || cp === 0xa0 ? style.font : style.fallback;
    if (!f || !(f.font.has(cp))) throw new Error("catalog: no font carries " + JSON.stringify(ch) + " in " + JSON.stringify(str));
    if (out.length && out[out.length - 1].font === f) out[out.length - 1].text += ch;
    else out.push({ font: f, text: ch });
  }
  return out;
}
function measure(doc, str, style) {
  const r = runs(str, style);
  return r.reduce((w, seg) => w + doc.measure(seg.text, Object.assign({}, style, { font: seg.font })), 0) + (style.tracking || 0) * (r.length - 1);
}
function draw(doc, str, x, y, style) {
  const r = runs(str, style);
  if (r.length === 1) return doc.text(str, x, y, style);
  const total = measure(doc, str, style);
  let cx = style.align === "center" ? x - total / 2 : style.align === "right" ? x - total : x;
  for (const seg of r) cx += doc.text(seg.text, cx, y, Object.assign({}, style, { font: seg.font, align: "left" })) + (style.tracking || 0);
  return total;
}
// greedy wrap; a last line of one short word takes a companion from the line above
function wrap(doc, str, style, maxW) {
  const lines = [];
  for (const block of String(str).split("\n")) {
    const words = block.split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const next = line ? line + " " + w : w;
      if (!line || measure(doc, next, style) <= maxW) line = next;
      else { lines.push(line); line = w; }
    }
    lines.push(line);
  }
  const n = lines.length;
  if (n > 1 && !/\s/.test(lines[n - 1]) && measure(doc, lines[n - 1], style) < maxW * 0.22) {
    const prev = lines[n - 2].split(" ");
    if (prev.length > 2) {
      const moved = prev.pop() + " " + lines[n - 1];
      if (measure(doc, moved, style) <= maxW) { lines[n - 2] = prev.join(" "); lines[n - 1] = moved; }
    }
  }
  return lines;
}
// a list set as "one · two · three": lines break between items, never inside one, and no dot is left hanging
// at the end of a line (an item wider than the column falls back to word wrapping)
function wrapItems(doc, items, style, maxW) {
  const lines = [];
  let line = "";
  for (const it of items) {
    const next = line ? line + " · " + it : it;
    if (!line || measure(doc, next, style) <= maxW) line = next;
    else { lines.push(line); line = it; }
  }
  if (line) lines.push(line);
  return lines.flatMap((ln) => (measure(doc, ln, style) <= maxW ? [ln] : wrap(doc, ln, style, maxW)));
}
// draws a wrapped paragraph from the first baseline y; returns the baseline the next line would take
function para(doc, str, x, y, maxW, style, leading) {
  for (const ln of wrap(doc, str, style, maxW)) { draw(doc, ln, x, y, style); y += leading; }
  return y;
}
function fit(doc, str, style, maxW, what) {
  const w = measure(doc, str, style);
  if (w > maxW + 0.01) throw new Error("catalog: " + what + " is " + w.toFixed(1) + "pt wide, the box is " + maxW.toFixed(1) + "pt: " + JSON.stringify(str));
  return w;
}

/* ---------------- the document ---------------- */

function compose(data, pageOf) {
  const { CATS, PRODS, COLS } = data;
  const STEPS = data.STEPS || [];
  const root = data.root || path.join(__dirname, "..");
  const date = data.date || new Date();
  const edition = date.toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const asset = (p) => path.join(root, String(p).replace(/^\//, "").split("?")[0]);
  const fontFile = (f) => path.join(__dirname, "fonts", f);
  const title = "Hotel Luxury Supply: The Collection. Product Catalog and Price Guide";

  const doc = new Doc({
    title, author: "Hotel Luxury Supply", date, lang: "en-US",
    subject: "Custom hotel supplies for luxury hospitality: " + PRODS.length + " pieces in " + CATS.length + " categories, with materials, customization, minimum orders and quantity pricing.",
    keywords: "custom hotel supplies, hotel amenities catalog, branded resort products, " + CATS.map((c) => c.name.toLowerCase()).join(", ")
  });
  const F = {
    serif: doc.font(fontFile("CormorantGaramond-Medium.ttf")),
    serifSemi: doc.font(fontFile("CormorantGaramond-SemiBold.ttf")),
    serifItalic: doc.font(fontFile("CormorantGaramond-MediumItalic.ttf")),
    light: doc.font(fontFile("HankenGrotesk-Light.ttf")),
    regular: doc.font(fontFile("HankenGrotesk-Regular.ttf")),
    medium: doc.font(fontFile("HankenGrotesk-Medium.ttf"))
  };
  // type styles (points). Cormorant: 500 at display sizes, 600 below 18pt, never under 12pt.
  const S = {
    eyebrow: { font: F.regular, size: 7.2, tracking: 2.2, color: C.clemText },
    label: { font: F.regular, size: 6.5, tracking: 1.45, color: C.chromeText },
    ref: { font: F.regular, size: 6.8, tracking: 0.55, color: C.chromeText }, // reference codes stay tight, so a search for B-004 finds it in any reader
    body: { font: F.light, size: 9.4, color: C.navySoft, fallback: F.serifSemi },
    small: { font: F.light, size: 8.4, color: C.navySoft, fallback: F.serifSemi },
    fine: { font: F.light, size: 7.6, color: C.chromeText, fallback: F.serifSemi }
  };
  const st = (base, extra) => Object.assign({}, base, extra);
  const pages = {};
  const p = (key) => (pageOf && pageOf[key]) || 0;
  const mark = (key) => { pages[key] = doc.pageIndex + 1; };
  const byCat = (slug) => PRODS.filter((x) => x.category === slug);
  const urlOf = (x) => ORIGIN + "/products/" + x.category + "/" + x.slug + "/";

  /* ----- shared furniture ----- */

  // the awning ribbon that tops every page of the site: navy, chalk, clementine, chalk
  function ribbon(y, h) {
    const stripe = W / 24, colors = [C.navy, C.chalk, C.clem, C.chalk];
    for (let i = 0; i < 24; i++) doc.rect(i * stripe, y, stripe + 0.05, h, colors[i % 4]);
  }
  function page(section, opts) {
    opts = opts || {};
    doc.addPage();
    doc.rect(0, 0, W, H, opts.bg || C.sun);
    if (!opts.noRibbon) ribbon(0, 4.5);
    if (opts.bare) return;
    draw(doc, "HOTEL LUXURY SUPPLY", M, 40, { font: F.serif, size: 12, tracking: 1.5, color: C.navy });
    if (section) draw(doc, up(section), W - M, 38.6, st(S.label, { align: "right" }));
    foot();
  }
  // the site's address and the page number, at the foot of every page but the two covers
  function foot() {
    doc.line(M, 750, W - M, 750, C.hair, 0.5);
    const lw = draw(doc, up(SITE), M, 765, S.label);
    doc.link(M, 756, lw, 13, { url: ORIGIN + "/" });
    draw(doc, String(doc.pageIndex + 1), W - M, 765.4, { font: F.regular, size: 8, color: C.navy, align: "right" });
  }
  // the site's text link: a tracked label followed by a short rule
  function tlink(label, x, y, target, color) {
    const s = st(S.label, { color: color || C.navy, tracking: 1.5 });
    const w = draw(doc, up(label), x, y, s);
    doc.line(x + w + 7, y - 2.3, x + w + 25, y - 2.3, color || C.navy, 0.5);
    doc.link(x - 2, y - 9, w + 29, 13, target);
    return w + 25;
  }
  function tlinkRight(label, xRight, y, target, color) {
    const s = st(S.label, { color: color || C.navy, tracking: 1.5 });
    return tlink(label, xRight - measure(doc, up(label), s) - 25, y, target, color);
  }
  function photo(file, x, y, w, h, opts) {
    doc.rect(x, y, w, h, C.beige);
    const placed = doc.image(file, x, y, w, h, Object.assign({ fit: "cover" }, opts));
    if (placed.ppi < 125) throw new Error("catalog: " + path.basename(file) + " would print at " + Math.round(placed.ppi) + " ppi; give it a smaller box or a larger photograph");
    return placed;
  }

  /* ----- 1. cover ----- */

  function cover() {
    page(null, { bare: true });
    mark("cover");
    doc.bookmark("Cover", 0);
    doc.image(asset("assets/icons/icon-512.png"), W / 2 - 27, 34, 54, 54);
    draw(doc, "HOTEL LUXURY SUPPLY", W / 2, 117, { font: F.serif, size: 13.5, tracking: 1.9, color: C.navy, align: "center" });
    draw(doc, up("Bespoke product design for luxury hospitality"), W / 2, 133, st(S.label, { align: "center" }));
    const pw = 366, ph = 440, px = (W - pw) / 2, py = 160;
    photo(asset("assets/catalog/hotel-boutique-custom-tote-bag-display.jpg"), px, py, pw, ph, { focus: [0.5, 0.62] });
    draw(doc, "The Collection", W / 2, 662, { font: F.serif, size: 52, color: C.navy, align: "center" });
    doc.rect(W / 2 - 24, 681, 48, 1, C.clem);
    draw(doc, up("Product Catalog & Price Guide"), W / 2, 704, st(S.eyebrow, { align: "center" }));
    draw(doc, up(edition + "  ·  " + PRODS.length + " pieces  ·  " + CATS.length + " categories"), W / 2, 748, st(S.label, { align: "center" }));
    const s = st(S.label, { align: "center", color: C.navy });
    const w = draw(doc, up(SITE), W / 2, 763, s);
    doc.link(W / 2 - w / 2 - 4, 754, w + 8, 13, { url: ORIGIN + "/" });
  }

  /* ----- 2. welcome and how to read the catalog ----- */

  function welcome() {
    page("Welcome");
    mark("welcome");
    doc.bookmark("Welcome", 0);
    const colW = 258, px = 340, pw = W - M - px, ph = 304;
    draw(doc, up("Hotel Luxury Supply / The Design Studio"), M, 86, S.eyebrow);
    // the homepage headline, with its one italic word
    const h1 = { font: F.serif, size: 37, color: C.navy };
    draw(doc, "Products worthy", M, 127, h1);
    draw(doc, "of carrying", M, 165, h1);
    const yw = draw(doc, "your", M, 203, st(h1, { font: F.serifItalic }));
    fit(doc, "Products worthy", h1, px - M - 16, "welcome headline");
    draw(doc, " name.", M + yw, 203, h1);
    let y = 232;
    y = para(doc, "Hotel Luxury Supply is a bespoke product design studio for luxury hospitality. We work with five-star resorts, luxury hotel groups, private clubs and spas to create custom hotel supplies that feel inherently connected to the place they come from.", M, y, colW, S.body, 14.8) + 7;
    y = para(doc, "This catalog is a starting point, not a limit. Every piece is produced in your property’s colors, with your mark applied by embroidery, debossing, laser etching or print. Dimensions, materials, trims and packaging can be adapted, and a new piece can be developed from a brief.", M, y, colW, S.body, 14.8);
    if (y - 14.8 > 74 + ph) throw new Error("catalog: the welcome text runs past its photograph");
    photo(asset("assets/catalog/private-club-custom-embroidered-cap-bottle.jpg"), px, 74, pw, ph, { focus: [0.5, 0.55] });

    // the essence line, as the site quotes it
    const qy = 398, qh = 70;
    doc.rect(M, qy, CW, qh, C.chalk);
    doc.rect(M, qy, 2, qh, C.clem);
    const qs = { font: F.serif, size: 18.5, color: C.navy };
    const ql = wrap(doc, ESSENCE, qs, CW - 56);
    ql.forEach((ln, i) => draw(doc, ln, M + 28, qy + qh / 2 + 6 - (ql.length - 1) * 12 + i * 24, qs));

    // how to read the catalog
    y = 502;
    draw(doc, up("How to read this catalog"), M, y, S.eyebrow);
    draw(doc, "Six things to know before the first page", M, y + 30, { font: F.serif, size: 24, color: C.navy });
    // The lead-time sentence is the site's own: the "Make" step of the process page (js/pages.js).
    // When the production figures change there, this page says the same on the next build.
    const makeStep = STEPS.find((s) => s[1] === "Make");
    const leadTime = makeStep ? makeStep[3] : "Production begins once you approve the proof. Turnaround is confirmed with your quote.";
    const facts = [
      ["Quantity pricing", "Each tier is a per-piece price and includes the logo. Between tiers, 750 units are priced per piece at the 500 tier."],
      ["Minimum order", "The smallest quantity we produce for a piece, printed beside its pricing. Minimums run from 100 units for hats and leather goods to 1,000 pairs for slippers."],
      ["Customization", "Every piece is made in any custom color. The logo method listed for each piece is confirmed on your proof, with placement and scale."],
      ["Final pricing", "Final pricing is confirmed at quote review. Shipping and any applicable duties are quoted separately with your quote."],
      ["Lead time", leadTime],
      ["Packaging", "Pieces ship individually wrapped."]
    ];
    const gw = (CW - 2 * 26) / 3;
    facts.forEach(([k, v], i) => {
      const fx = M + (i % 3) * (gw + 26), fy = 554 + Math.floor(i / 3) * 82;
      doc.line(fx, fy, fx + gw, fy, C.hair, 0.5);
      draw(doc, k, fx, fy + 19, { font: F.serifSemi, size: 13, color: C.navy });
      const end = para(doc, v, fx, fy + 34, gw, S.small, 11.9) - 11.9;
      if (end > (i < 3 ? fy + 82 - 8 : 722)) throw new Error("catalog: “" + k + "” on the welcome page is too long for its box");
    });
    const note = "Prices are current as of " + edition + ". The live collection at " + SITE + "/products always carries the latest.";
    doc.link(M, 725, draw(doc, note, M, 734, S.fine), 12, { url: ORIGIN + "/products/" });
  }

  /* ----- 3. contents ----- */

  function contents() {
    page("Contents");
    mark("contents");
    doc.bookmark("Contents", 0);
    draw(doc, up("The Collection"), M, 86, S.eyebrow);
    draw(doc, "Contents", M, 128, { font: F.serif, size: 40, color: C.navy });
    const rowH = 66, th = 51, tw = 68;
    let y = 152;
    CATS.forEach((c, i) => {
      const prods = byCat(c.slug);
      doc.line(M, y, W - M, y, C.hair, 0.5);
      // the chapter photograph again, cropped: the file is embedded once and drawn twice
      if (c.image) photo(asset(c.image), M, y + (rowH - th) / 2, tw, th);
      const tx = M + tw + 20;
      draw(doc, String(i + 1).padStart(2, "0"), tx, y + 29, st(S.label, { color: C.clemText }));
      draw(doc, c.name, tx + 22, y + 32, { font: F.serif, size: 21, color: C.navy });
      draw(doc, c.line, tx + 22, y + 48, st(S.small, { color: C.chromeText }));
      draw(doc, up(prods.length + " pieces"), W - M - 46, y + 37, st(S.label, { align: "right" }));
      draw(doc, String(p("cat:" + c.slug) || ""), W - M, y + 38.5, { font: F.serifSemi, size: 15, color: C.navy, align: "right", lnum: true });
      doc.link(M, y + 1, CW, rowH - 2, { dest: "cat:" + c.slug });
      y += rowH;
    });
    doc.line(M, y, W - M, y, C.hair, 0.5);
    const more = [["Price index", "Every piece and every quantity tier on two pages", "index"], ["How a project runs", "The four steps from brief to delivery, and the logo methods", "process"], ["Collections and bespoke", "Five curated sets, and the route to a piece of your own", "bespoke"], ["Talk to a project lead", "How to reach the design studio", "contact"]];
    y += 12;
    more.forEach(([name, line, key]) => {
      draw(doc, name, M, y + 15, { font: F.serifSemi, size: 14, color: C.navy });
      draw(doc, line, M + 168, y + 14.2, st(S.small, { color: C.chromeText }));
      draw(doc, String(p(key) || ""), W - M, y + 15.5, { font: F.serifSemi, size: 14, color: C.navy, align: "right", lnum: true });
      doc.link(M, y + 2, CW, 20, { dest: key });
      y += 24;
    });
  }

  /* ----- 4. chapters ----- */

  const METHODS = [[/embroider/i, "Embroidery"], [/laser/i, "Laser etching"], [/deboss/i, "Debossing"], [/mold/i, "Molded logo"], [/print/i, "Print"], [/woven label/i, "Woven label"]];
  function logoMethods(prods) {
    const count = new Map();
    prods.forEach((x) => x.customization.forEach((c) => METHODS.forEach(([re, name]) => { if (re.test(c)) count.set(name, (count.get(name) || 0) + 1); })));
    const names = [...count].sort((a, b) => b[1] - a[1]).map(([n]) => n);
    return names.map((n, i) => (i ? n.toLowerCase() : n)).join(", ");
  }
  function minimumLine(prods) {
    const moqs = prods.map((x) => x.moq), lo = Math.min(...moqs), hi = Math.max(...moqs), unit = prods[0].unitLabel;
    return lo === hi ? qty(lo) + " " + unit : qty(lo) + " to " + qty(hi) + " " + unit + ", by piece";
  }

  function chapter(c, n) {
    const prods = byCat(c.slug);
    page("The Collection / " + c.name, { bare: true });
    mark("cat:" + c.slug);
    doc.dest("cat:" + c.slug, 0);
    doc.bookmark(c.name, 0);
    // The chapter index is anchored to the foot of the page; the photograph takes the height that leaves
    // (a chapter of four pieces gets a taller photograph than a chapter of eight).
    const rowH = 21, tableTop = 736 - prods.length * rowH;
    const ph = Math.min(410, tableTop - 210);
    if (ph < 250) throw new Error("catalog: " + c.name + " has too many pieces for one chapter index page");
    if (c.image) photo(asset(c.image), 0, 4.5, W, ph, { focus: [0.5, 0.5] });
    else doc.rect(0, 4.5, W, ph, C.canvas);
    foot();

    let y = ph + 4.5 + 34;
    draw(doc, String(n).padStart(2, "0"), M, y, st(S.label, { color: C.clemText }));
    draw(doc, up(c.tagline), M + 22, y, S.eyebrow);
    const colW = 292;
    let ts = 56; // a long chapter name steps down until it clears the facts column
    while (ts > 36 && measure(doc, c.name, { font: F.serif, size: ts }) > colW + 4) ts -= 2;
    draw(doc, c.name, M - 2, y + 50, { font: F.serif, size: ts, color: C.navy });
    const introEnd = para(doc, c.catalogIntro, M, y + 86, colW, st(S.body, { size: 10.4 }), 15.6);
    if (introEnd - 15.6 > tableTop - 34) throw new Error("catalog: the " + c.name + " introduction runs into the chapter index");

    // at a glance
    const gx = 374, gw = W - M - gx;
    const prices = prods.flatMap((x) => x.tiers.map((t) => t.price)).filter((v) => typeof v === "number");
    const glance = [
      ["Pieces", String(prods.length)],
      ["Minimum order", minimumLine(prods)],
      ["Logo", logoMethods(prods)],
      ["Colors", prods.every((x) => x.customization.some((s) => /custom (color|rope colors)/i.test(s))) ? "Any custom color" : "Custom colors by piece"],
      ["Unit prices", prices.length ? money(Math.min(...prices)) + " to " + money(Math.max(...prices)) : "Request a quote"]
    ];
    let gy = y - 9;
    glance.forEach(([k, v]) => {
      doc.line(gx, gy, gx + gw, gy, C.hair, 0.5);
      draw(doc, up(k), gx, gy + 15, S.label);
      fit(doc, v, S.small, gw - 82, c.name + " at a glance");
      draw(doc, v, gx + 82, gy + 15.4, st(S.small, { color: C.navy }));
      gy += 23.5;
    });
    doc.line(gx, gy, gx + gw, gy, C.hair, 0.5);

    // the pieces of this chapter
    let ty = tableTop;
    draw(doc, up("In this chapter"), M, ty - 12, S.eyebrow);
    doc.line(M, ty, W - M, ty, C.navy, 0.6);
    prods.forEach((x) => {
      const by = ty + rowH * 0.66;
      draw(doc, x.ref, M, by, S.ref);
      draw(doc, x.name, M + 44, by + 0.6, { font: F.serifSemi, size: 12.5, color: C.navy });
      const first = x.tiers[0];
      const from = first && typeof first.price === "number" ? "From " + money(first.price) + " at " + qty(first.qty) + " " + x.unitLabel : "Request a quote";
      draw(doc, from, W - M - 44, by, st(S.small, { align: "right" }));
      draw(doc, String(p("prod:" + x.slug) || ""), W - M, by, { font: F.regular, size: 8.4, color: C.navy, align: "right" });
      doc.link(M, ty + 1, CW, rowH - 2, { dest: "prod:" + x.slug });
      ty += rowH;
      doc.line(M, ty, W - M, ty, C.hair, 0.5);
    });

    // product pages, two pieces to a page
    const GAP = BOTTOM - TOP - 2 * MOD;
    for (let i = 0; i < prods.length; i += 2) {
      page("The Collection / " + c.name);
      piece(prods[i], c, TOP);
      if (prods[i + 1]) {
        doc.line(M, TOP + MOD + GAP / 2, W - M, TOP + MOD + GAP / 2, C.hair, 0.5);
        piece(prods[i + 1], c, TOP + MOD + GAP);
      } else beyond(TOP + MOD + GAP, MOD, c);
    }
  }

  // one piece: photograph and story above, specifications and quantity pricing below
  const MOD = 318; // height of a piece
  // Every product photograph keeps at least 10.8% of clear beige on each side of the item (measured across all 39,
  // and the rule the bakes follow: an 11% margin; `npm run images` refuses a photo fitted tighter). Cropping in by
  // this factor still leaves 7% around the piece and shows it 9% larger.
  const PHOTO_ZOOM = 1.09;
  function piece(x, c, y0) {
    mark("prod:" + x.slug);
    doc.dest("prod:" + x.slug, Math.max(0, y0 - 26));
    doc.bookmark(x.name, 1, Math.max(0, y0 - 26));
    const IW = 272, IH = 204, GUT = 24, TX = M + IW + GUT, TW = W - M - TX;
    const url = urlOf(x);

    if (x.image) photo(asset(x.image.replace(/\.webp$/, "-print.jpg")), M, y0, IW, IH, { zoom: PHOTO_ZOOM });
    else {
      doc.rect(M, y0, IW, IH, C.canvas);
      draw(doc, up("Photography to follow"), M + IW / 2, y0 + IH / 2 + 2, st(S.label, { align: "center" }));
    }
    doc.link(M, y0, IW, IH, { url });

    draw(doc, up(x.type), TX, y0 + 7, S.eyebrow);
    draw(doc, up("Ref. " + x.ref), W - M, y0 + 7, st(S.ref, { align: "right" }));
    const nameStyle = { font: F.serif, size: 21.5, color: C.navy };
    const nameLines = wrap(doc, x.name, nameStyle, TW);
    if (nameLines.length > 2) throw new Error("catalog: the name of " + x.slug + " needs more than two lines");
    let y = y0 + 34;
    nameLines.forEach((ln) => { draw(doc, ln, TX, y, nameStyle); y += 23.5; });
    doc.link(TX, y0 + 14, TW, y - 23.5 - y0 - 8, { url });
    y -= 4;
    const desc = wrap(doc, x.description, S.body, TW);
    const descEnd = y + desc.length * 14.3 - 14.3;
    if (descEnd > y0 + IH + 2) throw new Error("catalog: the description of " + x.slug + " runs " + Math.ceil(descEnd - y0 - IH) + "pt past its photograph; shorten it or the name");
    desc.forEach((ln) => { draw(doc, ln, TX, y, S.body); y += 14.3; });

    // lower band: specifications under the photograph, pricing under the story
    const by = y0 + IH + 17;
    doc.line(M, by, M + IW, by, C.navy, 0.6);
    doc.line(TX, by, W - M, by, C.navy, 0.6);
    const dims = (x.specifications.find((s) => s.label === "Dimensions") || {}).value;
    const material = (x.specifications.find((s) => s.label === "Material") || {}).value;
    const rows = [["Material", material ? [material] : []]];
    if (dims && !/confirmed/i.test(dims)) rows.push(["Dimensions", [dims]]);
    rows.push(["Features", x.features], ["Customization", x.customization]);
    const LBL = 88;
    let sy = by + 15;
    rows.forEach(([k, items]) => {
      if (!items.length) return;
      draw(doc, up(k), M, sy - 0.4, S.label);
      const lines = wrapItems(doc, items, S.small, IW - LBL);
      const maxLines = k === "Customization" ? 3 : 2;
      if (lines.length > maxLines) throw new Error("catalog: " + k.toLowerCase() + " of " + x.slug + " needs more than " + (maxLines === 2 ? "two" : "three") + " lines");
      lines.forEach((ln, i) => draw(doc, ln, M + LBL, sy + i * 11.6, st(S.small, { color: C.navy })));
      sy += lines.length * 11.6 + 5.2;
    });
    if (sy - 16.8 > y0 + MOD - 3) throw new Error("catalog: the specifications of " + x.slug + " overrun the piece");

    draw(doc, up("Quantity pricing"), TX, by + 14.6, S.eyebrow);
    draw(doc, up("USD per " + priceUnit(x.unitLabel)), W - M, by + 14.6, st(S.label, { align: "right" }));
    const tiers = x.tiers.filter((t) => typeof t.price === "number");
    const noted = !!(x.quoteAboveMax && tiers.length);
    const cy = by + 24, ch = 40;
    if (!tiers.length) {
      doc.rect(TX, cy, TW, ch, C.chalk);
      doc.frame(TX, cy, TW, ch, C.hair, 0.5);
      draw(doc, "Request a quote", TX + TW / 2, cy + 24, { font: F.serifSemi, size: 13, color: C.navy, align: "center" });
    } else {
      const cols = Math.max(tiers.length, 3), gap = 5, cw = (TW - gap * (cols - 1)) / cols;
      tiers.forEach((t, i) => {
        const cx = TX + i * (cw + gap);
        doc.rect(cx, cy, cw, ch, C.chalk);
        doc.frame(cx, cy, cw, ch, C.hair, 0.5);
        const q = qty(t.qty) + (i === tiers.length - 1 && tiers.length > 1 && !x.quoteAboveMax ? "+" : "");
        fit(doc, q, { font: F.serifSemi, size: 12.5 }, cw - 4, x.slug + " tier quantity");
        draw(doc, q, cx + cw / 2, cy + 17, { font: F.serifSemi, size: 12.5, color: C.navy, align: "center" });
        fit(doc, money(t.price), { font: F.medium, size: 8.6 }, cw - 4, x.slug + " tier price");
        draw(doc, money(t.price), cx + cw / 2, cy + 31, { font: F.medium, size: 8.6, color: C.navy, align: "center" });
      });
    }
    // under the ladder: the minimum and the lead time of this piece (the product page's own figure), then the link
    const noteDrop = noted ? 12 : 0;
    if (noted) {
      const above = "Above " + qty(tiers[tiers.length - 1].qty) + ": quoted on request";
      fit(doc, above, S.fine, TW, x.slug + " above-max note");
      draw(doc, above, TX, cy + ch + 11, S.fine);
    }
    const my = cy + ch + 15 + noteDrop, ly = my + 14;
    if (noted && ly > y0 + MOD + 8) throw new Error("catalog: the pricing block of " + x.slug + " runs past its piece");
    let moq = "Minimum order " + qty(x.moq) + " " + x.unitLabel;
    if (tiers.length && tiers[0].qty > x.moq) moq += "; under " + qty(tiers[0].qty) + " priced on your quote";
    const fact = st(S.small, { color: C.navy });
    const mw = draw(doc, moq, TX, my, fact);
    const leadSpec = (x.specifications.find((s) => s.label === "Lead time") || {}).value;
    const lead = leadSpec ? "Lead time " + leadSpec.charAt(0).toLowerCase() + leadSpec.slice(1) : "";
    const beside = lead && mw + 14 + measure(doc, lead, fact) <= TW;
    if (beside) draw(doc, lead, W - M, my, st(fact, { align: "right" }));
    else if (lead) { fit(doc, lead, fact, TW - 96, x.slug + " lead time"); draw(doc, lead, TX, ly, fact); }
    if (beside || !lead) tlink("View online", TX, ly - 0.2, { url });
    else tlinkRight("View online", W - M, ly - 0.2, { url });
  }

  // closes a chapter that ends on a single piece: the route beyond the catalog
  function beyond(y0, h, c) {
    const bh = 222, by = y0 + (h - bh) / 2;
    doc.rect(M, by, CW, bh, C.navy);
    draw(doc, up("Beyond the catalog"), M + 36, by + 46, st(S.eyebrow, { color: C.onNavySoft }));
    const hs = { font: F.serif, size: 28, color: C.sun };
    draw(doc, "Need a piece the catalog", M + 36, by + 84, hs);
    draw(doc, "does not hold yet?", M + 36, by + 115, hs);
    para(doc, "Start from any style in these pages, or send a sketch, a reference image, or simply an idea. The design studio develops the piece around your property: dimensions, materials, colors, trims and packaging.", M + 36, by + 144, 330, st(S.body, { color: C.onNavySoft }), 14.8);
    tlink("Start a bespoke project", M + 36, by + 198, { url: ORIGIN + "/bespoke/?category=" + c.slug }, C.sun);
  }

  /* ----- 5. price index ----- */

  function priceIndex() {
    const COLS_X = { ref: M, name: M + 42, tiers: M + 216 }, TIERW = (W - M - COLS_X.tiers) / 5;
    const rowH = 18.4, headH = 30;
    let y = 0, first = true;
    const open = () => {
      page("Price index");
      if (first) {
        mark("index");
        doc.dest("index", 0);
        doc.bookmark("Price index", 0);
        draw(doc, up("Every piece, every tier"), M, 86, S.eyebrow);
        draw(doc, "Price index", M, 126, { font: F.serif, size: 38, color: C.navy });
        draw(doc, "Unit prices in US dollars by quantity tier. Final pricing is confirmed at quote review.", M, 146, S.small);
        y = 166;
        first = false;
      } else {
        draw(doc, up("Price index, continued"), M, 86, S.eyebrow);
        y = 100;
      }
    };
    open();
    CATS.forEach((c) => {
      const prods = byCat(c.slug);
      if (y + headH + prods.length * rowH > 740) open();
      // chapter line
      draw(doc, c.name, M, y + 20, { font: F.serifSemi, size: 14.5, color: C.navy });
      draw(doc, up("Minimum " + minimumLine(prods)), W - M, y + 19, st(S.label, { align: "right" }));
      doc.link(M, y + 6, 120, 18, { dest: "cat:" + c.slug });
      y += headH - 4;
      doc.line(M, y, W - M, y, C.navy, 0.6);
      prods.forEach((x, i) => {
        const by = y + 12.3;
        if (i % 2 === 1) doc.rect(M, y + 0.3, CW, rowH - 0.3, C.chalk);
        draw(doc, x.ref, COLS_X.ref + 3, by, S.ref);
        fit(doc, bare(x.name), S.small, COLS_X.tiers - COLS_X.name - 6, "price index name");
        draw(doc, bare(x.name), COLS_X.name, by, st(S.small, { color: C.navy, font: F.regular }));
        const tiers = x.tiers.filter((t) => typeof t.price === "number");
        if (!tiers.length) draw(doc, "Request a quote", COLS_X.tiers + 4, by, S.small);
        tiers.forEach((t, k) => {
          const cx = COLS_X.tiers + k * TIERW;
          draw(doc, qty(t.qty), cx + 26, by, st(S.fine, { align: "right" }));
          draw(doc, money(t.price), cx + 31, by, { font: F.medium, size: 8.2, color: C.navy });
        });
        doc.link(M, y + 1, CW, rowH - 2, { dest: "prod:" + x.slug });
        y += rowH;
        doc.line(M, y, W - M, y, C.hair, 0.4);
      });
      y += 10;
    });
    const footnote = "A quantity between two tiers takes the lower tier. The last tier applies to that quantity and above. The Sovereign Leather Strap Tote and the Atelier Hand-Woven Vegan Leather Tote are quoted above 1,000 units. Slippers are priced per pair.";
    const footnoteEnd = para(doc, footnote, M, y + 10, CW, S.fine, 10);
    // the next step, in the chalk panel the site uses for a pointer
    const ny = Math.max(footnoteEnd + 14, y + 44), nh = 104;
    if (ny + nh > 738) throw new Error("catalog: the price index has no room for its closing panel");
    doc.rect(M, ny, CW, nh, C.chalk);
    doc.frame(M, ny, CW, nh, C.hair, 0.5);
    draw(doc, up("The next step"), M + 26, ny + 30, S.eyebrow);
    draw(doc, "Build a quote from these pieces", M + 26, ny + 58, { font: F.serif, size: 21, color: C.navy });
    draw(doc, "Add pieces and quantities online, or send the brief. A project lead replies the same business day.", M + 26, ny + 78, S.small);
    tlinkRight("Build a quote online", W - M - 26, ny + 58, { url: ORIGIN + "/products/" });
  }

  /* ----- 6. how a project runs ----- */

  function processPage() {
    page("How a project runs");
    mark("process");
    doc.dest("process", 0);
    doc.bookmark("How a project runs", 0);
    draw(doc, up("From idea to property-ready goods"), M, 86, S.eyebrow);
    draw(doc, "How a project runs", M, 126, { font: F.serif, size: 38, color: C.navy });
    para(doc, "Four steps, one project lead. A piece is briefed, developed with the design studio, made, and delivered on a timeline you can plan an opening or a season around.", M, 148, 330, S.body, 14.8);
    let y = 206;
    const numW = 54, textW = CW - numW - 150;
    STEPS.forEach((s) => {
      doc.line(M, y, W - M, y, C.hair, 0.5);
      draw(doc, s[0], M, y + 37, { font: F.serif, size: 28, color: C.clemText });
      draw(doc, up(s[1]), M + numW, y + 19, S.eyebrow);
      draw(doc, s[2], M + numW, y + 40, { font: F.serif, size: 19, color: C.navy });
      const end = para(doc, s[3], M + numW, y + 58, textW, S.small, 12);
      draw(doc, up("Timeline"), W - M - 126, y + 19, S.label);
      para(doc, s[5].charAt(0).toUpperCase() + s[5].slice(1), W - M - 126, y + 33, 126, st(S.small, { color: C.navy }), 11.6);
      y = Math.max(end + 4, y + 82);
    });
    doc.line(M, y, W - M, y, C.hair, 0.5);

    // logo methods, from the pieces themselves
    y += 18;
    draw(doc, up("Logo methods"), M, y, S.eyebrow);
    y += 8;
    const methods = [
      ["Screen print", "Canvas totes are screen-printed. Canvas totes may be embroidered on request."],
      ["Printed leather tag", "The Atelier Hand-Woven Vegan Leather Tote carries a printed leather logo tag."],
      ["Embroidery", "Hats, slippers and the sleep mask. Thread colors are matched to your artwork."],
      ["Debossing", "Leather goods: the mark is pressed into the surface for a quiet, tactile finish."],
      ["Laser etching", "Bottles, sunglasses, the umbrella handle, the lens cloth and the yoga mat: a permanent mark with no printed layer."],
      ["Print and molding", "Flip-flops: printed footbeds and straps, all-over prints, and a custom-molded sand-print outsole."]
    ];
    const cols = 3;
    const gap = 18;
    const mw = (CW - (cols - 1) * gap) / cols;
    let rowY = y;
    for (let i = 0; i < methods.length; i += cols) {
      const row = methods.slice(i, i + cols);
      let rowBottom = rowY;
      row.forEach(([k, v], j) => {
        const mx = M + j * (mw + gap);
        doc.line(mx, rowY, mx + mw, rowY, C.navy, 0.6);
        draw(doc, k, mx, rowY + 16, { font: F.serifSemi, size: 13.5, color: C.navy });
        const end = para(doc, v, mx, rowY + 28, mw, S.small, 11.4);
        if (end > rowBottom) rowBottom = end;
      });
      rowY = rowBottom + 8;
    }
    if (rowY > 746) throw new Error("catalog: the process page overruns");
  }

  /* ----- 7. collections and bespoke ----- */

  function bespokePage() {
    page("Collections and bespoke");
    mark("bespoke");
    doc.dest("bespoke", 0);
    doc.bookmark("Collections and bespoke", 0);
    draw(doc, up("Curated sets by guest moment"), M, 86, S.eyebrow);
    draw(doc, "Five collections", M, 126, { font: F.serif, size: 38, color: C.navy });
    para(doc, "Each collection gathers catalog pieces around one guest moment, in one colorway. They are a quick way to brief a pool deck, a spa or a pro shop in a single conversation.", M, 148, 340, S.body, 14.8);
    let y = 200;
    COLS.forEach((col) => {
      doc.line(M, y, W - M, y, C.hair, 0.5);
      draw(doc, col.name, M, y + 22, { font: F.serifSemi, size: 15, color: C.navy });
      const names = col.products.map((s) => (PRODS.find((x) => x.slug === s) || {}).name).filter(Boolean).map(bare);
      let end = y + 20.5;
      wrapItems(doc, names, S.small, CW - 132 - 96).forEach((ln) => { draw(doc, ln, M + 132, end, st(S.small, { color: C.navy })); end += 11.8; });
      tlinkRight("See it online", W - M, y + 20.5, { url: ORIGIN + "/collections/" + col.slug + "/" });
      y = Math.max(end + 2, y + 34);
    });
    doc.line(M, y, W - M, y, C.hair, 0.5);

    // bespoke: the navy call-to-action panel of the site
    const by = y + 30, bh = 736 - by;
    if (bh < 250) throw new Error("catalog: the bespoke panel has only " + Math.round(bh) + "pt");
    doc.rect(M, by, CW, bh, C.navy);
    const iw = 196, ix = W - M - iw;
    photo(asset("assets/catalog/bespoke-hospitality-product-design-studio.jpg"), ix, by, iw, bh, { focus: [0.42, 0.5] });
    const tx = M + 34, tw = ix - tx - 30;
    draw(doc, up("The Bespoke Design Studio"), tx, by + 44, st(S.eyebrow, { color: C.onNavySoft }));
    const hs = { font: F.serif, size: 27, color: C.sun };
    let hy = by + 80;
    wrap(doc, "The catalog is a starting point, not a limit.", hs, tw).forEach((ln) => { draw(doc, ln, tx, hy, hs); hy += 30; });
    hy = para(doc, "Find a bag you like and picture it differently: new dimensions, another handle, a lining in the color of the suite. Or arrive with a sketch, a reference image, or simply an idea. Every concept is developed with materials, production feasibility and quantities in mind.", tx, hy - 6, tw, st(S.body, { color: C.onNavySoft }), 14.8);
    tlink("Start a bespoke project", tx, Math.min(hy + 14, by + bh - 30), { url: ORIGIN + "/bespoke/" }, C.sun);
  }

  /* ----- 8. back cover ----- */

  function contact() {
    page(null, { bare: true, bg: C.navy, noRibbon: true });
    mark("contact");
    doc.dest("contact", 0);
    doc.bookmark("Talk to a project lead", 0);
    doc.circle(W / 2, 150, 33, C.sun);
    doc.image(asset("assets/icons/icon-512.png"), W / 2 - 31, 119, 62, 62);
    draw(doc, up("The design studio"), W / 2, 240, st(S.eyebrow, { color: C.onNavySoft, align: "center" }));
    draw(doc, "Talk to a project lead.", W / 2, 292, { font: F.serif, size: 44, color: C.sun, align: "center" });
    const lede = st(S.body, { size: 10.6, color: C.onNavySoft, align: "center" });
    wrap(doc, "Tell us about the property and the moment you have in mind. A project lead replies the same business day with a direction, the questions that shape it, and what it would take to make.", lede, 372).forEach((ln, i) => draw(doc, ln, W / 2, 324 + i * 16.4, lede));
    doc.rect(W / 2 - 24, 392, 48, 1, C.clem);

    const rows = [["Email", EMAIL, "mailto:" + EMAIL], ["Telephone", PHONE, PHONE_HREF], ["Web", SITE, ORIGIN + "/"], ["Address", STREET + ", " + CITY, null]];
    let y = 438;
    rows.forEach(([k, v, href]) => {
      draw(doc, up(k), W / 2, y, st(S.label, { color: C.onNavySoft, align: "center" }));
      const vs = { font: F.serif, size: 19, color: C.sun, align: "center", lnum: true };
      const w = draw(doc, v, W / 2, y + 23, vs);
      if (href) doc.link(W / 2 - w / 2 - 6, y + 6, w + 12, 24, { url: href });
      y += 60;
    });
    const bx = W / 2 - 118, bw = 236, bby = 694, bh = 34;
    doc.rect(bx, bby, bw, bh, C.clem);
    draw(doc, up("Build a quote online"), W / 2, bby + 20.6, { font: F.regular, size: 7.6, tracking: 1.7, color: hex("#0A1020"), align: "center" });
    doc.link(bx, bby, bw, bh, { url: ORIGIN + "/products/" });
    draw(doc, up("© " + date.getUTCFullYear() + " HL Supply LLC  ·  Prices current as of " + edition), W / 2, 760, st(S.label, { color: C.onNavySoft, align: "center" }));
  }

  cover();
  welcome();
  contents();
  CATS.forEach((c, i) => chapter(c, i + 1));
  priceIndex();
  processPage();
  bespokePage();
  contact();
  return { doc, pages };
}

function build(data) {
  const first = compose(data, null);
  const second = compose(data, first.pages);
  for (const k of Object.keys(first.pages)) if (first.pages[k] !== second.pages[k]) throw new Error("catalog: page numbers moved between passes at " + k);
  return second.doc.render();
}

module.exports = { build, compose, PDF_FILE };
