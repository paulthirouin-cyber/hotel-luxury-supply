// Customer reviews on product pages (data/reviews.json, scripts/reviews.js).
// 1. The committed data file is empty, and the normal build has no review markup anywhere.
// 2. Validation rejects malformed entries with a message naming the entry and the problem.
// 3. A fixture build (tests/fixtures/reviews, HL_REVIEWS_FILE) renders the visible section
//    and adds matching review + aggregateRating to that product's JSON-LD only; every
//    other page stays byte-identical to the normal build.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { JSDOM } = require("jsdom");
const { ROOT, harness, data } = require("./helpers");
const reviews = require("../scripts/reviews");

const t = harness("REVIEWS SUITE");
const DIST = path.join(ROOT, "dist");
const FIX_OUT = "dist-reviewstest";
const FIX = path.join(ROOT, "tests", "fixtures", "reviews", "atelier.json");
const FIXTURE_PAGE = "products/bags/atelier-woven-tote/index.html";

function walk(dir, base) {
  base = base || dir;
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out = out.concat(walk(p, base));
    else out.push(path.relative(base, p));
  }
  return out.sort();
}

function ldBlocks(html) {
  const doc = new JSDOM(html).window.document;
  return [...doc.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent);
}

function expectThrow(fn, needle, label) {
  try { fn(); t.ok(false, label + " (no error thrown)"); }
  catch (e) { t.ok(String(e.message).includes(needle), label + (String(e.message).includes(needle) ? "" : " — got: " + e.message)); }
}

