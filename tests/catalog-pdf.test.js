// Suite: the product catalog PDF (dist/downloads/hotel-luxury-supply-catalog.pdf).
// The file is read back the way a PDF reader would: cross-reference table, page tree,
// content streams inflated, text decoded through each font's ToUnicode map, link
// annotations, image placements. Then every claim the catalog makes is checked against
// the live data: every piece is there with its name, reference, story, specifications,
// minimum and every quantity tier; the price index and the page numbers agree with the
// pages; every product photograph is embedded untouched at full resolution; the type is
// the site's own, embedded; every link goes somewhere real.
// Also: the font shaper (kerning, ligatures, the long-tailed Q) against frozen values
// taken while it matched fontkit glyph for glyph, and the guards that stop a too-long
// name or description from overprinting.
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { JSDOM } = require("jsdom");
const { ROOT, read, data, harness } = require("./helpers");
const { Font } = require("../scripts/pdf-font");
const catalog = require("../scripts/catalog-pdf");

const t = harness("CATALOG PDF SUITE");
const { CATS, PRODS, COLS } = data();
const SITE = "https://hotelluxurysupply.com";
const money = (n) => "$" + Number(n).toFixed(2);
const qty = (n) => Number(n).toLocaleString("en-US");
const flat = (s) => String(s).replace(/\s+/g, "");
const nodot = (s) => flat(s).replace(/·/g, "");
const bare = (name) => name.replace(/^The /, "");

/* ---------------- a small PDF reader ---------------- */