(async () => {
  const d = data();
  const PRODS = d.PRODS;
  const PARKED = new Set(d.ALL_CATS.filter((c) => c.comingSoon).map((c) => c.slug)
    .concat(d.ALL_PRODS.filter((p) => !PRODS.includes(p)).map((p) => p.slug)));

  /* ---------- 1. shipped data is empty; normal build has no reviews ---------- */
  const shipped = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "reviews.json"), "utf8"));
  t.ok(Array.isArray(shipped.reviews) && shipped.reviews.length === 0, "data/reviews.json ships with zero reviews");
  const loaded = reviews.load(PRODS, PARKED);
  t.ok(loaded.count === 0 && loaded.byProduct.size === 0, "loader reads the shipped file: 0 reviews");
  let marked = [];
  for (const rel of walk(DIST).filter((f) => f.endsWith(".html"))) {
    const html = fs.readFileSync(path.join(DIST, rel), "utf8");
    if (/pd__reviews|pd-reviews-css|"review"|"aggregateRating"/.test(html)) marked.push(rel);
  }
  t.ok(marked.length === 0, "normal build: no reviews section, CSS or review JSON-LD on any page" + (marked.length ? " — " + marked.join(", ") : ""));
  t.ok(!fs.existsSync(path.join(DIST, "data")), "data/ is not copied into dist/");

  /* ---------- 2. validation ---------- */
  const ok = { product: "atelier-woven-tote", credit: "TEST FIXTURE — role, property, region", date: "2026-11-12", text: "TEST FIXTURE text", rating: 5 };
  const v = (d) => reviews.validate(d, PRODS, PARKED);
  t.ok(v({ reviews: [ok] }).length === 0, "a well-formed entry passes validation");
  t.ok(v({ reviews: [] }).length === 0, "an empty reviews array passes validation");
  t.ok(v({ reviews: [{ ...ok, rating: 0 }] }).some((e) => /reviews\[0\] "rating"/.test(e)), "rating 0 is rejected");
  t.ok(v({ reviews: [{ ...ok, rating: 6 }] }).some((e) => /reviews\[0\] "rating"/.test(e)), "rating 6 is rejected");
  t.ok(v({ reviews: [{ ...ok, rating: 4.5 }] }).some((e) => /"rating" must be a whole number/.test(e)), "rating 4.5 is rejected");
  t.ok(v({ reviews: [{ ...ok, rating: "5" }] }).some((e) => /"rating"/.test(e)), 'rating "5" (string) is rejected');
  t.ok(v({ reviews: [{ ...ok, product: "no-such-product" }] }).some((e) => /reviews\[0\] unknown product "no-such-product"/.test(e)), "unknown product is rejected");
  const parkedSlug = [...PARKED].find((s) => PRODS.every((p) => p.slug !== s) && /^[a-z-]+$/.test(s));
  if (parkedSlug && /bowl|bandana|leash|toy|pouch/.test(parkedSlug)) {
    t.ok(v({ reviews: [{ ...ok, product: parkedSlug }] }).some((e) => e.includes("parked")), "parked product (" + parkedSlug + ") is rejected");
  }
  const { rating, ...noRating } = ok;
  t.ok(v({ reviews: [noRating] }).some((e) => /reviews\[0\] is missing "rating"/.test(e)), "missing rating is rejected");
  const { text, ...noText } = ok;
  t.ok(v({ reviews: [noText] }).some((e) => /is missing "text"/.test(e)), "missing text is rejected");
  t.ok(v({ reviews: [{ ...ok, text: "   " }] }).some((e) => /"text" must be/.test(e)), "blank text is rejected");
  t.ok(v({ reviews: [{ ...ok, credit: "" }] }).some((e) => /"credit" must be/.test(e)), "empty credit is rejected");
  t.ok(v({ reviews: [{ ...ok, credit: "x".repeat(100) }] }).some((e) => /shorter than 100/.test(e)), "credit of 100 characters is rejected");
  t.ok(v({ reviews: [{ ...ok, date: "12/11/2026" }] }).some((e) => /"date" must be/.test(e)), "non-ISO date is rejected");
  t.ok(v({ reviews: [{ ...ok, date: "2026-02-30" }] }).some((e) => /"date" must be/.test(e)), "impossible date 2026-02-30 is rejected");
  t.ok(v({ reviews: [{ ...ok, reveiwer: "x" }] }).some((e) => /unknown field "reveiwer"/.test(e)), "unknown field is rejected");
  t.ok(v([]).some((e) => /root must be an object/.test(e)), "array root is rejected");
  t.ok(v({ reviews: {} }).some((e) => /"reviews" must be an array/.test(e)), "non-array reviews is rejected");
  t.ok(v({ reviews: [ok, { ...ok, rating: 9 }] }).some((e) => /reviews\[1\] "rating"/.test(e)), "error names the offending entry index");

  // build-level: a bad file fails the build before the output directory is touched
  const tmpBad = path.join(ROOT, "tests", "fixtures", "reviews", ".bad-tmp.json");
  fs.writeFileSync(tmpBad, JSON.stringify({ reviews: [{ ...ok, rating: 7 }] }));
  const sentinel = path.join(ROOT, "dist-reviewsbad", "sentinel.txt");
  fs.mkdirSync(path.dirname(sentinel), { recursive: true });
  fs.writeFileSync(sentinel, "keep");
  try {
    let failed = false, msg = "";
    try { execFileSync(process.execPath, ["build.js", "--out", "dist-reviewsbad"], { cwd: ROOT, env: { ...process.env, HL_REVIEWS_FILE: path.relative(ROOT, tmpBad) }, stdio: "pipe" }); }
    catch (e) { failed = true; msg = (e.stderr || "").toString(); }
    t.ok(failed && /Reviews file .* is invalid/.test(msg) && /reviews\[0\] "rating"/.test(msg), "bad reviews file fails the build with a clear message");
    t.ok(fs.existsSync(sentinel), "failed build left the existing output directory untouched");
  } finally {
    fs.rmSync(tmpBad, { force: true });
    fs.rmSync(path.join(ROOT, "dist-reviewsbad"), { recursive: true, force: true });
  }

  /* ---------- 3. fixture build ---------- */
  const fixture = JSON.parse(fs.readFileSync(FIX, "utf8"));
  t.ok(fixture.reviews.length === 3 && fixture.reviews.every((r) => /TEST FIXTURE/.test(r.credit) && /TEST FIXTURE/.test(r.text)), "fixture holds 3 entries, all labelled TEST FIXTURE, under tests/");
  try {
    execFileSync(process.execPath, ["build.js", "--out", FIX_OUT], { cwd: ROOT, env: { ...process.env, HL_REVIEWS_FILE: path.relative(ROOT, FIX) }, stdio: "pipe" });
  } catch (e) {
    t.ok(false, "fixture build failed: " + (e.stderr ? e.stderr.toString().slice(-800) : e.message));
    return t.done();
  }
  const outDir = path.join(ROOT, FIX_OUT);
  const base = walk(DIST), fx = walk(outDir);
  t.ok(base.join("\n") === fx.join("\n"), "fixture build emits the same file list as the normal build");
  const changed = base.filter((rel) => !fs.readFileSync(path.join(DIST, rel)).equals(fs.readFileSync(path.join(outDir, rel))));
  const noise = ["build-manifest.json", "downloads/hotel-luxury-supply-catalog.pdf"]; // build clock: builtAt, PDF CreationDate/ID
  const unexpected = changed.filter((rel) => rel !== FIXTURE_PAGE && !noise.includes(rel));
  t.ok(changed.includes(FIXTURE_PAGE), "fixture build: the Atelier page changed");
  t.ok(unexpected.length === 0, "fixture build: no other page changed" + (unexpected.length ? " — " + unexpected.join(", ") : ""));

  const html = fs.readFileSync(path.join(outDir, FIXTURE_PAGE), "utf8");
  const doc = new JSDOM(html).window.document;
  const section = doc.querySelector("#productDetail .pd__reviews");
  t.ok(!!section, "visible reviews section rendered inside the product detail");
  t.ok(section && section.nextElementSibling && section.nextElementSibling.classList.contains("pd__related"), "reviews section sits directly before related products");
  t.ok(!!doc.getElementById("pd-reviews-css"), "reviews CSS emitted on the fixture page");
  const items = section ? [...section.querySelectorAll(".pd__review")] : [];
  t.ok(items.length === 3, "three reviews listed");
  const dates = items.map((li) => li.querySelector("time").getAttribute("datetime"));
  t.ok(dates.join() === "2026-11-12,2026-10-03,2026-09-21", "reviews newest first (" + dates.join() + ")");
  const summary = section && section.querySelector(".pd__reviews-summary").textContent.replace(/\s+/g, " ").trim();
  t.ok(summary === "4.7 out of 5 · 3 reviews", "summary shows average 4.7 of 5 and 3 reviews (got: " + summary + ")");
  t.ok(items[0] && items[0].querySelector("time").textContent === "November 12, 2026", "date shown as November 12, 2026");
  t.ok(items[2] && items[2].querySelectorAll(".pd__review-text p").length === 2, "blank line in text becomes a second paragraph");
  t.ok(items[2] && items[2].textContent.includes("<angle brackets> & an ampersand"), "HTML-special characters shown literally");
  t.ok(!/<angle/.test(items[2] ? items[2].innerHTML : ""), "HTML-special characters escaped in markup");
  t.ok(doc.querySelectorAll("h1").length === 1, "still one H1");

  const blocks = ldBlocks(html);
  t.ok(blocks.length === 1, "exactly one JSON-LD block");
  const graph = JSON.parse(blocks[0])["@graph"];
  const product = graph.find((n) => n["@type"] === "Product");
  t.ok(!!product, "Product node present");
  t.ok(product && Array.isArray(product.review) && product.review.length === 3, "Product.review has 3 reviews");
  const agg = product && product.aggregateRating;
  t.ok(agg && agg["@type"] === "AggregateRating" && agg.ratingValue === 4.7 && agg.bestRating === 5 && agg.worstRating === 1 && agg.reviewCount === 3 && agg.ratingCount === 3,
    "aggregateRating: ratingValue 4.7, bestRating 5, worstRating 1, reviewCount 3, ratingCount 3");
  const sorted = fixture.reviews.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  product.review.forEach((r, i) => {
    const src = sorted[i];
    t.ok(r["@type"] === "Review" && r.author && r.author["@type"] === "Organization" && r.author.name === src.credit, "review[" + i + "] author Organization = visible credit");
    t.ok(r.datePublished === src.date, "review[" + i + "] datePublished = " + src.date);
    t.ok(r.reviewBody === src.text.trim(), "review[" + i + "] reviewBody = fixture text");
    t.ok(r.reviewRating && r.reviewRating.ratingValue === src.rating && r.reviewRating.bestRating === 5, "review[" + i + "] reviewRating " + src.rating + "/5");
    const li = items[i];
    t.ok(li && li.querySelector(".pd__review-credit").textContent.replace(/\s+/g, " ").includes(r.author.name), "review[" + i + "] credit visible on the page");
    t.ok(li && li.querySelector(".pd__review-rating").textContent === "Rated " + r.reviewRating.ratingValue + " out of 5", "review[" + i + "] rating visible on the page");
    const visText = li ? [...li.querySelectorAll(".pd__review-text p")].map((p) => p.textContent).join("\n\n") : "";
    t.ok(visText === r.reviewBody, "review[" + i + "] visible text = reviewBody");
  });
  const mean = sorted.reduce((a, r) => a + r.rating, 0) / sorted.length;
  t.ok(Math.abs(mean - agg.ratingValue) < 0.05 && summary.startsWith(String(agg.ratingValue)), "visible average equals aggregateRating.ratingValue");
  t.ok(!/<[a-z\/!]/i.test(blocks[0].replace(/\\u003c/g, "")), "no raw '<' inside JSON-LD");
  const org = graph.find((n) => n["@type"] === "Organization");
  t.ok(org && !("review" in org) && !("aggregateRating" in org), "Organization schema has no review or aggregateRating");
  t.ok(product && product.offers && product.offers["@type"] === "AggregateOffer", "existing offers kept");

  // every other product page: no reviews
  const others = walk(outDir).filter((f) => /^products\/[^/]+\/[^/]+\/index\.html$/.test(f) && f !== FIXTURE_PAGE);
  const leaked = others.filter((f) => /pd__reviews|pd-reviews-css|"review"|"aggregateRating"/.test(fs.readFileSync(path.join(outDir, f), "utf8")));
  t.ok(others.length === 38 && leaked.length === 0, "fixture build: the other " + others.length + " product pages have no reviews" + (leaked.length ? " — " + leaked.join(", ") : ""));

  // axe on the fixture page
  try {
    const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://hotelluxurysupply.com/products/bags/atelier-woven-tote/" });
    dom.window.HTMLCanvasElement.prototype.getContext = function () {
      return { measureText(text) { return { width: String(text || "").length * 8 }; }, fillRect() {}, getImageData() { return { data: [] }; } };
    };
    dom.window.eval(require("axe-core").source);
    const results = await dom.window.axe.run(dom.window.document, { resultTypes: ["violations"], rules: { "color-contrast": { enabled: false } } });
    t.ok(results.violations.length === 0, "fixture page axe clean" + (results.violations.length ? ": " + results.violations.map((x) => x.id).join(", ") : ""));
  } catch (e) {
    t.warn("axe skipped: " + e.message);
  }
  fs.rmSync(outDir, { recursive: true, force: true });
})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