function readPdf(buf) {
  const s = buf.toString("latin1");
  const start = Number((/startxref\s+(\d+)\s+%%EOF\s*$/.exec(s) || [])[1]);
  const head = /^xref\n0 (\d+)\n/.exec(s.slice(start, start + 32));
  if (!head) throw new Error("no cross-reference table at startxref");
  const count = Number(head[1]), table = start + head[0].length;
  const objects = new Map();
  let offsetsOk = true;
  for (let id = 1; id < count; id++) {
    const off = Number(s.slice(table + id * 20, table + id * 20 + 10));
    const header = id + " 0 obj\n";
    if (s.slice(off, off + header.length) !== header) { offsetsOk = false; continue; }
    const body = off + header.length;
    const endDict = s.indexOf("\nendobj", body), streamAt = s.indexOf("\nstream\n", body);
    if (streamAt > -1 && streamAt < endDict + 1e9 && (s.indexOf("\nendobj", body) > streamAt)) {
      const dict = s.slice(body, streamAt);
      const len = Number((/\/Length (\d+)/.exec(dict) || [])[1]);
      const raw = buf.subarray(streamAt + 8, streamAt + 8 + len);
      objects.set(id, { dict, raw, get data() { return /\/FlateDecode/.test(dict) ? zlib.inflateSync(raw) : raw; } });
    } else objects.set(id, { dict: s.slice(body, endDict), raw: null });
  }
  const trailer = s.slice(s.indexOf("trailer", start));
  const ref = (text, key) => Number((new RegExp("/" + key + " (\\d+) 0 R").exec(text) || [])[1]);
  const root = objects.get(ref(trailer, "Root")), info = objects.get(ref(trailer, "Info"));
  const kids = [...objects.get(ref(root.dict, "Pages")).dict.matchAll(/(\d+) 0 R/g)].map((m) => Number(m[1]));
  const toUnicode = new Map(); // font object id -> Map(glyph id -> text)
  const fontMap = (id) => {
    if (!toUnicode.has(id)) {
      const cmap = objects.get(ref(objects.get(id).dict, "ToUnicode")).data.toString("latin1"), m = new Map();
      for (const row of cmap.matchAll(/<([0-9A-F]{4})> <([0-9A-F]+)>/g)) {
        let text = "";
        for (let i = 0; i < row[2].length; i += 4) text += String.fromCharCode(parseInt(row[2].slice(i, i + 4), 16));
        m.set(parseInt(row[1], 16), text);
      }
      toUnicode.set(id, m);
    }
    return toUnicode.get(id);
  };
  const pages = kids.map((id) => {
    const dict = objects.get(id).dict;
    const fonts = {}, images = {};
    for (const m of (/\/Font << (.*?) >>/.exec(dict) || ["", ""])[1].matchAll(/\/(F\d+) (\d+) 0 R/g)) fonts[m[1]] = Number(m[2]);
    for (const m of (/\/XObject << (.*?) >>/.exec(dict) || ["", ""])[1].matchAll(/\/(Im\d+) (\d+) 0 R/g)) {
      const d = objects.get(Number(m[2])).dict;
      images[m[1]] = { id: Number(m[2]), width: Number(/\/Width (\d+)/.exec(d)[1]), height: Number(/\/Height (\d+)/.exec(d)[1]), jpeg: /\/DCTDecode/.test(d) };
    }
    const content = objects.get(ref(dict, "Contents")).data.toString("latin1");
    const runs = [];
    for (const m of content.matchAll(/BT \/(F\d+) ([\d.]+) Tf ([-\d.]+) Tc [\d. ]+ rg 1 0 0 1 ([-\d.]+) ([-\d.]+) Tm (.*?) ET/g)) {
      const map = fontMap(fonts[m[1]]);
      let text = "", unmapped = 0;
      for (const h of m[6].matchAll(/<([0-9A-F]+)>/g)) for (let i = 0; i < h[1].length; i += 4) { const g = parseInt(h[1].slice(i, i + 4), 16); if (map.has(g)) text += map.get(g); else unmapped++; }
      runs.push({ font: m[1], size: Number(m[2]), x: Number(m[4]), y: Number(m[5]), text, unmapped });
    }
    const placed = [];
    for (const m of content.matchAll(/([\d.]+) 0 0 ([\d.]+) [-\d.]+ [-\d.]+ cm \/(Im\d+) Do/g)) placed.push({ name: m[3], w: Number(m[1]), h: Number(m[2]), image: images[m[3]] });
    const links = [...(/\/Annots \[(.*?)\]/.exec(dict) || ["", ""])[1].matchAll(/(\d+) 0 R/g)].map((m) => {
      const a = objects.get(Number(m[1])).dict;
      const uri = /\/URI \((.*?)\)/.exec(a), dest = /\/Dest \[(\d+) 0 R/.exec(a);
      return { rect: /\/Rect \[([^\]]+)\]/.exec(a)[1].split(" ").map(Number), uri: uri ? uri[1] : null, dest: dest ? kids.indexOf(Number(dest[1])) + 1 : null };
    });
    const box = /\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/.exec(dict);
    return { runs, text: runs.map((r) => r.text).join(" "), placed, links, width: Number(box[1]), height: Number(box[2]) };
  });
  pages.forEach((p) => { p.flat = flat(p.text); });
  return { s, objects, root: root.dict, info: info.dict, kids, pages, offsetsOk, count, fontIds: [...new Set(kids.flatMap((id) => [...objects.get(id).dict.matchAll(/\/F\d+ (\d+) 0 R/g)].map((m) => Number(m[1]))))] };
}

/* ---------------- the built file ---------------- */

const FILE = path.join(ROOT, "dist", "downloads", catalog.PDF_FILE);
if (!fs.existsSync(FILE)) { console.log("FAIL: " + FILE + " is missing; run `node build.js` first"); process.exit(1); }
const buf = fs.readFileSync(FILE);
const pdf = readPdf(buf);
const P = pdf.pages;
const pageWith = (needle) => P.map((p, i) => (p.flat.includes(flat(needle)) ? i + 1 : 0)).filter(Boolean);

/* 1. container */
t.ok(buf.subarray(0, 8).toString("latin1") === "%PDF-1.4" && pdf.offsetsOk && pdf.count > 200, "container: header, and every cross-reference offset lands on its object (" + pdf.count + " entries)");
t.ok(P.length === 3 + CATS.length + CATS.reduce((n, c) => n + Math.ceil(PRODS.filter((p) => p.category === c.slug).length / 2), 0) + 5, "pages: cover, welcome, contents, a chapter opener and two pieces to a page per category, two index pages, process, bespoke, contact (" + P.length + ")");
t.ok(P.every((p) => p.width === 612 && p.height === 792), "every page is US Letter");
t.ok(buf.length < 10 * 1048576, "file stays under 10 MB so it can travel as an attachment (" + (buf.length / 1048576).toFixed(2) + " MB)");
t.ok(/\/Title \(Hotel Luxury Supply: The Collection\. Product Catalog and Price Guide\)/.test(pdf.info) && /\/Author \(Hotel Luxury Supply\)/.test(pdf.info) && /\/Lang \(en-US\)/.test(pdf.root) && /\/DisplayDocTitle true/.test(pdf.root) && /\/Metadata \d+ 0 R/.test(pdf.root), "document carries its title, author, language and XMP metadata");

/* 2. type: the site's two families, embedded, nothing else */
{
  const names = pdf.fontIds.map((id) => (/\/BaseFont \/[A-Z]{6}\+([A-Za-z-]+)/.exec(pdf.objects.get(id).dict) || [])[1]).sort();
  t.ok(names.join() === "CormorantGaramond-Medium,CormorantGaramond-MediumItalic,CormorantGaramond-SemiBold,HankenGrotesk-Light,HankenGrotesk-Medium,HankenGrotesk-Regular", "fonts: Cormorant Garamond 500 / 500 italic / 600 and Hanken Grotesk 300 / 400 / 500, subset-tagged (" + names.join() + ")");
  t.ok(!/Helvetica|Times|Arial|Courier/.test(pdf.s.replace(/stream[\s\S]*?endstream/g, "")), "no system or standard font is referenced");
  const programs = [...pdf.objects.values()].filter((o) => /\/Length1 \d+/.test(o.dict));
  t.ok(programs.length === 6 && programs.every((o) => o.data.readUInt32BE(0) === 0x00010000 && o.data.length === Number(/\/Length1 (\d+)/.exec(o.dict)[1]) && o.data.length < 60000), "six TrueType subsets are embedded, each under 60 KB");
  t.ok(programs.every((o) => { let sum = 0; for (let i = 0; i + 3 < o.data.length; i += 4) sum = (sum + o.data.readUInt32BE(i)) >>> 0; return sum === 0xb1b0afba; }), "every embedded font file checksums to the TrueType magic number");
  t.ok(P.every((p) => p.runs.every((r) => r.unmapped === 0)), "every glyph on every page maps back to its characters (selectable, searchable text)");
  // the one exception is the double prime of the bag dimensions, which the sans does not have
  const serifSmall = P.flatMap((p) => p.runs).filter((r) => ["F1", "F2", "F3"].includes(r.font) && r.size < 12 && r.text !== "″");
  t.ok(serifSmall.length === 0, "the serif is never set under 12pt (16px), as on the site" + (serifSmall[0] ? ": " + serifSmall[0].text : ""));
}

/* 3. every piece, on its page, with everything the site says about it */
const pageOfPiece = {};
for (const p of PRODS) {
  const hits = pageWith("REF. " + p.ref);
  t.ok(hits.length === 1, p.slug + ": appears as a piece on exactly one page (" + hits.join(",") + ")");
  if (hits.length !== 1) continue;
  const n = pageOfPiece[p.slug] = hits[0], pg = P[n - 1], f = pg.flat;
  t.ok(f.includes(flat(p.name)) && f.includes(flat(p.type.toUpperCase())), p.slug + ": name and type");
  t.ok(f.includes(flat(p.description)), p.slug + ": the full description, word for word");
  const spec = (label) => (p.specifications.find((s) => s.label === label) || {}).value;
  t.ok(f.includes(flat("MATERIAL " + spec("Material"))), p.slug + ": material");
  if (!/confirmed/i.test(spec("Dimensions"))) t.ok(f.includes(flat("DIMENSIONS " + spec("Dimensions"))), p.slug + ": dimensions");
  // lists break between items and drop the dot at a line end, so compare without the dots
  t.ok(nodot(f).includes(nodot("FEATURES " + p.features.join(""))) && nodot(f).includes(nodot("CUSTOMIZATION " + p.customization.join(""))), p.slug + ": features and customization");
  const listLines = pg.runs.filter((r) => r.size === 8.4 && /·/.test(r.text));
  t.ok(listLines.every((r) => !/·\s*$/.test(r.text) && !/^\s*·/.test(r.text)), p.slug + ": no list line starts or ends on a hanging dot");
  t.ok(f.includes(flat("Minimum order " + qty(p.moq) + " " + p.unitLabel)), p.slug + ": minimum order");
  const lead = spec("Lead time");
  t.ok(lead && f.includes(flat("Minimum order " + qty(p.moq) + " " + p.unitLabel + "Lead time " + lead.charAt(0).toLowerCase() + lead.slice(1))), p.slug + ": its own lead time, as on its product page (" + lead + ")");
  t.ok(f.includes(flat("USD PER " + (p.unitLabel === "pairs" ? "PAIR" : "UNIT"))), p.slug + ": prices are labelled per " + (p.unitLabel === "pairs" ? "pair" : "unit"));
  // the ladder, in order: quantity then price, the last quantity marked "+"
  const ladder = p.tiers.map((tier, i) => qty(tier.qty) + (i === p.tiers.length - 1 && p.tiers.length > 1 && !p.quoteAboveMax ? "+" : "") + money(tier.price)).join("");
  t.ok(f.includes(flat(ladder)), p.slug + ": every quantity tier with its unit price, in order (" + p.tiers.length + ")");
  if (p.quoteAboveMax) t.ok(f.includes(flat("Above " + qty(p.tiers[p.tiers.length - 1].qty) + ": quoted on request")) && !f.includes("1,000+"), p.slug + ": last tier is closed and the quote-above note is on the piece");
  else if (p.tiers.length > 1) t.ok(f.includes(qty(p.tiers[p.tiers.length - 1].qty) + "+"), p.slug + ": last tier stays open");
  const url = SITE + "/products/" + p.category + "/" + p.slug + "/";
  t.ok(pg.links.filter((l) => l.uri === url).length === 3, p.slug + ": photograph, name and “View online” link to its page on the site");
}
t.ok(new Set(Object.values(pageOfPiece)).size === CATS.reduce((n, c) => n + Math.ceil(PRODS.filter((p) => p.category === c.slug).length / 2), 0), "two pieces share a page, in catalog order");
t.ok(PRODS.every((p, i) => i === 0 || pageOfPiece[p.slug] >= pageOfPiece[PRODS[i - 1].slug]), "pieces run in the order of the site");

/* 4. photographs: every product photo embedded byte for byte, at print resolution */
{
  const jpegs = [...pdf.objects.values()].filter((o) => /\/Subtype \/Image/.test(o.dict) && /\/DCTDecode/.test(o.dict));
  t.ok(jpegs.length === PRODS.length + CATS.length + 3, "one JPEG per product, one per chapter, plus cover, welcome and studio (" + jpegs.length + ")");
  for (const p of PRODS) {
    const file = path.join(ROOT, p.image.replace(/\.webp$/, "-print.jpg"));
    const bytes = fs.existsSync(file) ? fs.readFileSync(file) : null;
    t.ok(bytes && buf.includes(bytes), p.slug + ": its full-resolution photograph is embedded untouched");
    if (!bytes) continue;
    const master = path.join(ROOT, p.image);
    t.ok(fs.statSync(file).mtimeMs >= fs.statSync(master).mtimeMs - 2000, p.slug + ": print photograph is not older than the site photograph (run `npm run images`)");
    const pg = P[pageOfPiece[p.slug] - 1];
    const shot = pg.placed.filter((im) => im.image.jpeg);
    t.ok(shot.length === (PRODS.filter((x) => pageOfPiece[x.slug] === pageOfPiece[p.slug]).length) && shot.every((im) => im.image.width >= 1200 && im.image.width / (im.w / 72) >= 280), p.slug + ": printed at 280 ppi or better (" + shot.map((im) => Math.round(im.image.width / (im.w / 72))).join("/") + ")");
  }
  const lifestyle = P.flatMap((p) => p.placed).filter((im) => im.image.jpeg).map((im) => im.image.width / (im.w / 72));
  t.ok(Math.min(...lifestyle) >= 125, "no photograph anywhere prints under 125 ppi (lowest " + Math.round(Math.min(...lifestyle)) + ")");
  // two different pieces never share a photograph (the Impression flip-flop once carried the Signature's)
  const seen = new Map(); let dup = "";
  for (const p of PRODS) { const h = require("crypto").createHash("sha1").update(fs.readFileSync(path.join(ROOT, p.image))).digest("hex"); if (seen.has(h)) dup = p.slug + " = " + seen.get(h); seen.set(h, p.slug); }
  t.ok(!dup, "every piece has its own photograph" + (dup ? ": " + dup : ""));
}

/* 5. chapters, contents, price index: the numbers they print are the pages they point at */
const chapterPage = {};
CATS.forEach((c, i) => {
  const prods = PRODS.filter((p) => p.category === c.slug);
  const hits = P.map((p, k) => (p.flat.includes("INTHISCHAPTER") && p.flat.includes(flat(String(i + 1).padStart(2, "0") + " " + c.tagline.toUpperCase())) ? k + 1 : 0)).filter(Boolean);
  t.ok(hits.length === 1, c.slug + ": one chapter opener (" + hits.join(",") + ")");
  if (hits.length !== 1) return;
  const n = chapterPage[c.slug] = hits[0], pg = P[n - 1];
  t.ok(pg.flat.includes(flat(c.name)) && pg.flat.includes(flat(c.catalogIntro)), c.slug + ": chapter name and introduction");
  t.ok(pg.flat.includes(flat("PIECES " + prods.length)), c.slug + ": piece count");
  const prices = prods.flatMap((p) => p.tiers.map((x) => x.price));
  t.ok(pg.flat.includes(flat("UNIT PRICES " + money(Math.min(...prices)) + " to " + money(Math.max(...prices)))), c.slug + ": price range of the chapter");
  prods.forEach((p) => {
    const row = p.ref + p.name + "From " + money(p.tiers[0].price) + " at " + qty(p.tiers[0].qty) + " " + p.unitLabel + pageOfPiece[p.slug];
    t.ok(pg.flat.includes(flat(row)), c.slug + " index row: " + p.ref + " with its opening price and page " + pageOfPiece[p.slug]);
    t.ok(pg.links.some((l) => l.dest === pageOfPiece[p.slug]), c.slug + " index row links to page " + pageOfPiece[p.slug]);
  });
  t.ok(pageOfPiece[prods[0].slug] === n + 1, c.slug + ": its pieces start on the next page");
  t.ok(pg.placed.some((im) => im.image.jpeg && im.w > 600), c.slug + ": full-bleed chapter photograph");
});
{
  const pg = P[2];
  t.ok(pg.flat.includes("Contents") && CATS.every((c, i) => pg.flat.includes(flat(String(i + 1).padStart(2, "0") + c.name + c.line + PRODS.filter((p) => p.category === c.slug).length + " PIECES" + chapterPage[c.slug]))), "contents: every category with its piece count and the page its chapter opens on");
  t.ok(CATS.every((c) => pg.links.some((l) => l.dest === chapterPage[c.slug])), "contents: every row links to its chapter");
  const index = pageWith("Price index").filter((n) => n > 3 && P[n - 1].flat.includes("Everypiece,everytier".toUpperCase()));
  t.ok(index.length === 1 && pg.flat.includes(flat("Price index Every piece and every quantity tier on two pages" + index[0])), "contents: the price index page number is right (" + index[0] + ")");
  const two = P[index[0] - 1].flat + P[index[0]].flat;
  t.ok(P[index[0]].flat.includes(flat("PRICE INDEX, CONTINUED")) && !P[index[0] + 1].flat.includes(flat("PRICE INDEX, CONTINUED")), "price index runs exactly two pages, as the contents say");
  for (const p of PRODS) {
    const row = p.ref + bare(p.name) + p.tiers.map((x) => qty(x.qty) + money(x.price)).join("");
    t.ok(two.includes(flat(row)), "price index: " + p.ref + " lists every tier");
  }
  t.ok([P[index[0] - 1], P[index[0]]].flatMap((p) => p.links).filter((l) => l.dest).length >= PRODS.length + CATS.length, "price index: every row links to its piece, every heading to its chapter");
  const other = [["How a project runs", "FROM IDEA TO PROPERTY-READY GOODS"], ["Collections and bespoke", "CURATED SETS BY GUEST MOMENT"], ["Talk to a project lead", "THE DESIGN STUDIO"]];
  other.forEach(([name, mark]) => {
    const n = P.findIndex((p, k) => k > 2 && p.flat.includes(flat(mark))) + 1;
    t.ok(n > 0 && new RegExp(flat(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[^0-9]*" + n + "(?![0-9])").test(pg.flat), "contents: “" + name + "” is on the page it says (" + n + ")");
  });
}

/* 6. the pages around the collection */
{
  const cover = P[0];
  const edition = new Date().toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).toUpperCase();
  t.ok(cover.flat.includes("TheCollection") && cover.flat.includes(flat("PRODUCT CATALOG & PRICE GUIDE")) && cover.flat.includes(flat(PRODS.length + " PIECES · " + CATS.length + " CATEGORIES")) && (cover.flat.includes(flat(edition)) || /[A-Z]+20\d\d/.test(cover.flat)), "cover: title, what it is, the count and the edition month");
  const welcome = P[1];
  t.ok(welcome.flat.includes(flat("We don’t simply put hotel names on products. We help hotels create products worthy of carrying their names.")), "welcome: the essence line");
  t.ok(welcome.runs.some((r) => r.font === "F3" && r.text === "your"), "welcome: the headline keeps its one italic word");
  const steps = (() => { const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { runScripts: "outside-only", url: "https://test.local/" }); ["js/routes.js", "js/pages.js"].forEach((f) => dom.window.eval(read(f))); return dom.window.HL_PAGES.__steps.map((s) => s.slice()); })();
  const make = steps.find((s) => s[1] === "Make");
  t.ok(welcome.flat.includes(flat("Final pricing")) && welcome.flat.includes(flat("Shipping and any applicable duties are quoted separately with your quote.")), "welcome: pricing is preliminary and shipping is separate");
  t.ok(make && /\d+ to \d+ days/.test(make[3]) && welcome.flat.includes(flat("Lead time " + make[3])), "welcome: the lead time is the sentence of the site's process page, word for word");
  const process = P.find((p) => p.flat.includes(flat("FROM IDEA TO PROPERTY-READY GOODS")));
  t.ok(steps.length === 4 && steps.every((s) => process.flat.includes(flat(s[0] + " " + s[1].toUpperCase() + " " + s[2] + " " + s[3]))), "process: the four steps are the ones on the site, word for word");
  const bespoke = P.find((p) => p.flat.includes(flat("CURATED SETS BY GUEST MOMENT")));
  t.ok(COLS.every((c) => nodot(bespoke.flat).includes(nodot(c.name + c.products.map((s) => bare(PRODS.find((p) => p.slug === s).name)).join(""))) && bespoke.links.some((l) => l.uri === SITE + "/collections/" + c.slug + "/")), "collections: each with its pieces and a link to its page");
  t.ok(bespoke.links.some((l) => l.uri === SITE + "/bespoke/"), "bespoke panel links to the Bespoke Design Studio");
  const back = P[P.length - 1];
  t.ok(back.flat.includes("info@hotelluxurysupply.com") && back.flat.includes(flat("+1 (302) 203-9882")) && back.flat.includes(flat("24a Trolley Sq. Unit #4143, Wilmington, DE 19806")), "back cover: email, telephone and address");
  t.ok(back.links.some((l) => l.uri === "mailto:info@hotelluxurysupply.com") && back.links.some((l) => l.uri === "tel:+13022039882") && back.links.some((l) => l.uri === SITE + "/products/"), "back cover: mail, telephone and quote links");
  const lastAcc = P[pageOfPiece[PRODS[PRODS.length - 1].slug] - 1];
  if (PRODS.filter((p) => p.category === PRODS[PRODS.length - 1].category).length % 2) t.ok(lastAcc.flat.includes(flat("Need a piece the catalog does not hold yet?")), "a chapter that ends on one piece closes with the bespoke panel, not a blank half page");
}

/* 7. links, bookmarks, language */
{
  const links = P.flatMap((p) => p.links);
  const uris = links.filter((l) => l.uri).map((l) => l.uri);
  t.ok(uris.length > 130 && uris.every((u) => u.startsWith(SITE + "/") || u === "mailto:info@hotelluxurysupply.com" || u === "tel:+13022039882"), "every web link points at hotelluxurysupply.com (" + uris.length + " links)");
  const dist = path.join(ROOT, "dist");
  const broken = [...new Set(uris.filter((u) => u.startsWith(SITE)))].filter((u) => { const p = u.slice(SITE.length).split("?")[0]; return !fs.existsSync(path.join(dist, p, "index.html")); });
  t.ok(broken.length === 0, "every web link resolves to a built page" + (broken.length ? ": " + broken.join(", ") : ""));
  t.ok(links.filter((l) => l.dest !== null).every((l) => l.dest >= 1 && l.dest <= P.length), "every in-document link lands on a real page");
  t.ok(links.every((l) => l.rect[0] >= 0 && l.rect[1] >= 0 && l.rect[2] <= 612 && l.rect[3] <= 792 && l.rect[2] > l.rect[0] && l.rect[3] > l.rect[1]), "every link area lies on its page");
  const outline = [...pdf.objects.values()].filter((o) => /\/Title /.test(o.dict) && /\/Parent \d+ 0 R/.test(o.dict) && /\/Dest \[/.test(o.dict));
  t.ok(outline.length === 3 + CATS.length + PRODS.length + 4, "bookmarks: front matter, every chapter, every piece, and the closing pages (" + outline.length + ")");
  const all = P.map((p) => p.text).join("\n");
  t.ok(!/undefined|NaN|\[object|null\b/.test(all), "no placeholder or broken value is printed");
  // "checkout" alone is the hotel's, as in "in the guest's bag after checkout"
  t.ok(!/Buy Now|Add to Cart|Proceed to Checkout|Payment|\bswag\b|\bmerch\b|\bon sale\b|discount/i.test(all), "quote language only: no cart, payment, sale or discount wording");
  t.ok(!/atelier/i.test(all.replace(/The Atelier Woven Leather Tote|Atelier Woven Leather Tote|The Atelier is/g, "")), "the retired word appears only in the catalog name of the woven tote");
  t.ok(!/\b\d+\s*(to|[–-])\s*\d+\s+weeks?\b/i.test(all), "no blanket lead time in weeks");
  t.ok(!/Four Seasons|Relais|Conrad|Montage|Loews|The Ned|Coupa/i.test(all), "no client names");
  t.ok(/Request a quote/.test(all) === false, "every piece is priced; nothing falls back to a quote placeholder");
}

/* 8. the shaper: frozen against the values it produced while it matched fontkit on 11,000 strings per font */
{
  const FROZEN = {"CormorantGaramond-Medium":{"Quantity Pricing":[16,6647],"The Signature Solid Tote":[23,9716],"office affluent":[11,5451],"AVATAR Toyota":[13,6732],"From $14.99 at 200 units":[24,9462],"1,000 2,500 5,000+":[18,6877],"lnum 1234567890":[10,4593]},"CormorantGaramond-SemiBold":{"Quantity Pricing":[16,6652],"The Signature Solid Tote":[23,9766],"office affluent":[11,5475],"AVATAR Toyota":[13,6756],"From $14.99 at 200 units":[24,9489],"1,000 2,500 5,000+":[18,6877],"lnum 1234567890":[10,4596]},"CormorantGaramond-MediumItalic":{"Quantity Pricing":[16,6087],"The Signature Solid Tote":[23,8741],"office affluent":[11,4823],"AVATAR Toyota":[13,5950],"From $14.99 at 200 units":[24,8740],"1,000 2,500 5,000+":[18,6457],"lnum 1234567890":[10,4197]},"HankenGrotesk-Light":{"Quantity Pricing":[16,6949],"The Signature Solid Tote":[24,10657],"office affluent":[11,5880],"AVATAR Toyota":[13,6582],"From $14.99 at 200 units":[24,10996],"1,000 2,500 5,000+":[18,8520],"lnum 1234567890":[10,5600]},"HankenGrotesk-Regular":{"Quantity Pricing":[16,7099],"The Signature Solid Tote":[24,10810],"office affluent":[11,6020],"AVATAR Toyota":[13,6674],"From $14.99 at 200 units":[24,11094],"1,000 2,500 5,000+":[18,8520],"lnum 1234567890":[10,5600]},"HankenGrotesk-Medium":{"Quantity Pricing":[16,7173],"The Signature Solid Tote":[24,10873],"office affluent":[11,6083],"AVATAR Toyota":[13,6727],"From $14.99 at 200 units":[24,11138],"1,000 2,500 5,000+":[18,8520],"lnum 1234567890":[10,5600]}};
  for (const name of Object.keys(FROZEN)) {
    const font = new Font(path.join(ROOT, "scripts", "fonts", name + ".ttf"));
    const bad = Object.entries(FROZEN[name]).filter(([text, [glyphs, width]]) => { const s = /^lnum /.test(text) ? font.shape(text.slice(5), { lnum: true }) : font.shape(text); return s.glyphs.length !== glyphs || s.width !== width; }).map(([text]) => text);
    t.ok(bad.length === 0, name + ": glyph counts and kerned widths match the frozen shaping" + (bad.length ? " (" + bad.join("; ") + ")" : ""));
    t.ok(font.unitsPerEm === 1000 && font.name === name, name + ": metrics read from the file");
  }
  const serif = new Font(path.join(ROOT, "scripts", "fonts", "CormorantGaramond-Medium.ttf"));
  const sans = new Font(path.join(ROOT, "scripts", "fonts", "HankenGrotesk-Light.ttf"));
  t.ok(serif.shape("Quote").glyphs[0].g !== serif.cmap.get(81) && serif.shape("Quote").glyphs[0].t === "Q", "serif: the long-tailed Q is used before a lowercase letter and still reads as Q");
  t.ok(serif.shape("office").glyphs.map((g) => g.t).join("|") === "o|ffi|c|e" && serif.shape("The").glyphs.length === 2, "serif: ffi and Th are set as ligatures that copy back as their letters");
  t.ok(serif.shape("AV").width < serif.adv[serif.cmap.get(65)] + serif.adv[serif.cmap.get(86)], "serif: A and V are kerned together");
  t.ok(new Set("0123456789".split("").map((d) => sans.adv[sans.cmap.get(d.charCodeAt(0))])).size === 1, "sans: figures are tabular, so price columns align");
  t.ok(!sans.has(0x2033) && serif.has(0x2033), "the double prime of the bag dimensions comes from the serif (the sans has none)");
  let threw = false; try { sans.shape("16″"); } catch (e) { threw = /no glyph/.test(e.message); }
  t.ok(threw, "a character a font cannot set stops the build instead of printing a blank");
}

/* 9. the guards: copy that does not fit fails the build instead of overprinting */
{
  const steps = [["I", "Begin", "Choose a direction", "Text.", "Roles.", "day one"]];
  const clone = (p, patch) => Object.assign({}, p, patch);
  const attempt = (prods) => { try { catalog.build({ CATS, PRODS: prods, COLS, STEPS: steps, root: ROOT }); return ""; } catch (e) { return e.message; } };
  t.ok(attempt(PRODS) === "", "the live data fits every box");
  t.ok(/name of signature-tote needs more than two lines/.test(attempt(PRODS.map((p) => (p.slug === "signature-tote" ? clone(p, { name: "The Signature Solid Tote With A Name That Runs Far Beyond Two Lines Of The Column" }) : p)))), "a name that needs three lines stops the build");
  t.ok(/description of signature-tote runs/.test(attempt(PRODS.map((p) => (p.slug === "signature-tote" ? clone(p, { description: (p.description + " ").repeat(3) }) : p)))), "a description longer than its photograph stops the build");
  t.ok(/features of signature-tote needs more than two lines/.test(attempt(PRODS.map((p) => (p.slug === "signature-tote" ? clone(p, { features: ["One long feature after another", "and another long feature after that", "and a third long feature to finish", "and a fourth"] }) : p)))), "specifications that need three lines stop the build");
  t.ok(/missing image/.test(attempt(PRODS.map((p) => (p.slug === "signature-tote" ? clone(p, { image: "assets/catalog/not-a-real-photo.webp" }) : p)))), "a piece whose print photograph is missing stops the build");
  // a piece with no published price prints the same fallback as the site
  const unpriced = PRODS.map((p) => (p.slug === "zenith-yoga-mat" ? clone(p, { tiers: [{ qty: 100, price: null }] }) : p));
  const out = readPdf(catalog.build({ CATS, PRODS: unpriced, COLS, STEPS: steps, root: ROOT }));
  const mat = out.pages.find((p) => p.flat.includes(flat("REF. A-007")));
  t.ok(mat && mat.flat.includes(flat("Request a quote")) && !/\$--/.test(mat.text), "a piece without a published price says “Request a quote”, never a dollar placeholder");
}

t.done();
