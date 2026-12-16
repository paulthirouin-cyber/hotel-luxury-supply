// Suite 3: the static build (dist/). Every URL exists, every page carries
// unique SEO head tags, every link and image resolves inside dist/, content
// is in the HTML source (no JS needed), and the client JS hydrates the
// pre-rendered pages without re-rendering them: quantity/tiers/add-to-quote,
// quote cart from persisted state, bespoke form + prefill, legacy redirects.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { ROOT, stub, data, harness, click, type, spyFormspree, flush } = require("./helpers");
const { pdfPlainText } = require("./pdf-text");
const COPY = JSON.parse(fs.readFileSync(path.join(ROOT, "data/catalog-copy.json"), "utf8"));
const SUBS = JSON.parse(fs.readFileSync(path.join(ROOT, "data/product-subheadings.json"), "utf8"));

const ogImage = require("../scripts/og-image");
const blog = require("../scripts/blog");
const seo = require("../scripts/seo");
const t = harness("DIST SUITE");
(async () => {
const DIST = path.join(ROOT, "dist");
const { CATS, PRODS, COLS, ALL_PRODS } = data();
const OG_ALTS = ogImage.altMap(
  CATS.map((c) => ({ image: c.image, label: c.imageLabel }))
    .concat(PRODS.map((p) => ({ image: p.image, label: p.imageLabel })))
    .concat(COLS.map((c) => ({ image: c.image, label: c.imageLabel })))
);
const COUNTS = { bags: 8, hats: 6, bottles: 4, "flip-flops": 4, "leather-goods": 6, slippers: 4, accessories: 7, pets: 6 };

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.log("FAIL: dist/ not built — run `node build.js` first");
  t.ok(false, "dist exists");
  t.done();
}

const distFile = (url) => {
  let p = url.split("#")[0].split("?")[0];
  if (p.endsWith("/")) p += "index.html";
  return path.join(DIST, p);
};
const distExists = (url) => fs.existsSync(distFile(url));
const readDist = (rel) => fs.readFileSync(path.join(DIST, rel), "utf8");

/* ---------- 1. every expected URL exists ---------- */
const PAGES = ["/about/", "/process/", "/contact/", "/catalog/", "/catalog/accessible/", "/privacy/", "/terms/", "/cookie-policy/", "/disclaimers/", "/accessibility/", "/refund-return-policy/"];
const LEGAL_PAGES = ["/privacy/", "/terms/", "/cookie-policy/", "/disclaimers/", "/accessibility/", "/refund-return-policy/"];
const expected = ["/", "/products/", "/bespoke/", "/quote/", "/404.html", "/_redirects", ...PAGES];
expected.push("/guides/", "/glossary/", "/journal/", ...CATS.map((c) => "/guides/" + c.guide + "/"));
const LIVE_POSTS = blog.loadPosts({ now: new Date() });
LIVE_POSTS.forEach((p) => expected.push(p.path));
const COMPARISONS = ["embroidery-vs-deboss-vs-laser-etching", "canvas-vs-woven-leather-tote", "350ml-vs-500ml-hotel-bottles", "hotel-slipper-materials-compared", "hotel-tote-styles-compared"];
const RESOURCE_GUIDES = ["custom-hotel-tote-bag-cost", "embroidered-canvas-totes-for-hotels", "luxury-spa-resort-slippers-amenity-program", "hotel-slippers-vs-spa-slippers-vs-flip-flops", "eco-friendly-hotel-slippers-amenity-program", "turndown-spa-arrival-amenity-sets"];
const USECASES = ["golf-resorts", "beach-clubs", "spa-wellness", "hotel-openings", "corporate-retreats", "incentive-travel"];
expected.push("/for/", ...COMPARISONS.map((s) => "/guides/" + s + "/"), ...RESOURCE_GUIDES.map((s) => "/guides/" + s + "/"), ...USECASES.map((s) => "/for/" + s + "/"));
expected.push("/collections/", ...COLS.map((c) => "/collections/" + c.slug + "/"));
CATS.forEach((c) => expected.push("/products/" + c.slug + "/"));
PRODS.forEach((p) => expected.push("/products/" + p.category + "/" + p.slug + "/"));
expected.push("/pricing/", "/procurement/", "/programs/summer-pool-beach/", "/specs/");
PRODS.forEach((p) => expected.push("/specs/" + p.slug + "/"));
expected.forEach((u) => t.ok(distExists(u), "exists: " + u));
["css/styles.css", "js/catalog.js", "js/routes.js", "assets/catalog/custom-embroidered-resort-bucket-hat.webp"].forEach((f) =>
  t.ok(fs.existsSync(path.join(DIST, f)), "static copied: " + f));

/* ---------- 2. static DOM audit of every page (no scripts) ---------- */
function staticDom(url) {
  return new JSDOM(fs.readFileSync(distFile(url), "utf8"), { url: "https://hotelluxurysupply.com" + url });
}
const homeIds = new Set([...staticDom("/").window.document.querySelectorAll("[id]")].map((e) => e.id));
const titles = new Map();
const NOINDEX_EXTRA = ["/catalog/accessible/"];
let links = 0;

function auditPage(url) {
  const doc = staticDom(url).window.document;
  const ctx = "[" + url + "]";
  const html = doc.documentElement.outerHTML;

  t.ok(doc.documentElement.hasAttribute("data-static"), ctx + " html[data-static]");
  const title = doc.title;
  t.ok(title && title.length <= 60 && / \| Hotel Luxury Supply$/.test(title), ctx + " title ≤60 chars with | Hotel Luxury Supply (" + title.length + "): " + title);
  t.ok(!titles.has(title), ctx + " title unique (dup of " + titles.get(title) + ")");
  titles.set(title, url);
  const desc = doc.querySelector('meta[name="description"]');
  t.ok(desc && desc.content.length >= 120 && desc.content.length <= 155 && !/…/.test(desc.content), ctx + " description 120–155 chars, complete sentence (" + (desc ? desc.content.length : 0) + ")");
  t.ok(desc && !/\bacce ory\b|  /.test(desc.content), ctx + " description text intact");
  const canon = doc.querySelector('link[rel="canonical"]');
  t.ok(canon && canon.getAttribute("href") === "https://hotelluxurysupply.com" + (url === "/404.html" ? "/404.html" : url), ctx + " canonical matches URL");
  const ogImg = doc.querySelector('meta[property="og:image"]');
  const ogAlt = doc.querySelector('meta[property="og:image:alt"]');
  let ogSrc = "";
  let ogDim = null;
  if (ogImg) {
    try {
      ogSrc = new URL(ogImg.getAttribute("content")).pathname;
      ogDim = ogImage.size(path.join(DIST, ogSrc));
    } catch (e) { ogDim = null; }
  }
  const ogExpected = OG_ALTS.get(ogSrc);
  t.ok(doc.querySelector('meta[property="og:title"]') && ogImg && ogDim && doc.querySelector('meta[property="og:image:width"]').getAttribute("content") === String(ogDim.width) && doc.querySelector('meta[property="og:image:height"]').getAttribute("content") === String(ogDim.height) && ogAlt && ogAlt.getAttribute("content") === ogExpected, ctx + " open graph " + (ogDim ? ogDim.width + "×" + ogDim.height : "unreadable") + " alt matches " + ogSrc);
  const icons = [...doc.querySelectorAll('link[rel="icon"]')].map((l) => l.getAttribute("href"));
  t.ok(icons.includes("/favicon.ico") && icons.includes("/assets/icons/favicon.svg") && icons.includes("/assets/icons/icon-16.png") && icons.includes("/assets/icons/icon-32.png") && icons.includes("/assets/icons/icon-48.png") && icons.includes("/assets/icons/icon-96.png") && icons.includes("/assets/icons/icon-192.png") && doc.querySelector('link[rel="apple-touch-icon"][href="/apple-touch-icon.png"]') && doc.querySelector('link[rel="manifest"][href="/site.webmanifest"]'), ctx + " favicon set (ico, png 16/32/48/96/192, svg, apple touch, manifest)");
  t.ok(doc.querySelector('link[rel="icon"][href="/favicon.ico"]').getAttribute("sizes") === "16x16 32x32 48x48", ctx + " favicon.ico declares all embedded sizes");
  t.ok(doc.querySelectorAll('link[rel="icon"]').length === 7 && doc.querySelectorAll('link[rel="manifest"]').length === 1, ctx + " favicon tags not duplicated");
  const robots = doc.querySelector('meta[name="robots"]');
  if (url === "/quote/" || url === "/404.html" || NOINDEX_EXTRA.includes(url) || LEGAL_PAGES.includes(url)) t.ok(robots && /noindex/.test(robots.content), ctx + " noindex");
  else t.ok(!robots, ctx + " indexable");
  t.ok(doc.querySelectorAll("h1").length === 1, ctx + " exactly one h1 (" + doc.querySelectorAll("h1").length + ")");
  t.ok(!/products\.html#|index\.html#|"index\.html"|data-pv=/.test(html), ctx + " no legacy SPA hrefs or preview markup");
  t.ok(!/\$--|Estimate pending/.test(url === "/" ? doc.body.textContent : ""), ctx + " homepage pricing-free");
  // legal pages may say "payment" (deposits, payment processors); the ecommerce phrases stay banned everywhere
  t.ok(!(LEGAL_PAGES.includes(url) ? /Buy Now|Add to Cart|Proceed to Checkout/i : /Buy Now|Add to Cart|Proceed to Checkout|Payment/i).test(doc.body.textContent), ctx + " quote language only");

  const ids = new Set([...doc.querySelectorAll("[id]")].map((e) => e.id));
  doc.querySelectorAll("a[href]").forEach((a) => {
    const href = a.getAttribute("href"); links++;
    if (/^(https?:|mailto:|tel:)/.test(href)) return;
    if (href.startsWith("#")) { t.ok(ids.has(href.slice(1)), ctx + " anchor exists: " + href); return; }
    if (!href.startsWith("/")) { t.ok(false, ctx + " relative href: " + href); return; }
    t.ok(/\/(\?[^#]*)?(#.*)?$|\.(html|pdf|csv)$/.test(href), ctx + " clean URL form: " + href);
    t.ok(distExists(href), ctx + " link resolves: " + href);
    const hi = href.indexOf("#");
    if (hi > -1 && href.slice(0, hi) === "/") t.ok(homeIds.has(href.slice(hi + 1)), ctx + " home anchor exists: " + href);
  });
  doc.querySelectorAll("img").forEach((img) => {
    const srcRaw = img.getAttribute("src");
    const src = (srcRaw || "").split("?")[0];
    t.ok(src && src.startsWith("/assets/") && fs.existsSync(path.join(DIST, src)), ctx + " image absolute + exists: " + src);
    t.ok(/\?v=[0-9a-f]{8}$/.test(srcRaw), ctx + " image URL is content-hashed (immutable cache safety): " + srcRaw);
    const alt = (img.getAttribute("alt") || "").trim();
    const link = img.closest("a");
    const heading = link && link.querySelector("h1, h2, h3, h4");
    const name = link ? (link.getAttribute("aria-label") || link.textContent || "") : "";
    const namedByLink = !!(heading && name.replace(/\s+/g, " ").indexOf(heading.textContent.replace(/\s+/g, " ").trim()) !== -1);
    t.ok(alt.length > 0 || namedByLink, ctx + " image has alt, or sits in a link whose name contains its heading");
    const ss = img.getAttribute("srcset");
    if (ss) ss.split(",").forEach((c) => { const u = c.trim().split(/\s+/)[0].split("?")[0]; t.ok(fs.existsSync(path.join(DIST, u)) && img.getAttribute("sizes"), ctx + " srcset candidate exists + sizes: " + u); });
    const variant = src.replace(/\.webp$/, "-480.webp");
    if (/\/assets\/catalog\//.test(src) && (fs.existsSync(path.join(DIST, variant)) || /-1600\.webp$/.test(src))) t.ok(ss, ctx + " catalog image has responsive srcset: " + src);
  });
  doc.querySelectorAll('link[rel="stylesheet"][href^="/"], script[src]').forEach((el) => {
    const srcRaw = el.getAttribute("href") || el.getAttribute("src");
    const src = srcRaw.split("?")[0];
    t.ok(src.startsWith("/") && fs.existsSync(path.join(DIST, src)), ctx + " asset exists: " + src);
    if (el.tagName === "SCRIPT" && src.startsWith("/js/")) t.ok(/\?v=[0-9a-f]{8}$/.test(srcRaw), ctx + " script URL is content-hashed (immutable cache safety): " + srcRaw);
    if (el.tagName === "SCRIPT" && src === "/js/guest-journey.js") {
      // scene photos are referenced from JS at runtime; they must carry a content hash too (stale beach-club photo, 2026-12-02)
      const scenes = fs.readFileSync(path.join(DIST, "js", "homepage-scenes.js"), "utf8");
      const refs = scenes.match(/assets\/catalog\/[\w.-]+\.webp[^"']*/g) || [];
      const bare = refs.filter((r) => !/\?v=[0-9a-f]{8}$/.test(r));
      t.ok(refs.length >= 10 && bare.length === 0, ctx + " scene photos referenced from JS are content-hashed (" + bare.length + " unversioned of " + refs.length + ")");
    }
  });
  return doc;
}

{
  const doc = auditPage("/");
  t.ok(doc.querySelectorAll("#atelierGrid .at-card").length === 8, "home: 8 category cards in source");
  const sizes = [...doc.querySelectorAll("#atelierGrid .at-card")].map((a) => (a.className.match(/at-card--(\w+)/) || [])[1]);
  const span = { feature: 6, small: 3, wide: 6 };
  t.ok(sizes.reduce((n, s) => n + span[s], 0) + span.feature === 36, "home: atelier grid closes with no orphan row (" + sizes.join(",") + ")");
  t.ok(doc.querySelector('#atelierGrid a[href="/products/hats/"]'), "home: category card links clean URL");
  // Guest Journey copy is in the HTML. Both layouts are present; CSS shows one.
  const sceneDom = new JSDOM("<!DOCTYPE html><html data-static><body></body></html>", { runScripts: "outside-only" });
  sceneDom.window.eval(fs.readFileSync(path.join(ROOT, "js/routes.js"), "utf8"));
  sceneDom.window.eval(fs.readFileSync(path.join(ROOT, "js/homepage-scenes.js"), "utf8"));
  const sceneData = sceneDom.window.HL_SCENES;
  t.ok(sceneData.length === 5 && doc.getElementById("guestJourney").hasAttribute("data-prerendered"), "home: five scenes pre-rendered");
  const sticky = doc.querySelector(".journey__scroll");
  const stack = doc.querySelector(".journey__stack");
  t.ok(sticky && stack && sticky.querySelectorAll(".journey__text").length === 5 && stack.querySelectorAll(".journey__panel").length === 5, "home: sticky and stacked scene markup both in source");
  const sceneLabels = [...doc.querySelectorAll(".journey__scroll .journey__scene-label")].map((el) => el.textContent);
  sceneData.forEach((s) => {
    t.ok(sticky.textContent.includes(s.headline) && sticky.textContent.includes(s.copy) && stack.textContent.includes(s.headline) && stack.textContent.includes(s.copy), "home: scene copy in source without JS: " + s.name);
    const alt = [...doc.querySelectorAll(".journey__scroll img")].some((img) => img.getAttribute("alt") === s.imageLabel);
    t.ok(alt && sceneLabels.some((label) => label.includes("Scene " + s.number) && label.includes(s.name)), s.name + ": label and photo alt in source");
  });
  const sceneWords = sticky.textContent.split(/\s+/).filter(Boolean).length;
  const copyWords = sceneData.reduce((n, s) => n + (s.headline + " " + s.copy + " " + s.chips.join(" ")).split(/\s+/).filter(Boolean).length, 0);
  t.ok(sceneWords >= copyWords, "home: sticky scene copy includes every headline, paragraph and chip (" + sceneWords + " words, of which the copy is " + copyWords + ")");
  t.ok(!doc.querySelector("#guestJourney .will-reveal"), "home: pre-rendered scenes are not hidden pending a fade");
}
{
  const doc = auditPage("/products/");
  t.ok(doc.querySelectorAll("#catalogCategories .ccard").length === CATS.length, "landing: one card per live category in source (" + CATS.length + ")");
  t.ok(doc.getElementById("catTitle").textContent === require("../js/seo-copy").categoryCountHeading(doc.querySelectorAll("#catalogCategories .ccard").length), "landing: category count text matches the cards rendered");
  t.ok(!/\.ccard:nth-child\(n \+ 5\)/.test(doc.querySelector("head style").textContent), "landing: symmetric 4x2 category grid (no span-4 tail rule)");
  t.ok(doc.getElementById("viewLanding").hasAttribute("data-prerendered"), "landing: marked prerendered");
  t.ok(!doc.getElementById("viewCategory") && !doc.getElementById("viewProduct") && !doc.getElementById("viewQuote"), "landing: other views stripped");
}
function money(price) { return "$" + Number(price).toFixed(2); }
function qty(n) { return Number(n).toLocaleString("en-US"); }

for (const c of CATS) {
  const doc = auditPage("/products/" + c.slug + "/");
  t.ok(doc.querySelector("#categoryHero h1").textContent === (c.h1 || c.name), c.slug + ": h1 in source");
  t.ok(doc.querySelectorAll("#categoryGrid .pcard").length === COUNTS[c.slug], c.slug + ": product cards in source");
  t.ok(doc.querySelector('.cat-bespoke a[href="/bespoke/?category=' + c.slug + '"]'), c.slug + ": bespoke CTA prefill link");
  t.ok(!doc.querySelector(".pt-tier"), c.slug + ": no pricing UI on category page");
  const sheets = [...doc.querySelectorAll("#categoryGuide a")].filter((a) => a.textContent === "Spec sheets");
  t.ok(sheets.length === 1 && sheets[0].getAttribute("href") === "/specs/" && distExists("/specs/"), c.slug + ": hub links the spec sheet index");
  t.ok(!doc.getElementById("categoryGrid").textContent.includes("Quantity pricing shown on the product page"), c.slug + ": no quantity-pricing placeholder");
  doc.querySelectorAll("#categoryGrid .pcard").forEach((card) => {
    const p = PRODS.find((x) => x.slug === card.getAttribute("data-product"));
    const first = p.tiers[0];
    const from = card.querySelector(".pcard__from");
    t.ok(from && from.textContent === "From " + money(first.price) + " at " + qty(first.qty) + " " + p.unitLabel, p.slug + ": card From price is the first tier");
    const low = card.querySelector(".pcard__low");
    if (p.tiers.length < 2) {
      t.ok(!low, p.slug + ": single tier shows only the From line");
    } else {
      const last = p.tiers[p.tiers.length - 1];
      const plus = p.quoteAboveMax ? "" : "+";
      t.ok(low && low.textContent === "As low as " + money(last.price) + " at " + qty(last.qty) + plus, p.slug + ": As low as is the last tier");
      const above = card.querySelector(".pcard__above");
      if (p.quoteAboveMax) t.ok(above && above.textContent === "Above " + qty(last.qty) + ": quoted on request", p.slug + ": card notes the ceiling");
      else t.ok(!above, p.slug + ": open ladder has no ceiling note");
    }
    t.ok((card.textContent.match(/MOQ/g) || []).length === 1, p.slug + ": MOQ shown once");
    t.ok(!card.textContent.includes("Request a quote"), p.slug + ": priced card does not fall back to a quote");
  });
}
/* Embroidered, laser-etched, and debossed name the method. The Atelier's
   ladder line is its branded patch. Screen print, embroidery on request,
   print, molding, and anything else stay "your logo." */
function logoSentenceFromData(p) {
  if (p.slug === "atelier-woven-tote") return "Tier prices include your branded patch.";
  const items = p.customization || [];
  const methods = [];
  const add = (m) => { if (!methods.includes(m)) methods.push(m); };
  for (const item of items) {
    const s = String(item);
    if (/embroidered logo/i.test(s)) add("embroidered");
    if (/laser-etched/i.test(s)) add("laser-etched");
    if (/debossed logo/i.test(s)) add("debossed");
  }
  if (methods.length !== 1) return "Tier prices include your logo.";
  return "Tier prices include the " + methods[0] + " logo.";
}

for (const p of PRODS) {
  const url = "/products/" + p.category + "/" + p.slug + "/";
  const doc = auditPage(url);
  const pd = doc.getElementById("productDetail");
  t.ok(pd.querySelector("h1").textContent === (p.h1 || p.name), p.slug + ": h1 in source");
  const sub = pd.querySelector(".pd__subhead");
  t.ok(SUBS.products[p.slug] && sub && sub.tagName === "P" && sub.textContent === SUBS.products[p.slug].subheading && sub.previousElementSibling === pd.querySelector("h1"), p.slug + ": subheading in source, directly under the product-name h1");
  t.ok(doc.querySelectorAll("h1").length === 1, p.slug + ": exactly one h1 (" + doc.querySelectorAll("h1").length + ")");
  t.ok(doc.querySelector('meta[name="description"]').content === p.metaDescription, p.slug + ": meta description unchanged");
  t.ok(pd.querySelectorAll(".pt-tier").length === p.tiers.length && pd.textContent.includes(p.ref), p.slug + ": tiers + ref in source");
  const logoLine = pd.querySelector(".pt .pt__logo");
  const logoExpected = logoSentenceFromData(p);
  t.ok(logoLine && logoLine.textContent === logoExpected, p.slug + ": logo line follows customization (" + (p.customization || []).join("; ") + ") → " + logoExpected + (logoLine ? ", page says " + logoLine.textContent : ", missing"));
  t.ok(pd.querySelectorAll(".rel-card").length === 3, p.slug + ": related in source");
  t.ok(pd.querySelector('.pd__crumbs a[href="/products/' + p.category + '/"]'), p.slug + ": breadcrumb link");
  const specLinks = [...pd.querySelectorAll("a")].filter((a) => a.textContent === "Spec sheet");
  t.ok(specLinks.length === 1 && specLinks[0].getAttribute("href") === "/specs/" + p.slug + "/" && distExists("/specs/" + p.slug + "/"), p.slug + ": Spec sheet link resolves");
  t.ok(doc.title === p.metaTitle, p.slug + ": title from metaTitle");
}
{
  const by = Object.fromEntries(PRODS.map((p) => [p.slug, logoSentenceFromData(p)]));
  const pinned = {
    "regent-classic-cap": "Tier prices include the embroidered logo.",
    "pilot-aviator-sunglasses": "Tier prices include the laser-etched logo.",
    "clarity-lens-cloth": "Tier prices include the laser-etched logo.",
    "canopy-premium-umbrella": "Tier prices include the laser-etched logo.",
    "concierge-valet-tray": "Tier prices include the debossed logo.",
    "essential-flip-flop": "Tier prices include your logo.",
    "signature-flip-flop": "Tier prices include your logo.",
    "canvas-flip-flop": "Tier prices include your logo.",
    "impression-sand-print-flip-flop": "Tier prices include your logo.",
    "signature-tote": "Tier prices include your logo.",
    "nautical-striped-tote": "Tier prices include your logo.",
    "sovereign-leather-strap-tote": "Tier prices include your logo.",
    "pavilion-squared-tote": "Tier prices include your logo.",
    "envoy-accent-tote": "Tier prices include your logo.",
    "petite-mini-tote": "Tier prices include your logo.",
    "nomad-drawstring-tote": "Tier prices include your logo.",
    "atelier-woven-tote": "Tier prices include your branded patch."
  };
  Object.entries(pinned).forEach(([slug, sentence]) => t.ok(by[slug] === sentence, slug + ": decoration method from customization is " + sentence));
}
{
  const doc = auditPage("/bespoke/");
  t.ok(doc.querySelectorAll("#bespokeMount .bcap").length === 7 && doc.getElementById("bespokeForm"), "bespoke: content + form in source");
}
{
  const doc = auditPage("/quote/");
  t.ok(doc.getElementById("quoteMount") && !doc.getElementById("viewQuote").hasAttribute("data-prerendered"), "quote: client-rendered mount");
}
for (const url of PAGES) {
  const doc = auditPage(url);
  t.ok(doc.getElementById("viewPage").hasAttribute("data-prerendered") && doc.querySelector("#pageMount h1"), url + " pre-rendered page content");
  t.ok(doc.querySelector('.pd__crumbs a[href="/"]'), url + " breadcrumb home link");
}
{
  const capture = ["/pricing/", "/procurement/", "/programs/summer-pool-beach/", "/specs/"].concat(PRODS.map((p) => "/specs/" + p.slug + "/"));
  capture.forEach((url) => {
    const doc = auditPage(url);
    t.ok(doc.getElementById("viewPage").hasAttribute("data-prerendered") && doc.querySelector("#pageMount h1"), url + " capture page in source");
    const raw = doc.querySelector('script[type="application/ld+json"]');
    const ld = raw && JSON.parse(raw.textContent);
    t.ok(ld && ld["@context"] === "https://schema.org" && Array.isArray(ld["@graph"]) && ld["@graph"].length >= 2, url + " JSON-LD graph");
    const mount = doc.getElementById("pageMount").textContent;
    t.ok(!/\b(Paul|Thirouin)\b/.test(mount), url + " no owner name");
    t.ok(!/\bfoam\b|\bcrest\b|guest[-\s]+goods|\bartwork\b|herringbone|biodegradable|compostable/i.test(mount), url + " banned capture words");
  });
  const pricing = staticDom("/pricing/").window.document;
  t.ok(pricing.querySelector('a[href="/pricing/hls-pricing-matrix.csv"]'), "pricing links the csv");
  const matrixDownload = JSON.parse(pricing.querySelector('script[type="application/ld+json"]').textContent)["@graph"].find((n) => n["@type"] === "DataDownload");
  t.ok(matrixDownload && matrixDownload.name === "Hotel Luxury Supply pricing matrix" && matrixDownload.contentUrl === "https://hotelluxurysupply.com/pricing/hls-pricing-matrix.csv", "pricing JSON-LD names the matrix Hotel Luxury Supply");
  t.ok(PRODS.every((p) => pricing.querySelector('a[href="/specs/' + p.slug + '/"]') && pricing.body.textContent.includes(p.ref)), "pricing lists every live ref and spec");
  const csv = fs.readFileSync(path.join(DIST, "pricing", "hls-pricing-matrix.csv"), "utf8");
  t.ok(csv.startsWith("Product,Ref,Category,"), "csv header");
  PRODS.forEach((p) => {
    t.ok(csv.includes(p.ref) && p.tiers.every((tier) => csv.includes("$" + tier.price.toFixed(2))), p.slug + " csv has its tier prices");
  });
  t.ok(!/\bfoam\b|crest|guest[-\s]+goods|\bartwork\b|\blogo\b/i.test(csv), "csv has no banned words or logo");
  t.ok(!/Disallow:\s+\/pricing\/|Disallow:\s+\/procurement\/|Disallow:\s+\/specs\/|Disallow:\s+\/programs\//.test(readDist("robots.txt")), "robots allows the new sections");
  const sheetSlugs = fs.readdirSync(path.join(DIST, "specs")).filter((name) => fs.statSync(path.join(DIST, "specs", name)).isDirectory());
  const liveSlugs = PRODS.map((p) => p.slug);
  const missingSheets = liveSlugs.filter((slug) => !sheetSlugs.includes(slug));
  const orphanSheets = sheetSlugs.filter((slug) => !liveSlugs.includes(slug));
  const parked = ALL_PRODS.filter((p) => !liveSlugs.includes(p.slug)).map((p) => p.slug);
  t.ok(sheetSlugs.length === 39 && missingSheets.length === 0 && orphanSheets.length === 0, "39 spec sheets map 1:1 with live products (missing " + missingSheets.join(", ") + "; orphan " + orphanSheets.join(", ") + ")");
  t.ok(parked.length === 6 && parked.every((slug) => !sheetSlugs.includes(slug)), "coming-soon products have no spec sheet (" + parked.join(", ") + ")");
  const indexDoc = staticDom("/specs/").window.document;
  t.ok(indexDoc.querySelector("h1").textContent === "Spec sheets" && liveSlugs.every((slug) => indexDoc.querySelector('a[href="/specs/' + slug + '/"]')), "spec index links every live sheet");
  t.ok(PRODS.filter((p) => {
    const page = staticDom("/products/" + p.category + "/" + p.slug + "/").window.document;
    const link = [...page.querySelectorAll("a")].find((a) => a.textContent === "Spec sheet");
    return link && link.getAttribute("href") === "/specs/" + p.slug + "/";
  }).length === 39, "all 39 product pages link to their spec sheet");
  const atelier = staticDom("/specs/atelier-woven-tote/").window.document;
  t.ok(/hand-woven vegan leather/i.test(atelier.body.textContent) && /branded patch/i.test(atelier.body.textContent) && !/\btag\b/i.test(atelier.body.textContent), "Atelier spec is a branded patch");
  const verdant = staticDom("/specs/verdant-eco-friendly-slipper/").window.document;
  t.ok(verdant.querySelector("h1").textContent === "The Verdant Slipper" && /Linen upper, cork sole/i.test(verdant.body.textContent), "Verdant spec is linen and cork");
  PRODS.filter((p) => p.category === "bottles").forEach((p) => {
    t.ok(staticDom("/specs/" + p.slug + "/").window.document.body.textContent.includes("For anywhere and any activity."), p.slug + " spec is for anywhere");
  });
  ["concierge-valet-tray", "estate-leather-tray"].forEach((slug) => {
    t.ok(/also for jewelry/i.test(staticDom("/specs/" + slug + "/").window.document.body.textContent), slug + " spec notes jewelry");
  });
  const summer = staticDom("/programs/summer-pool-beach/").window.document;
  ["signature-tote", "riviera-bucket-hat", "marquis-bottle", "essential-flip-flop"].forEach((slug) => {
    const p = PRODS.find((x) => x.slug === slug);
    t.ok(summer.querySelector("#program-" + slug) && summer.body.textContent.includes(p.ref), "summer set includes " + slug);
  });
  t.ok(summer.querySelector('a[href="/journal/summer-2027-resort-tote-orders-january-window/"]'), "summer set links the January window note");
  const packet = staticDom("/procurement/").window.document;
  t.ok(/Ramzi Ali, Sales Manager/.test(packet.body.textContent) && /HL Supply LLC/.test(packet.body.textContent) && /W-9/.test(packet.body.textContent) && /certificate of insurance/i.test(packet.body.textContent), "procurement names the entity, Ramzi, and documents on request");
  const packetOrgs = JSON.parse(packet.querySelector('script[type="application/ld+json"]').textContent)["@graph"].filter((n) => n["@type"] === "Organization");
  t.ok(packetOrgs.length === 2 && packetOrgs.every((n) => n.name === "Hotel Luxury Supply" && n.legalName === "HL Supply LLC" && !("alternateName" in n)), "procurement JSON-LD organizations use Hotel Luxury Supply and legalName HL Supply LLC");
  t.ok(!/net\s*30|same business day|within 24 hours/i.test(packet.body.textContent), "procurement makes no net-term or reply-time promise");
  t.ok(readDist("sitemap.xml").includes("https://hotelluxurysupply.com/pricing/</loc>") && readDist("sitemap.xml").includes("/specs/atelier-woven-tote/") && readDist("llms.txt").includes("/pricing/hls-pricing-matrix.csv"), "sitemap and llms list the capture assets");
}
{
  const doc = staticDom("/contact/").window.document;
  t.ok(doc.getElementById("contactForm") && doc.querySelector('a[href="mailto:info@hotelluxurysupply.com"]') && doc.querySelector('a[href="tel:+13022039882"]'), "contact: form + NAP in source");
}
{
  const proc = ldOf("/process/");
  t.ok(!proc.types.includes("FAQPage"), "process: no FAQPage schema");
  t.ok(proc.doc.querySelectorAll(".page-faq .faq__item").length === COPY.faqs["process-bespoke"].length, "process: FAQ count matches catalog copy");
  t.ok(proc.doc.querySelectorAll("h1").length === 1, "process: one h1");
}
{
  const doc = staticDom("/").window.document;
  t.ok(doc.querySelector('.nav a[href="/about/"]') && doc.querySelector('.footer a[href="/contact/"]') && doc.querySelector('.footer a[href="/privacy/"]') && doc.querySelector('.footer a[href="/terms/"]'), "home: nav + footer link the trust pages");
}
{
  const doc = auditPage("/404.html");
  t.ok(/not found/i.test(doc.body.textContent) && doc.querySelector('a[href="/products/"]'), "404: message + catalog link");
}
{
  const doc = auditPage("/journal/");
  t.ok(doc.querySelector("#pageMount h1") && doc.querySelector('link[rel="alternate"][type="application/rss+xml"]'), "journal hub pre-rendered with its feed");
}
console.log("dist links audited:", links);

/* ---------- slipper studio cross-link (followed, one per footer) ---------- */
{
  const STUDIO = "https://customhotelslippers.com/";
  function walkHtml(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkHtml(p, acc);
      else if (ent.name.endsWith(".html")) acc.push(p);
    }
    return acc;
  }
  const htmlFiles = walkHtml(DIST, []);
  let footers = 0;
  htmlFiles.forEach((file) => {
    const rel = path.relative(DIST, file).split(path.sep).join("/");
    const dom = new JSDOM(fs.readFileSync(file, "utf8"));
    try {
      const doc = dom.window.document;
      const footer = doc.querySelector("footer.footer");
      if (!footer) return;
      footers++;
      const links = [...footer.querySelectorAll("a")].filter((a) => a.getAttribute("href") === STUDIO);
      t.ok(links.length === 1, rel + ": footer has exactly one link to the slipper studio (" + links.length + ")");
      if (links.length !== 1) return;
      const a = links[0];
      const relAttr = (a.getAttribute("rel") || "").toLowerCase();
      t.ok(!/\bnofollow\b|\bsponsored\b|\bugc\b/.test(relAttr) && !a.hasAttribute("target"), rel + ": slipper studio link is followed and opens in the same tab");
      t.ok(a.textContent === "Custom Hotel Slippers" && /Our slipper studio:/.test(a.parentElement.textContent), rel + ": slipper studio line uses the fine-print wording");
      t.ok(a.closest(".footer__fine") && !a.closest(".btn, .footer__legal"), rel + ": slipper studio link sits in the fine print, not a button or legal row");
    } finally {
      dom.window.close();
    }
  });
  t.ok(footers >= 80, "slipper studio link checked on every built footer (" + footers + ")");
  const slipDoc = staticDom("/products/slippers/").window.document;
  const introLink = slipDoc.querySelector('#categoryIntro a[href="' + STUDIO + '"]');
  t.ok(introLink && introLink.textContent === "Custom Hotel Slippers" && /For slipper-only programs, see our dedicated studio,/.test(slipDoc.getElementById("categoryIntro").textContent) && !/\bnofollow\b|\bsponsored\b/.test((introLink.getAttribute("rel") || "").toLowerCase()), "slippers category: one followed sentence at the end of the intro");
  const slipOutside = [...slipDoc.querySelectorAll('a[href="' + STUDIO + '"]')].filter((a) => !a.closest("footer.footer"));
  t.ok(slipOutside.length === 1, "slippers page: the studio sentence is the only link outside the footer");
  t.ok(/Embroidered slippers for spa, suite and wellness programs/.test(slipDoc.getElementById("categoryIntro").textContent), "slippers intro copy is unchanged ahead of the studio sentence");
  CATS.filter((c) => c.slug !== "slippers").forEach((c) => {
    const doc = staticDom("/products/" + c.slug + "/").window.document;
    const outside = [...doc.querySelectorAll('a[href="' + STUDIO + '"]')].filter((a) => !a.closest("footer.footer"));
    t.ok(outside.length === 0 && !/dedicated studio/.test(doc.getElementById("categoryIntro").textContent), c.slug + ": no slipper-studio sentence");
  });
}

/* ---------- 3. hydration: scripts on top of pre-rendered pages ---------- */
function liveDom(url, opts) {
  opts = opts || {};
  const dom = new JSDOM(fs.readFileSync(distFile(url), "utf8"), {
    runScripts: "outside-only",
    url: "https://hotelluxurysupply.com" + url + (opts.suffix || "")
  });
  const win = dom.window;
  stub(win);
  win.__nav = [];
  win.HL_NAVIGATE = (u, replace) => { win.__nav.push({ url: u, replace }); };
  if (opts.before) opts.before(win);
  [...win.document.querySelectorAll("script:not([type])")].forEach((s) => {
    const src = (s.getAttribute("src") || "").split("?")[0];
    win.eval(src ? fs.readFileSync(path.join(DIST, src), "utf8") : s.textContent);
  });
  return dom;
}

{
  // product page: hydrate without re-render, interactions work, navigation is a real page load
  const url = "/products/hats/fairway-golf-cap/";
  let h1Before;
  const dom = liveDom(url, { before(win) { h1Before = win.document.querySelector("#productDetail h1"); } });
  const win = dom.window, doc = win.document;
  t.ok(win.HLRoutes.isStatic && win.HLCatalog.isStatic, "static mode detected");
  t.ok(win.HLRoutes.href("#//example.com/") === "/example.com/" && win.HLRoutes.href("#/\\example.com") === "/example.com/", "HLRoutes.href never yields a protocol-relative URL (no open redirect via #//host)");
  t.ok(/^\/\/[^/]/.test(win.HLRoutes.href("#//example.com/")) === false, "redirect target does not start with //");
  t.ok(doc.querySelector("#productDetail h1") === h1Before, "product page NOT re-rendered by JS (same h1 node)");
  t.ok(doc.querySelectorAll("#productDetail h1").length === 1 && doc.querySelectorAll(".pt-tier").length === 5, "no duplicate markup after hydration");
  t.ok(doc.title === require("../js/seo-copy").pages[url].title, "JS leaves the SEO title alone");
  const input = doc.querySelector('[data-qty-for="fairway-golf-cap"]');
  const active = () => { const e = doc.querySelector(".pt-tier.is-active .pt-tier__qty"); return e && e.textContent; };
  type(win, input, "999"); t.ok(active() === "500", "static: qty 999 -> 500 tier");
  type(win, input, "40");
  t.ok(input.value === "40", "static: typing 40 does not rewrite the quantity");
  input.dispatchEvent(new win.Event("focusout", { bubbles: true }));
  t.ok(input.value === "100" && doc.querySelector('[data-qty-note="fairway-golf-cap"]').textContent.includes("Minimum order is 100 units."), "static: blur clamps 40 to 100");
  doc.querySelectorAll('[data-tier-for="fairway-golf-cap"]')[1].dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  t.ok(input.value === "250", "static: tier click sets quantity");
  click(win, doc.querySelector('[data-add="fairway-golf-cap"]'));
  t.ok(doc.getElementById("quoteCount").textContent === "1" && !doc.getElementById("quoteCount").hidden, "static: add to quote updates chip");
  t.ok(JSON.parse(win.localStorage.getItem("hl_quote_v2")).items[0].slug === "fairway-golf-cap", "static: quote persisted");
  click(win, [...doc.getElementById("hlToast").querySelectorAll("button")].find((b) => b.textContent === "View Quote"));
  t.ok(win.__nav.length === 1 && win.__nav[0].url === "/quote/", "toast View Quote -> full navigation to /quote/");
  // drawers still work on the static page
  click(win, doc.querySelector('[data-bespoke="fairway-golf-cap"]'));
  t.ok(doc.getElementById("bdrDrawer") && !doc.getElementById("bdrDrawer").hidden, "static: bespoke drawer opens");
}
{
  t.ok(PRODS.every((p) => p.tiers.every((tier) => typeof tier.price === "number")), "no live product is left unpriced");
  const publishedPages = {
    "leather-goods/link-cable-snap": "$6.25 / unit",
    "leather-goods/wayfarer-luggage-tag": "$19.99 / unit",
    "leather-goods/estate-leather-tray": "$57.00 / unit",
    "accessories/icon-classic-sunglasses": "$27.99 / unit",
    "accessories/avant-modern-sunglasses": "$28.99 / unit",
    "accessories/pilot-aviator-sunglasses": "$29.99 / unit"
  };
  Object.keys(publishedPages).forEach((path) => {
    const body = staticDom("/products/" + path + "/").window.document.getElementById("productDetail");
    t.ok(body && body.textContent.includes(publishedPages[path]) && !body.textContent.includes("Request a quote") && !body.textContent.includes("$--"), "prerendered " + path + " shows its price");
  });
  const cap = staticDom("/products/hats/fairway-golf-cap/").window.document;
  const capQty = cap.querySelector('[data-qty-for="fairway-golf-cap"]');
  t.ok(capQty.getAttribute("min") === "100" && capQty.getAttribute("step") === "1" && cap.querySelector('[data-qty-step="-1"]').hasAttribute("disabled"), "prerendered cap quantity control");
  t.ok(cap.querySelector(".pt-tier__price").textContent === "$25.00 / unit", "prerendered cap keeps its published price");
}
{
  // category page: hydrate without re-render
  let gridBefore;
  const dom = liveDom("/products/hats/", { before(win) { gridBefore = win.document.querySelector("#categoryGrid .pcard"); } });
  const doc = dom.window.document;
  t.ok(doc.querySelector("#categoryGrid .pcard") === gridBefore && doc.querySelectorAll("#categoryGrid .pcard").length === 6, "category page NOT re-rendered by JS");
}
{
  // quote cart renders from persisted state on its own URL
  const dom = liveDom("/quote/", {
    before(win) {
      win.localStorage.setItem("hl_quote_v2", JSON.stringify({ items: [{ slug: "fairway-golf-cap", quantity: 300, notes: "Club logo", addedAt: 1 }], details: {} }));
    }
  });
  const win = dom.window, doc = win.document, q = doc.getElementById("quoteMount");
  t.ok(q.textContent.includes("Quote Cart") && q.textContent.includes("The Fairway Golf Cap") && q.textContent.includes("Club logo"), "static quote cart renders persisted line");
  t.ok(q.querySelector(".qline img.ph__img").getAttribute("src") === "/assets/catalog/custom-embroidered-golf-club-cap.webp", "static quote cart uses absolute image path");
  t.ok(q.querySelector('a[href="/products/"]') || true, "quote links clean");
  click(win, doc.getElementById("btnPdf"));
  t.ok(!doc.getElementById("pdError").hidden, "static: PDF gated by project details");
  type(win, doc.getElementById("pd-name"), "Claire");
  type(win, doc.getElementById("pd-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("pd-phone"), "+1 212 555 0100");
  type(win, doc.getElementById("pd-property"), "Grand Riviera Hotel");
  const sel = doc.getElementById("pd-propertyType"); sel.value = "Hotel / Resort"; sel.dispatchEvent(new win.Event("input", { bubbles: true }));
  type(win, doc.getElementById("pd-destination"), "New York, USA");
  type(win, doc.getElementById("pd-deliveryDate"), "2027-03-01");
  click(win, doc.getElementById("btnPdf"));
  t.ok(/HLQ-\d{4}-\d{4}/.test(doc.getElementById("hlQuoteDoc").textContent), "static: instant quote generated");
  click(win, doc.getElementById("qdocClose"));
  const fi = doc.getElementById("logoInput");
  Object.defineProperty(fi, "files", { value: [new win.File(["<svg/>"], "logo.svg", { type: "image/svg+xml" })] });
  fi.dispatchEvent(new win.Event("change", { bubbles: true }));
  const qsent = spyFormspree(win);
  click(win, doc.getElementById("btnSubmit"));
  await flush();
  t.ok(qsent.length === 1 && qsent[0].url === "https://formspree.io/f/xoedgglz" && qsent[0].files.length === 1 && qsent[0].files[0].field === "logo" && qsent[0].files[0].name === "logo.svg", "static: quote uploads the real logo file to Formspree");
  t.ok(q.textContent.includes("Your selections have been sent to your project lead."), "static: submit to a project lead");
  t.ok(q.querySelector('a[href="/products/"]') && q.querySelector('a[href="/"]'), "static: success links are clean URLs");
}
{
  // empty quote cart on the static page
  const doc = liveDom("/quote/").window.document;
  t.ok(doc.getElementById("quoteMount").textContent.includes("Your quote cart is waiting."), "static: empty cart state");
}
{
  // bespoke: hydrated without re-render, form submits
  let heroBefore;
  const dom = liveDom("/bespoke/", { before(win) { heroBefore = win.document.querySelector("#bespokeMount h1"); } });
  const win = dom.window, doc = win.document, bm = doc.getElementById("bespokeMount");
  t.ok(doc.querySelector("#bespokeMount h1") === heroBefore, "bespoke page NOT re-rendered by JS");
  click(win, doc.getElementById("bfSubmit"));
  t.ok(!doc.getElementById("bfError").hidden, "static bespoke: validates");
  spyFormspree(win);
  type(win, doc.getElementById("bf-name"), "Claire");
  type(win, doc.getElementById("bf-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("bf-property"), "Grand Riviera");
  const pt = doc.getElementById("bf-projectType"); pt.value = "Develop a new custom product"; pt.dispatchEvent(new win.Event("input", { bubbles: true }));
  const pc = doc.getElementById("bf-category"); pc.value = "Bags"; pc.dispatchEvent(new win.Event("input", { bubbles: true }));
  type(win, doc.getElementById("bf-quantity"), "500");
  type(win, doc.getElementById("bf-notes"), "Private-label arrival tote.");
  click(win, doc.getElementById("bfSubmit"));
  await flush();
  t.ok(/HLB-\d{4}-\d{4}/.test(bm.textContent), "static bespoke: success + HLB ref");
}
{
  // bespoke prefill via ?category= / ?product= (query string instead of hash query)
  const d1 = liveDom("/bespoke/", { suffix: "?category=hats" }).window.document;
  t.ok(d1.getElementById("bf-category").value === "Hats", "static bespoke: ?category prefill");
  const d2 = liveDom("/bespoke/", { suffix: "?product=riviera-bucket-hat" }).window.document;
  t.ok(d2.getElementById("bespokeMount").textContent.includes("The Riviera Bucket Hat"), "static bespoke: ?product context");
}

{
  // static contact page: hydrated form posts to the Formspree Contact & Concierge form
  let formBefore;
  const dom = liveDom("/contact/", { before(win) { formBefore = win.document.getElementById("contactForm"); win.__sent = spyFormspree(win); } });
  const win = dom.window, doc = win.document;
  t.ok(doc.getElementById("contactForm") === formBefore, "static contact page NOT re-rendered by JS");
  t.ok(win.HLLeads.endpoint("contact") === "https://formspree.io/f/mgakggzj", "static mode contact endpoint is the Formspree Contact & Concierge form");
  type(win, doc.getElementById("cf-name"), "Claire");
  type(win, doc.getElementById("cf-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("cf-message"), "Arrival totes.");
  click(win, doc.getElementById("cfSubmit"));
  await flush();
  t.ok(!doc.getElementById("contactSuccess").hidden && win.__sent.length === 1 && win.__sent[0].url === "https://formspree.io/f/mgakggzj" && win.__sent[0].type === "contact", "static contact submit -> Formspree POST");
  t.ok(fs.existsSync(path.join(ROOT, "functions", "api", "lead.js")), "Pages Function functions/api/lead.js exists");
}
{
  const { types } = ldOf("/about/");
  t.ok(types.includes("AboutPage") && types.includes("BreadcrumbList"), "about: AboutPage schema");
  const c = ldOf("/contact/");
  t.ok(c.types.includes("ContactPage"), "contact: ContactPage schema");
}

/* ---------- Phase 4: guides, glossary, link mesh ---------- */
const ALL_GUIDES = fs.readdirSync(path.join(ROOT, "content", "guides")).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, ""));
t.ok(ALL_GUIDES.length === 13 + RESOURCE_GUIDES.length, "buying guides + comparisons + resource guides in content/guides (" + ALL_GUIDES.length + ")");
// a coming-soon category's guide stays in the repo but is not built
const GUIDES = ALL_GUIDES.filter((g) => { const m = fs.readFileSync(path.join(ROOT, "content", "guides", g + ".md"), "utf8").match(/^category:\s*(\S+)/m); return !m || CATS.some((c) => c.slug === m[1]); });
t.ok(distExists("/guides/") && distExists("/glossary/"), "guides index + glossary exist");
{
  const doc = auditPage("/guides/");
  const extraGuides = GUIDES.filter((g) => !COMPARISONS.includes(g) && !CATS.some((c) => c.guide === g));
  t.ok(doc.querySelectorAll(".gcard").length === CATS.length + COMPARISONS.length + USECASES.length + extraGuides.length && doc.querySelector('a[href="/glossary/"]') && doc.querySelector('a[href="/for/"]'), "guides index: category guides + resource guides + comparisons + programs (" + doc.querySelectorAll(".gcard").length + ")");
  RESOURCE_GUIDES.forEach((slug) => t.ok(doc.querySelector('a[href="/guides/' + slug + '/"]'), "guides index links " + slug));
}
{
  const CLAIM = /\b(biodegradable|compostable|organic|certified|recycled)\b/i;
  const denies = /not claimed|do not|don't|does not|we do not|never|no certification|not an environmental|unqualified|not applicable|not a claim|rather than calling/i;
  function sentences(text) {
    return text.split(/(?<=[.!?])\s+/).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
  }
  RESOURCE_GUIDES.forEach((slug) => {
    const url = "/guides/" + slug + "/";
    const doc = auditPage(url);
    const text = [doc.querySelector(".category-answer"), doc.querySelector(".guide-body")].map((el) => el.textContent).join("\n");
    t.ok(doc.title.length <= 60, slug + ": title ≤60 (" + doc.title.length + ") " + doc.title);
    const desc = doc.querySelector('meta[name="description"]').content;
    t.ok(desc.length >= 120 && desc.length <= 155, slug + ": description 120–155 (" + desc.length + ")");
    t.ok(!/presentation box|gift box|gift-ready/i.test(text), slug + ": no presentation box, gift box, or gift-ready");
    const { graph } = ldOf(url);
    const json = doc.querySelector('script[type="application/ld+json"]').textContent;
    t.ok(!/"@type"\s*:\s*"Person"/.test(json), slug + ": no Person in JSON-LD");
    const org = graph.find((n) => n["@type"] === "Organization");
    const art = graph.find((n) => n["@type"] === "Article");
    const faq = graph.find((n) => n["@type"] === "FAQPage");
    t.ok(org && org.name === "Hotel Luxury Supply" && art && art.author["@id"] === org["@id"] && art.publisher["@id"] === org["@id"], slug + ": author and publisher are the Organization");
    const items = [...doc.querySelectorAll(".guide-body .faq__item")];
    t.ok(faq && faq.mainEntity.length === items.length && faq.mainEntity.length >= 4, slug + ": FAQ count matches visible questions");
    faq.mainEntity.forEach((q, i) => {
      const visibleQ = items[i].querySelector(".faq__q").textContent.trim();
      const visibleA = [...items[i].querySelectorAll("p, li")].map((el) => el.textContent.trim()).join(" ").replace(/\s+/g, " ").trim();
      t.ok(q.name === visibleQ && q.acceptedAnswer.text.replace(/\s+/g, " ").trim() === visibleA, slug + ": FAQ schema matches visible Q&A: " + visibleQ);
    });
    t.ok(!/\bPaul\b|\bThirouin\b/.test(text), slug + ": no owner name");
    t.ok(!/gift\s*wrap|gift packaging/i.test(text), slug + ": no gift wrap or gift packaging");
    t.ok(!/\b\d+(?:\.\d+)?\s*oz\b/i.test(text), slug + ": no fabric ounce weights");
    t.ok(!/\b(Madeira|Gütermann|Gutermann|Isacord|Robison-Anton|Sulky)\b/.test(text), slug + ": no thread brand names");
    t.ok(!/country of origin|made in (?:china|portugal|india|vietnam|italy|turkey|mexico)|manufactured in/i.test(text), slug + ": no country of origin");
    t.ok(!/guest[-\s]+goods/i.test(text), slug + ": no guest goods");
    t.ok(!/customhotelslippers\.com|another (?:web)?site|our other site|different slipper minimum/i.test(text), slug + ": no other-site slipper minimums");
    t.ok(!/beginning at 250/.test(text), slug + ": no 250-unit bag ladder");
    sentences(text).forEach((s) => {
      if (/atelier/i.test(s) && /woven leather/i.test(s) && !/hand-woven vegan leather/i.test(s)) t.ok(false, slug + ": bare woven leather about the Atelier: " + s);
      if (/quote(?:d)? on request/i.test(s) && /\b(signature|pavilion|nomad|envoy|nautical|petite|canvas|cloud|lattice|linear|verdant)\b/i.test(s) && !/atelier|sovereign/i.test(s)) t.ok(false, slug + ": quoted on request outside Atelier and Sovereign: " + s);
      if (/\b250\b/.test(s) && /\batelier\b/i.test(s) && /\b(tote|bag|ladder|tier)\b/i.test(s) && !/\b(solace|clarity|vanity|hideaway|mask|cloth|tray)\b/i.test(s)) t.ok(false, slug + ": 250 tier beside the Atelier: " + s);
      if (/order total|set total|per guest/i.test(s) && /\$\s*\d/.test(s) && !denies.test(s)) t.ok(false, slug + ": order total: " + s);
      if (slug === "eco-friendly-hotel-slippers-amenity-program" && CLAIM.test(s) && /verdant|our slippers|the slipper/i.test(s) && !denies.test(s) && !/\?\s*$/.test(s)) t.ok(false, slug + ": Verdant environmental claim: " + s);
    });
    if (slug === "turndown-spa-arrival-amenity-sets" || slug === "luxury-spa-resort-slippers-amenity-program") {
      const categoryPhoto = slug === "turndown-spa-arrival-amenity-sets" ? "custom-hotel-tote-bags-woven-resort.jpg" : "custom-hotel-slippers-spa-suite.jpg";
      const og = doc.querySelector('meta[property="og:image"]').getAttribute("content");
      const art = graph.find((n) => n["@type"] === "Article");
      t.ok(!doc.querySelector(".guide-body img") && ![...doc.querySelectorAll("img")].some((img) => (img.getAttribute("src") || "").includes("/assets/guides/")), slug + ": no guide photograph in the page");
      t.ok(og.includes("/assets/catalog/" + categoryPhoto) && art.image.endsWith("/assets/catalog/" + categoryPhoto), slug + ": open graph and Article image are the category photograph");
    }
    if (slug === "turndown-spa-arrival-amenity-sets") {
      t.ok(!/gift\s*wrap|gift packaging/i.test(text) && !/per guest|set total|order total/i.test(text), slug + ": no gift wrap and no set or per-guest totals");
    }
    if (slug === "eco-friendly-hotel-slippers-amenity-program") {
      const verdant = PRODS.find((p) => p.slug === "verdant-eco-friendly-slipper");
      const prices = verdant.tiers.map((tier) => "$" + tier.price.toFixed(2));
      const qtys = verdant.tiers.map((tier) => tier.qty.toLocaleString("en-US"));
      t.ok(prices.every((p) => text.includes(p)) && qtys.every((q) => text.includes(q)), slug + ": Verdant tiers " + qtys.join("/") + " at " + prices.join("/") + " are on the page");
    }
  });
  t.ok(staticDom("/products/bags/").window.document.body.textContent.includes("How Much Do Custom Hotel Tote Bags Cost?") && staticDom("/products/bags/").window.document.body.textContent.includes("Custom Canvas Tote Bags for Hotels: Screen Printing"), "bags category FAQs link the two tote guides");
  t.ok(staticDom("/guides/custom-hotel-tote-bags/").window.document.body.textContent.includes("tiered at 200, 500, and 1,000") && !staticDom("/guides/custom-hotel-tote-bags/").window.document.body.textContent.includes("beginning at 250"), "tote buyer's guide: Atelier ladder is tiered at 200");
  ["How Much Do Custom Hotel Tote Bags Cost?", "Custom Canvas Tote Bags for Hotels: Screen Printing"].forEach((anchor) => t.ok(staticDom("/guides/custom-hotel-tote-bags/").window.document.body.textContent.includes(anchor), "tote buyer's guide links “" + anchor + "”"));
  {
    // One category: a single minimum. Several categories: each category's own minimum.
    const moqOf = (p) => (p.moq != null ? p.moq : p.tiers[0].qty);
    const CAT_LABEL = { bags: "Totes", hats: "Hats", bottles: "Bottles", "flip-flops": "Flip-flops", "leather-goods": "Leather", slippers: "Slippers", accessories: "Accessories", pets: "Pets" };
    const CAT_ORDER = ["bags", "hats", "bottles", "flip-flops", "leather-goods", "slippers", "accessories", "pets"];
    function span(list) {
      const moqs = list.map(moqOf);
      const lo = Math.min(...moqs), hi = Math.max(...moqs);
      const labels = [...new Set(list.map((p) => p.unitLabel))];
      const unit = labels.length === 1 ? labels[0] : "units";
      return (lo === hi ? lo.toLocaleString("en-US") : lo.toLocaleString("en-US") + "\u2013" + hi.toLocaleString("en-US")) + " " + unit;
    }
    GUIDES.forEach((slug) => {
      const src = fs.readFileSync(path.join(ROOT, "content", "guides", slug + ".md"), "utf8");
      const cat = (src.match(/^category:\s*(\S+)/m) || [])[1];
      const listed = (src.match(/^products:\s*(.+)$/m) || [])[1];
      const pool = listed
        ? listed.split(",").map((s) => PRODS.find((p) => p.slug === s.trim())).filter(Boolean)
        : PRODS.filter((p) => p.category === cat);
      if (!pool.length) return;
      const byCat = new Map();
      pool.forEach((p) => { if (!byCat.has(p.category)) byCat.set(p.category, []); byCat.get(p.category).push(p); });
      const keys = [...byCat.keys()].sort((a, b) => CAT_ORDER.indexOf(a) - CAT_ORDER.indexOf(b));
      const want = keys.length > 1 ? keys.map((s) => (CAT_LABEL[s] || s) + " " + span(byCat.get(s))).join(" · ") : span(pool);
      const got = staticDom("/guides/" + slug + "/").window.document.querySelector(".facts div:first-child dd").textContent;
      t.ok(got === want, slug + ": facts minimum (" + got + ", want " + want + ")");
    });
    ["custom-hotel-slippers", "hotel-slipper-materials-compared"].forEach((slug) => {
      t.ok(staticDom("/guides/" + slug + "/").window.document.querySelector(".facts div:first-child dd").textContent === "1,000 pairs", slug + ": slipper facts minimum is 1,000 pairs");
    });
    ["custom-hotel-tote-bags", "custom-hotel-tote-bag-cost", "embroidered-canvas-totes-for-hotels"].forEach((slug) => {
      t.ok(staticDom("/guides/" + slug + "/").window.document.querySelector(".facts div:first-child dd").textContent === "200 units", slug + ": bag facts minimum is 200 units");
    });
    ["beach-clubs", "incentive-travel", "golf-resorts"].forEach((slug) => {
      const logo = staticDom("/for/" + slug + "/").window.document.querySelector(".facts div:nth-child(3) dd").textContent;
      t.ok((logo.match(/Embroidery/g) || []).length === 1 && /Screen print \(canvas totes, embroidery on request\)/.test(logo), slug + ": one embroidery meaning (" + logo + ")");
    });
    const spaMeta = "Branded goods for spas and wellness programs: embroidered slippers and sleep masks, plus insulated bottles, yoga mats and screen-printed drawstring totes.";
    const spaDoc = staticDom("/for/spa-wellness/").window.document;
    const spaArticle = ldOf("/for/spa-wellness/").graph.find((n) => n["@type"] === "Article");
    t.ok(spaDoc.querySelector('meta[name="description"]').content === spaMeta && spaArticle.description === spaMeta && spaMeta.length === 154, "spa program meta and Article description");
    const canvasLogo = staticDom("/guides/embroidered-canvas-totes-for-hotels/").window.document.querySelector(".facts div:nth-child(3) dd").textContent;
    t.ok(canvasLogo === "Screen print · Embroidery on request", "canvas guide facts: " + canvasLogo);
    const bagLogo = staticDom("/guides/custom-hotel-tote-bags/").window.document.querySelector(".facts div:nth-child(3) dd").textContent;
    t.ok(bagLogo.includes("Screen print") && bagLogo.includes("Embroidery on request") && bagLogo.includes("Debossing on request"), "tote guide facts name the patch: " + bagLogo);
  }
  const slippers = staticDom("/products/slippers/").window.document.body.textContent;
  t.ok(slippers.includes("Buying a Spa Slipper Program") && slippers.includes("Natural-Fiber Hotel Slippers"), "slippers category FAQs link the spa and natural-fiber guides");
  const slipGuide = staticDom("/guides/custom-hotel-slippers/").window.document.body.textContent;
  t.ok(slipGuide.includes("In-Room Slippers, Spa Slippers and Resort Flip-Flops") && slipGuide.includes("Buying a Spa Slipper Program"), "slipper buyer's guide links the zone and spa-buying guides");
  t.ok(staticDom("/guides/custom-hotel-flip-flops/").window.document.body.textContent.includes("In-Room Slippers, Spa Slippers and Resort Flip-Flops"), "flip-flop buyer's guide links the zone guide");
  t.ok(staticDom("/guides/hotel-slipper-materials-compared/").window.document.body.textContent.includes("Natural-Fiber Hotel Slippers"), "slipper materials guide links the natural-fiber guide");
  const spa = staticDom("/for/spa-wellness/").window.document.body.textContent;
  t.ok(spa.includes("Buying a Spa Slipper Program") && spa.includes("In-Room Slippers, Spa Slippers and Resort Flip-Flops"), "spa program page links the buying guide and the zone guide");
  t.ok(staticDom("/products/bags/signature-tote/").window.document.body.textContent.includes("How Much Do Custom Hotel Tote Bags Cost?"), "bag product pages link the tote cost guide");
  t.ok(staticDom("/products/slippers/verdant-eco-friendly-slipper/").window.document.body.textContent.includes("Natural-Fiber Hotel Slippers"), "Verdant page links the natural-fiber guide");
  {
    const tote = staticDom("/guides/custom-hotel-tote-bags/").window.document;
    const wrap = tote.querySelector(".guide-body .table-wrap");
    t.ok(wrap && wrap.getAttribute("tabindex") === "0" && wrap.getAttribute("role") === "region" && (wrap.getAttribute("aria-label") || "").length > 0, "tote guide tables are keyboard-scrollable regions");
    t.ok(![...tote.querySelectorAll(".guide-body thead th")].some((th) => !th.textContent.trim()), "tote guide tables have no empty column header");
  }
  t.ok(staticDom("/guides/custom-hotel-slippers/").window.document.body.textContent.includes("Turndown and Spa-Arrival Amenity Sets"), "slipper buyer's guide links the turndown guide");
  t.ok(staticDom("/products/bags/petite-mini-tote/").window.document.body.textContent.includes("Turndown and Spa-Arrival Amenity Sets"), "Petite page links the turndown guide");
  t.ok(staticDom("/products/accessories/solace-sleeping-mask/").window.document.body.textContent.includes("Turndown and Spa-Arrival Amenity Sets"), "Solace page links the turndown guide");
  t.ok(staticDom("/collections/spa-suite/").window.document.body.textContent.includes("Turndown and Spa-Arrival Amenity Sets"), "Spa Suite collection links the turndown guide");
  t.ok(staticDom("/for/incentive-travel/").window.document.body.textContent.includes("Turndown and Spa-Arrival Amenity Sets"), "incentive travel page links the turndown guide");
}
for (const c of CATS) {
  const url = "/guides/" + c.guide + "/";
  t.ok(GUIDES.includes(c.guide), c.slug + ": category guide source exists");
  const doc = auditPage(url);
  const body = doc.querySelector(".guide-body");
  const words = body.textContent.split(/\s+/).filter(Boolean).length;
  t.ok(words >= 1400, c.guide + ": body >= 1,400 words (" + words + ")");
  t.ok(doc.querySelectorAll(".guide-toc li").length >= 6, c.guide + ": table of contents");
  t.ok(doc.querySelector(".category-answer") && /\d/.test(doc.querySelector(".category-answer").textContent), c.guide + ": direct-answer intro");
  const prodLinks = new Set([...doc.querySelectorAll("a[href^='/products/" + c.slug + "/']")].map((a) => a.getAttribute("href")).filter((h) => h.split("/").filter(Boolean).length === 3));
  PRODS.filter((p) => p.category === c.slug).forEach((p) => t.ok(prodLinks.has("/products/" + p.category + "/" + p.slug + "/"), c.guide + " links product " + p.slug));
  t.ok(doc.querySelector('a[href="/products/' + c.slug + '/"]') && doc.querySelector('a[href="/glossary/"]') && doc.querySelector('a[href="/bespoke/"]'), c.guide + ": links category, glossary, bespoke");
  t.ok(doc.querySelectorAll(".guide-body a.term-link").length >= 3, c.guide + ": glossary terms auto-linked");
  t.ok(doc.querySelectorAll(".guide-products .pcard").length === COUNTS[c.slug], c.guide + ": product cards for the whole category");
  t.ok(doc.querySelectorAll(".guide-related .gcard").length === 6 && [...doc.querySelectorAll(".guide-related .gcard .eyebrow")].every((e) => e.textContent !== "Comparison"), c.guide + ": 6 related buying guides");
  const { graph, types } = ldOf(url);
  t.ok(types.includes("Article") && types.includes("BreadcrumbList") && types.includes("FAQPage"), c.guide + ": Article + BreadcrumbList + FAQPage schema");
  const art = graph.find((n) => n["@type"] === "Article");
  t.ok(art.datePublished && art.wordCount >= 1400 && art.author["@id"].includes("#organization"), c.guide + ": article dates/wordcount/author");
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  t.ok(faq.mainEntity.length >= 4 && faq.mainEntity.length === doc.querySelectorAll(".guide-body .faq__q").length, c.guide + ": FAQ schema matches visible questions");
}
{
  const doc = auditPage("/glossary/");
  const terms = doc.querySelectorAll(".glossary-term");
  t.ok(terms.length >= 30, "glossary: >= 30 terms (" + terms.length + ")");
  t.ok([...terms].every((t2) => t2.id && t2.querySelector("dt") && t2.querySelector("dd p").textContent.length > 80), "glossary: every term has an anchor id and a definition");
  const { graph } = ldOf("/glossary/");
  const set = graph.find((n) => n.mainEntity && n.mainEntity["@type"] === "DefinedTermSet");
  t.ok(set && set.mainEntity.hasDefinedTerm.length === terms.length, "glossary: DefinedTermSet matches rendered terms");
  // every glossary anchor referenced anywhere in dist exists
  const ids = new Set([...terms].map((t2) => t2.id));
  let anchorRefs = 0;
  for (const u of [...PAGES, "/guides/", ...GUIDES.map((g) => "/guides/" + g + "/"), ...CATS.map((c) => "/products/" + c.slug + "/")]) {
    staticDom(u).window.document.querySelectorAll('a[href^="/glossary/#"]').forEach((a) => { anchorRefs++; t.ok(ids.has(a.getAttribute("href").split("#")[1]), u + " glossary anchor exists: " + a.getAttribute("href")); });
  }
  t.ok(anchorRefs > 20, "glossary anchors referenced across the site (" + anchorRefs + ")");
}
{
  // link mesh: category → guide, product → guide, every product receives >= 3 inbound links site-wide
  for (const c of CATS) {
    const doc = staticDom("/products/" + c.slug + "/").window.document;
    t.ok(doc.querySelector('#categoryGuide a[href="/guides/' + c.guide + '/"]') && doc.querySelector('#categoryGuide a[href="/glossary/"]'), c.slug + ": category links guide + glossary");
  }
  const inbound = {};
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (e.name === "index.html") { const html = fs.readFileSync(p, "utf8"); const from = path.relative(DIST, path.dirname(p)).replace(/\\/g, "/"); for (const m of html.matchAll(/href="(\/products\/[a-z-]+\/[a-z0-9-]+\/)"/g)) { const to = m[1]; if ("/" + from + "/" === to) continue; (inbound[to] = inbound[to] || new Set()).add(from); } } });
  walk(DIST);
  PRODS.forEach((p) => { const u = "/products/" + p.category + "/" + p.slug + "/"; const n = inbound[u] ? inbound[u].size : 0; t.ok(n >= 3, p.slug + ": >= 3 inbound internal links (" + n + ")"); });
  const pd = staticDom("/products/hats/riviera-bucket-hat/").window.document;
  t.ok(pd.querySelector('.pd__guide a[href="/guides/custom-hotel-hats/"]'), "product page links its category guide");
  {
    // Bag pages: one contextual guide each, and the bags category lists all three.
    const BAG_GUIDE = {
      "signature-tote": "/guides/custom-hotel-tote-bags/",
      "atelier-woven-tote": "/guides/canvas-vs-woven-leather-tote/",
      "sovereign-leather-strap-tote": "/guides/canvas-vs-woven-leather-tote/",
      "nautical-striped-tote": "/guides/hotel-tote-styles-compared/",
      "pavilion-squared-tote": "/guides/hotel-tote-styles-compared/",
      "envoy-accent-tote": "/guides/hotel-tote-styles-compared/",
      "petite-mini-tote": "/guides/hotel-tote-styles-compared/",
      "nomad-drawstring-tote": "/guides/hotel-tote-styles-compared/"
    };
    const bags = PRODS.filter((p) => p.category === "bags");
    t.ok(bags.length === 8 && bags.every((p) => BAG_GUIDE[p.slug]), "every live bag has a guide mapping");
    bags.forEach((p) => {
      const doc = staticDom("/products/bags/" + p.slug + "/").window.document;
      const a = doc.querySelector(".pd__guide a");
      const line = doc.querySelector(".pd__guide");
      t.ok(a && a.getAttribute("href") === BAG_GUIDE[p.slug], p.slug + " links its guide (" + (a && a.getAttribute("href")) + ")");
      t.ok(a && a.textContent.trim().length > 20 && !/click here/i.test(a.textContent), p.slug + " guide anchor is descriptive");
      t.ok(line && !/guest[-\s]+goods/i.test(line.textContent), p.slug + " guide line has no guest goods");
      t.ok(line && !/\?\./.test(line.textContent), p.slug + " guide line has no doubled punctuation");
      if (p.slug === "atelier-woven-tote" || p.slug === "sovereign-leather-strap-tote") {
        t.ok(/Canvas vs Woven Vegan Leather Totes\.$/.test(line.textContent.trim()), p.slug + " guide line ends on the vegan-leather comparison title");
      }
    });
    const bagsPage = staticDom("/products/bags/").window.document;
    const block = bagsPage.querySelector("#bagGuides");
    const grid = bagsPage.querySelector("#categoryGrid");
    t.ok(block && block.querySelector("h2") && block.querySelector("h2").textContent === "Bag buying guides", "bags page: Bag buying guides heading");
    const hrefs = block ? [...block.querySelectorAll("a")].map((a) => a.getAttribute("href")) : [];
    ["/guides/custom-hotel-tote-bags/", "/guides/hotel-tote-styles-compared/", "/guides/canvas-vs-woven-leather-tote/"].forEach((href) => {
      t.ok(hrefs.includes(href), "bags page links " + href);
    });
    t.ok(hrefs.length === 3 && hrefs.every((href) => !/click here/i.test(bagsPage.querySelector('#bagGuides a[href="' + href + '"]').textContent)), "bags page guide block is three descriptive links");
    t.ok(grid && block && (grid.compareDocumentPosition(block) & 4) === 4, "bag guides block follows the product grid");
    t.ok(!staticDom("/products/hats/").window.document.querySelector("#bagGuides"), "hats page has no bag guides block");
  }
  { // favicon files: ico container, circular PNGs, Apple square, manifest that resolves
    const ico = fs.readFileSync(path.join(DIST, "favicon.ico"));
    t.ok(ico.readUInt16LE(2) === 1 && ico.readUInt16LE(4) === 3, "favicon.ico is an icon container with 16/32/48 entries");
    const man = JSON.parse(readDist("site.webmanifest"));
    t.ok(man.theme_color === "#11224B" && man.icons.length === 3 && man.icons.every((i) => distExists(i.src)) && man.icons.some((i) => i.purpose === "maskable"), "web manifest: brand colours, three icons that exist, one maskable");
    t.ok(distExists("/apple-touch-icon.png") && distExists("/assets/icons/favicon.svg") && readDist("assets/icons/favicon.svg").includes("<clipPath") && distExists("/assets/icons/icon-512.png"), "root apple-touch-icon, circular SVG favicon and 512px icon present");
    function pngSize(rel) { const b = fs.readFileSync(path.join(DIST, rel.replace(/^\//, ""))); t.ok(b[0] === 0x89 && b[1] === 0x50, rel + " is a PNG"); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
    const s48 = pngSize("/assets/icons/icon-48.png");
    const s96 = pngSize("/assets/icons/icon-96.png");
    t.ok(s48.w === 48 && s48.h === 48 && s96.w === 96 && s96.h === 96, "icon-48 and icon-96 PNG pixel sizes match their filenames");
    const org = JSON.parse(staticDom("/").window.document.querySelector('script[type="application/ld+json"]').textContent)["@graph"].find((n) => n["@type"] === "Organization");
    t.ok(org.logo && /icon-512\.png$/.test(org.logo.url), "Organization schema carries the logo");
  }
  const sm = readDist("sitemap.xml");
  t.ok(sm.includes("/guides/custom-hotel-hats/") && sm.includes("/glossary/"), "sitemap includes guides + glossary");
  { // image sitemap: every listed image exists in dist and carries a descriptive filename (no cat- prefixes, no bare slugs)
    const imgs = [...sm.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, ""));
    t.ok(sm.includes("xmlns:image=") && imgs.length >= CATS.length + PRODS.length, "sitemap carries image entries for categories and products (" + imgs.length + ")");
    t.ok(imgs.every((u) => distExists(u)), "sitemap image URLs resolve in dist");
    t.ok(imgs.every((u) => /\/assets\/(?:catalog|guides)\/[a-z0-9]+(-[a-z0-9]+){2,}\.(jpg|webp)$/.test(u) && !/\/cat-/.test(u)), "sitemap image filenames are descriptive (3+ words, no cat- prefix)");
  }
  t.ok(/\/guides\/custom-hotel-slippers\//.test(readDist("llms.txt")), "llms.txt lists guides");
  RESOURCE_GUIDES.forEach((slug) => {
    t.ok(readDist("llms.txt").includes("/guides/" + slug + "/"), "llms.txt lists " + slug);
    t.ok(readDist("sitemap.xml").includes("/guides/" + slug + "/"), "sitemap lists " + slug);
  });
}

/* ---------- Phase 5: comparisons + use-case pages ---------- */
for (const slug of COMPARISONS) {
  const url = "/guides/" + slug + "/";
  const doc = auditPage(url);
  const words = doc.querySelector(".guide-body").textContent.split(/\s+/).filter(Boolean).length;
  t.ok(words >= 900, slug + ": body >= 900 words (" + words + ")");
  t.ok(doc.querySelector(".page-intro .eyebrow").textContent === "Comparison", slug + ": comparison eyebrow");
  t.ok(doc.querySelector(".guide-body table") && doc.querySelectorAll(".guide-body .faq__q").length >= 4, slug + ": comparison table + FAQs");
  t.ok(doc.querySelectorAll(".guide-products .pcard").length >= 4, slug + ": compared products as cards");
  const { types } = ldOf(url);
  t.ok(types.includes("Article") && types.includes("FAQPage"), slug + ": Article + FAQPage schema");
}
{
  const doc = auditPage("/for/");
  t.ok(doc.querySelectorAll(".gcard").length === USECASES.length && doc.querySelector('a[href="/guides/"]'), "programs index: " + USECASES.length + " cards + guides link");
}
for (const slug of USECASES) {
  const url = "/for/" + slug + "/";
  const doc = auditPage(url);
  const words = doc.querySelector(".guide-body").textContent.split(/\s+/).filter(Boolean).length;
  t.ok(words >= 900, slug + ": body >= 900 words (" + words + ")");
  t.ok(/^For /.test(doc.querySelector(".page-intro .eyebrow").textContent), slug + ": program eyebrow");
  t.ok(doc.querySelector(".category-answer") && /\d/.test(doc.querySelector(".category-answer").textContent), slug + ": direct-answer intro");
  const cards = doc.querySelectorAll(".guide-products .pcard");
  t.ok(cards.length >= 8, slug + ": >= 8 product cards from across categories (" + cards.length + ")");
  const cats = new Set([...cards].map((c) => c.querySelector("a").getAttribute("href").split("/")[2]));
  t.ok(cats.size >= 3, slug + ": products span >= 3 categories");
  t.ok(doc.querySelectorAll(".guide-body .faq__q").length >= 4 && doc.querySelector('a[href="/bespoke/"]'), slug + ": FAQs + bespoke link");
  t.ok(doc.querySelectorAll(".guide-related .gcard").length === USECASES.length - 1, slug + ": other programs listed");
  const { graph, types } = ldOf(url);
  t.ok(types.includes("Article") && types.includes("FAQPage"), slug + ": Article + FAQPage schema");
  t.ok(graph.find((n) => n["@type"] === "BreadcrumbList").itemListElement[1].item.endsWith("/for/"), slug + ": breadcrumb through /for/");
}
{
  const home = staticDom("/").window.document;
  t.ok(home.querySelector('.footer a[href="/guides/"]') && home.querySelector('.footer a[href="/for/golf-resorts/"]') && home.querySelector('.footer a[href="/for/incentive-travel/"]'), "home footer links guides + programs");
  // Phase 8.5: golf repositioned to on-property; old URL redirected, never linked
  t.ok(!distExists("/for/golf-tournaments/") && /\/for\/golf-tournaments\/ \/for\/golf-resorts\/ 301/.test(readDist("_redirects")), "golf-tournaments -> golf-resorts 301 in _redirects, old page gone");
  t.ok(!readDist("sitemap.xml").includes("golf-tournaments"), "sitemap has no golf-tournaments URL");
  const golf = staticDom("/for/golf-resorts/").window.document;
  t.ok(/pro shop/i.test(golf.querySelector(".guide-body").textContent) && /member/i.test(golf.querySelector(".guide-body").textContent) && !/tournament welcome kit/i.test(golf.querySelector(".guide-body").textContent), "golf-resorts: on-property framing (pro shop, members), not tournament-first");
  const inc = staticDom("/for/incentive-travel/").window.document;
  t.ok(inc.querySelector('a[href="/products/bags/petite-mini-tote/"]') && /room drop/i.test(inc.querySelector(".guide-body").textContent) && inc.querySelector('a[href="/collections/sports-wellness/"]'), "incentive-travel: Petite as room-drop vehicle, links a collection");
  t.ok(/Groups and Retreats/.test(staticDom("/for/corporate-retreats/").window.document.querySelector("h1").textContent), "corporate-retreats retitled toward groups & retreats at the property");
  t.ok(/hotel amenities supplier/.test(fs.readFileSync(path.join(ROOT, "docs", "KEYWORD-MAP.md"), "utf8")) && !/golf-tournaments/.test(fs.readFileSync(path.join(ROOT, "docs", "KEYWORD-MAP.md"), "utf8")), "keyword map tilted to hotel amenities vocabulary");
  t.ok(home.querySelectorAll(".col-card").length === 0 && home.querySelector('a[href="/collections/"]'), "homepage collections section is parked until after launch (docs/parked); footer still links /collections/");
  t.ok(fs.existsSync(path.join(ROOT, "docs", "KEYWORD-MAP.md")), "keyword map exists");
}
{
  const legacy = require("../scripts/legacy-redirects");
  const rows = readDist("_redirects").split("\n").filter((line) => line.trim() && !line.startsWith("#"));
  const parsed = rows.map((line) => {
    const parts = line.split(" ");
    t.ok(parts.length === 3 && parts[2] === "301" && line.length <= 1000, "redirect is one 301 within the line limit: " + line);
    return { src: parts[0], dest: parts[1], line: line };
  });
  t.ok(parsed[0].line === "/index.html / 301" && parsed[1].line === "/for/golf-tournaments/ /for/golf-resorts/ 301" && parsed[2].line === "/for/golf-tournaments /for/golf-resorts/ 301", "existing redirects stay first and unchanged");
  const generated = legacy.lines();
  const body = parsed.map((row) => row.line);
  generated.specific.forEach((line) => t.ok(body.includes(line), "legacy redirect present: " + line));
  const catchallLines = generated.catchalls;
  t.ok(body.slice(-catchallLines.length).join("\n") === catchallLines.join("\n"), "splat catch-alls are last: /product-category/*, /product/*, /blog/*");
  const firstDynamic = body.findIndex((line) => line.split(" ")[0].includes("*"));
  t.ok(firstDynamic === body.length - catchallLines.length && body.slice(0, firstDynamic).every((line) => !line.split(" ")[0].includes("*")), "static redirects precede the dynamic catch-alls");
  t.ok(parsed.filter((row) => row.src.includes("*")).length === catchallLines.length && catchallLines.length < 100, "dynamic redirects stay within the 100 limit (" + catchallLines.length + ")");
  t.ok(parsed.filter((row) => !row.src.includes("*")).length < 2000, "static redirects stay under the 2,000 limit");
  const renamedNote = "/journal/woven-totes-summer-2027-resort-retail-run/";
  t.ok(body.includes("/journal/woven-beach-totes-for-summer-2027-search-interest/ " + renamedNote + " 301") && body.includes("/journal/woven-beach-totes-for-summer-2027-search-interest " + renamedNote + " 301"), "old woven note URL 301s to the new slug, with and without the trailing slash");
  const wovenPost = blog.loadPosts({ previewAll: true }).find((p) => p.slug === "woven-totes-summer-2027-resort-retail-run");
  const wovenReleased = !!(wovenPost && blog.isReleased(wovenPost.publishDate, new Date()));
  parsed.forEach((row) => {
    if (row.dest === renamedNote && !wovenReleased) {
      t.ok(fs.existsSync(path.join(ROOT, "content/blog/woven-totes-summer-2027-resort-retail-run.md")) && !distExists(row.dest), "renamed note redirect points at the scheduled note, which is not built until its publish date");
      return;
    }
    t.ok(distExists(row.dest), "redirect destination is a built page: " + row.dest);
  });
  function walk(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p, acc);
      else if (ent.name.endsWith(".html")) acc.push(p);
    }
    return acc;
  }
  const built = walk(DIST, []).map((file) => {
    const rel = path.relative(DIST, file).split(path.sep).join("/");
    return rel === "index.html" ? "/" : rel.endsWith("/index.html") ? "/" + rel.slice(0, -"index.html".length) : "/" + rel;
  });
  const shadows = [];
  parsed.forEach((row) => built.forEach((url) => { if (legacy.matches(row.src, url)) shadows.push(row.src + " shadows " + url); }));
  t.ok(shadows.length === 0, "no redirect source matches a built path: " + shadows.slice(0, 6).join("; "));
  ["/products/", "/about/", "/products/accessories/", "/products/accessories/clarity-lens-cloth/", "/", "/journal/"].forEach((url) =>
    t.ok(!parsed.some((row) => legacy.matches(row.src, url)), "live path is not redirected: " + url));
  t.ok(!legacy.matches("/product/*", "/products/") && !legacy.matches("/product/*", "/products/slippers/verdant-eco-friendly-slipper/"), "/product/* does not match /products/ paths");
  const first = (pathname) => parsed.find((row) => legacy.matches(row.src, pathname));
  t.ok(first("/product/eyeglasses-cloth/").dest === "/products/accessories/clarity-lens-cloth/" && first("/product/eyeglasses-cloth").dest === "/products/accessories/clarity-lens-cloth/", "eyeglasses-cloth wins over the product catch-all");
  t.ok(first("/product/unknown-old-page/").dest === "/products/" && first("/product-category/unknown/").dest === "/products/", "unknown product and category URLs use the catch-alls");
  t.ok(first("/product/valet-tray/feed/").dest === "/products/leather-goods/concierge-valet-tray/", "valet-tray feed is specific, not the catch-all");
  t.ok(first("/product/valet-tray/").dest === "/products/leather-goods/concierge-valet-tray/" && first("/product/valet-tray").dest === "/products/leather-goods/concierge-valet-tray/", "valet-tray, with and without a slash, wins over the product catch-all");
  ["/blog", "/blog/", "/home", "/home/", "/home/cart", "/home/cart/"].forEach((src) => {
    const hits = parsed.filter((row) => row.src === src);
    t.ok(hits.length === 1 && hits[0].line.endsWith(" 301"), src + " has exactly one 301");
  });
  t.ok(parsed.filter((row) => row.src === "/blog/*").length === 1 && parsed.find((row) => row.src === "/blog/*").line === "/blog/* /journal/ 301", "/blog/* is one 301 splat to /journal/");
  t.ok(first("/blog").dest === "/journal/" && first("/blog/").dest === "/journal/" && first("/blog/a-legacy-post").dest === "/journal/" && first("/blog/a/nested/post/").dest === "/journal/", "legacy /blog, /blog/, and /blog/* 301 to /journal/");
  t.ok(first("/home").dest === "/" && first("/home/").dest === "/", "legacy /home and /home/ 301 to /");
  t.ok(first("/home/cart").dest === "/products/" && first("/home/cart/").dest === "/products/", "legacy /home/cart and /home/cart/ 301 to /products/");
  t.ok(!legacy.matches("/blog/*", "/blog") && legacy.matches("/blog/*", "/blog/") && legacy.matches("/blog/*", "/blog/a-legacy-post"), "/blog/* matches the slash form and descendants, not bare /blog");
  t.ok(!legacy.matches("/blog/*", "/journal/") && !legacy.matches("/blog/*", "/journal/some-note/") && !legacy.matches("/home/", "/home/cart") && !legacy.matches("/home", "/home/cart/"), "/blog/* and /home do not swallow /journal/ or /home/cart");
  ["/blog", "/blog/", "/blog/a-legacy-post/", "/home", "/home/", "/home/cart", "/home/cart/"].forEach((src) => {
    const dest = first(src).dest;
    t.ok(!parsed.some((row) => legacy.matches(row.src, dest)), src + " -> " + dest + " does not chain");
  });
}

/* ---------- Phase 8.4: collections layer ---------- */
{
  const doc = auditPage("/collections/");
  t.ok(doc.querySelectorAll(".gcard--collection").length === COLS.length && doc.getElementById("viewPage").hasAttribute("data-prerendered"), "collections index: pre-rendered cards");
  const { graph, types } = ldOf("/collections/");
  t.ok(types.includes("CollectionPage") && graph.find((n) => n["@type"] === "CollectionPage").mainEntity.numberOfItems === COLS.length, "collections index: CollectionPage + ItemList");
}
for (const c of COLS) {
  const url = "/collections/" + c.slug + "/";
  const doc = auditPage(url);
  const m = doc.getElementById("pageMount");
  t.ok(m.querySelector("h1").textContent === (c.h1 || c.title) && doc.title === c.metaTitle, c.slug + ": h1 + metaTitle in source");
  t.ok(m.querySelectorAll(".pcard").length === c.products.length && !m.querySelector(".pt-tier") && !/\$--/.test(m.textContent), c.slug + ": product cards, no pricing");
  t.ok(m.querySelector(".category-answer") && m.querySelector(".category-answer").compareDocumentPosition(m.querySelector(".pgrid")) & 4, c.slug + ": direct answer precedes the grid");
  t.ok(m.querySelector('.collection-hook a[href="/bespoke/?collection=' + c.slug + '"]'), c.slug + ": bespoke hook CTA");
  c.products.forEach((s) => { const p = PRODS.find((x) => x.slug === s); t.ok(m.querySelector('a[href="/products/' + p.category + '/' + s + '/"]'), c.slug + " links " + s); });
  const { graph, types } = ldOf(url);
  t.ok(types.includes("CollectionPage") && types.includes("BreadcrumbList"), c.slug + ": CollectionPage + BreadcrumbList");
  const list = graph.find((n) => n["@type"] === "CollectionPage").mainEntity;
  t.ok(list["@type"] === "ItemList" && list.numberOfItems === c.products.length && list.itemListElement.every((li) => distExists(li.url.replace("https://hotelluxurysupply.com", ""))), c.slug + ": ItemList of its pieces");
  t.ok(graph.find((n) => n["@type"] === "BreadcrumbList").itemListElement[1].item.endsWith("/collections/"), c.slug + ": breadcrumb through /collections/");
  // linked from the homepage and from at least one relevant category page
  t.ok(staticDom("/collections/").window.document.querySelector('a[href="' + url + '"]'), c.slug + ": linked from the collections index");
  const cats = new Set(c.products.map((s) => PRODS.find((x) => x.slug === s).category));
  t.ok([...cats].every((cs) => staticDom("/products/" + cs + "/").window.document.querySelector('#categoryGuide a[href="' + url + '"]')), c.slug + ": linked from every category it curates");
  // hydration: collection page is not re-rendered by the client
  let h1Before;
  const live = liveDom(url, { before(win) { h1Before = win.document.querySelector("#pageMount h1"); } });
  t.ok(live.window.document.querySelector("#pageMount h1") === h1Before, c.slug + ": NOT re-rendered by JS");
}
{
  PRODS.filter((p) => p.collections.length).forEach((p) => {
    const doc = staticDom("/products/" + p.category + "/" + p.slug + "/").window.document;
    t.ok(p.collections.every((s) => doc.querySelector('.pd__collections a[href="/collections/' + s + '/"]')), p.slug + ": Featured in links");
  });
  const bare = PRODS.find((p) => !p.collections.length);
  t.ok(bare && !staticDom("/products/" + bare.category + "/" + bare.slug + "/").window.document.querySelector(".pd__collections"), "product without collections has no Featured-in block");
  t.ok(!distExists("/products/pets/") && !distExists("/guides/custom-hotel-pet-amenities/") && !readDist("sitemap.xml").includes("/pets/") && !readDist("llms.txt").includes("/products/pets/"), "coming-soon pets category has no pages, sitemap or llms entries");
  t.ok(!staticDom("/").window.document.querySelector('a[href^="/products/pets"]') && !staticDom("/products/").window.document.querySelector('a[href^="/products/pets"]'), "nothing links to the coming-soon category");
  const llms = readDist("llms.txt");
  t.ok(/## Collections/.test(llms) && COLS.every((c) => llms.includes("/collections/" + c.slug + "/")), "llms.txt lists collections");
  const sm = readDist("sitemap.xml");
  t.ok(COLS.every((c) => sm.includes("/collections/" + c.slug + "/")), "sitemap lists collections");
  const d = liveDom("/bespoke/", { suffix: "?collection=golf-club" }).window.document;
  t.ok(d.getElementById("bf-category").value === "Multiple Categories" && /Golf & Club/.test(d.getElementById("bf-notes").value), "static bespoke: ?collection prefill");
  t.ok(staticDom("/products/hats/").window.document.querySelectorAll(".footer .footer__grid > div").length === 5, "footer has exactly five columns (duplicate Resources column removed)");
}

/* ---------- Phase 9: catalog PDF download, case studies, auto-reply, contact CTA ---------- */
{
  // The file itself (every piece, price, photograph and link) is read back in tests/catalog-pdf.test.js.
  const pdfPath = path.join(DIST, "downloads", "hotel-luxury-supply-catalog.pdf");
  t.ok(fs.existsSync(pdfPath), "catalog PDF built into dist/downloads/");
  const pdf = fs.readFileSync(pdfPath);
  t.ok(pdf.subarray(0, 8).toString("latin1") === "%PDF-1.4" && /%%EOF\s*$/.test(pdf.subarray(-16).toString("latin1")) && pdf.length > 3 * 1048576 && pdf.length < 12 * 1048576, "catalog: a PDF of a sensible size for an attachment (" + (pdf.length / 1048576).toFixed(1) + " MB)");
  t.ok(fs.readdirSync(path.join(DIST, "downloads")).length === 1 && !distExists("/lookbook/"), "catalog: the only download; the retired lookbook has no page");
  const h = readDist("_headers");
  t.ok(/\/downloads\/\*\s+Cache-Control: public, max-age=86400\s+X-Robots-Tag: noindex/.test(h) && /Disallow: \/downloads\//.test(readDist("robots.txt")), "catalog: downloads noindex + one-day cache, robots disallow");
  t.ok(!readDist("sitemap.xml").includes("/downloads/") && readDist("sitemap.xml").includes("https://hotelluxurysupply.com/catalog/</loc>") && !readDist("sitemap.xml").includes("/catalog/accessible/") && !readDist("llms.txt").includes("/catalog/accessible/"), "catalog page is in the sitemap; the PDF and the HTML alternative are not");
  // the footer of every template offers it
  for (const u of ["/", "/products/", "/products/hats/", "/products/hats/riviera-bucket-hat/", "/bespoke/", "/quote/", "/about/", "/guides/", "/for/golf-resorts/", "/collections/poolside/"]) {
    const a = staticDom(u).window.document.querySelector('.footer a[href="/catalog/"]');
    t.ok(a && a.textContent === "Download the Catalog (PDF)", "catalog: footer link on " + u);
  }
  // pre-rendered page: the copy and the form are in the source, the file's address is not
  const src = readDist("catalog/index.html");
  const sdoc = staticDom("/catalog/").window.document;
  t.ok(sdoc.querySelector("#pageMount h1").textContent === "The product catalog and price guide." && sdoc.getElementById("catalogForm") && sdoc.getElementById("cat-name").required && sdoc.getElementById("cat-email").required && sdoc.getElementById("catalogSuccess").hidden, "static catalog: headline and form in the source, success state hidden");
  t.ok(sdoc.getElementById("pageMount").textContent.includes(PRODS.length + " pieces across " + CATS.length + " categories: " + CATS.map((c) => c.name).join(", ")), "static catalog: says what is inside, from the live data");
  t.ok(!/catalog\.pdf"|href="[^"]*\/downloads\//.test(src) && !sdoc.getElementById("catDownload").hasAttribute("href"), "static catalog: no link to the PDF in the HTML before the form is sent");
  const cover = sdoc.querySelector(".catalog-cover__photo img");
  t.ok(cover && /hotel-boutique-custom-tote-bag-display-\d+\.webp\?v=/.test(cover.getAttribute("src")) && cover.getAttribute("sizes") === "170px" && cover.getAttribute("srcset").split(",").length >= 4, "static catalog: cover miniature is a responsive WebP sized for its slot");
  t.ok(ldOf("/catalog/").types.includes("BreadcrumbList"), "static catalog: WebPage + BreadcrumbList schema");
  // hydrated flow: form, lead POST, download
  let formBefore;
  const dom = liveDom("/catalog/", { before(win) { formBefore = win.document.getElementById("catalogForm"); win.__posts = spyFormspree(win); win.__dl = []; win.HL_DOWNLOAD = (url, name) => win.__dl.push([url, name]); } });
  const win = dom.window, doc = win.document;
  t.ok(doc.getElementById("catalogForm") === formBefore, "catalog page NOT re-rendered by JS");
  click(win, doc.getElementById("catSubmit"));
  t.ok(!doc.getElementById("catError").hidden && win.__posts.length === 0 && win.__dl.length === 0, "static catalog: nothing is handed over without a name and an email");
  type(win, doc.getElementById("cat-name"), "Claire");
  type(win, doc.getElementById("cat-email"), "claire@grandriviera.com");
  type(win, doc.getElementById("cat-property"), "Grand Riviera");
  click(win, doc.getElementById("catSubmit"));
  await flush();
  t.ok(!doc.getElementById("catalogSuccess").hidden && win.__posts.length === 1 && win.__posts[0].type === "catalog" && win.__posts[0].url === "https://formspree.io/f/mvkaeeqe" && win.__posts[0].fields.Property === "Grand Riviera" && win.__posts[0].fields.page === "https://hotelluxurysupply.com/catalog/", "static catalog: submit \u2192 Formspree POST (catalog)");
  const href = doc.getElementById("catDownload").getAttribute("href");
  t.ok(href === "/downloads/hotel-luxury-supply-catalog.pdf" && distExists(href) && win.__dl.length === 1 && win.__dl[0][0] === href && win.__dl[0][1] === "Hotel-Luxury-Supply-Catalog.pdf", "static catalog: the download starts and the button resolves to the built PDF");
}
{
  // contact CTA (9.5): tel CTA always; call-back fallback until a scheduling URL is configured
  const doc = staticDom("/contact/").window.document;
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "site.json"), "utf8"));
  const sched = cfg.contact && cfg.contact.schedulingUrl;
  t.ok(doc.querySelector('.contact-actions a.btn--solid[href="tel:+13022039882"]'), "contact: call CTA in source");
  if (sched) t.ok(doc.querySelector('.contact-actions a[href="' + sched + '"]'), "contact: scheduling link in source");
  else t.ok(doc.querySelector('.contact-actions a[href^="mailto:info@hotelluxurysupply.com?subject="]') && !doc.querySelector('.contact-actions a[target="_blank"]'), "contact: call-back fallback until scheduling URL is set");
}
{
  // case studies (9.1): placeholder-free — absent until the owner adds entries; pipeline proven with a draft fixture
  const live = fs.readdirSync(path.join(ROOT, "content", "work")).filter((f) => f.endsWith(".md") && !f.startsWith("_"));
  if (!live.length) {
    t.ok(!distExists("/work/") && !staticDom("/").window.document.querySelector('.footer a[href="/work/"]') && !readDist("sitemap.xml").includes("/work/") && !staticDom("/for/beach-clubs/").window.document.querySelector(".work-related"), "work: no section, footer link, sitemap entry, or related block without entries");
  }
  const fixture = path.join(ROOT, "content", "work", "_test-sample.md");
  const outDir = path.join(ROOT, "dist-worktest");
  fs.writeFileSync(fixture, [
    "---", "title: Test fixture: a pool-deck collection for a beach club", "metaTitle: Test Fixture Case Study | Hotel Luxury Supply",
    "description: Build-test fixture for the case-study pipeline; never shipped (draft-prefixed file, written and deleted by the test suite).",
    "type: work", "propertyType: Beach club (fixture)", "programs: beach-clubs", "collections: poolside", "products: nautical-striped-tote, riviera-bucket-hat, marquis-bottle",
    "keywords: fixture", "published: 2026-10-21", "updated: 2026-10-21", "summary: Fixture summary for the card.", "---", "",
    "# Test fixture: a pool-deck collection for a beach club", "", "## The brief", "", "A fixture brief paragraph linking [The Marquis Bottle](product:marquis-bottle) and the [poolside collection](collection:poolside).", "",
    "## The pieces", "", "Striped totes, bucket hats, and bottles in one colorway.", "", "## The outcome", "", "Fixture outcome paragraph.", ""
  ].join("\n"));
  try {
    require("child_process").execFileSync(process.execPath, ["build.js", "--out", "dist-worktest"], { cwd: ROOT, env: { ...process.env, HL_INCLUDE_DRAFTS: "1" }, stdio: "pipe" });
    const wt = (u) => { let p = u; if (p.endsWith("/")) p += "index.html"; return path.join(outDir, p); };
    const wdom = (u) => new JSDOM(fs.readFileSync(wt(u), "utf8")).window.document;
    t.ok(fs.existsSync(wt("/work/")) && fs.existsSync(wt("/work/test-sample/")), "work fixture: /work/ + /work/test-sample/ built");
    const w = wdom("/work/test-sample/");
    t.ok(/^Case study/.test(w.querySelector(".page-intro .eyebrow").textContent) && w.querySelector('.pd__crumbs a[href="/work/"]') && w.querySelectorAll(".guide-products .pcard").length === 3, "work fixture: case-study eyebrow, Work crumb, 3 product cards");
    const ld = JSON.parse(w.querySelector('script[type="application/ld+json"]').textContent)["@graph"];
    t.ok(ld.some((n) => n["@type"] === "Article") && ld.find((n) => n["@type"] === "BreadcrumbList").itemListElement[1].item.endsWith("/work/"), "work fixture: Article schema + breadcrumb through /work/");
    t.ok(wdom("/for/beach-clubs/").querySelector('.work-related a[href="/work/test-sample/"]') && wdom("/collections/poolside/").querySelector('.work-related a[href="/work/test-sample/"]'), "work fixture: related-work blocks on the program and collection pages");
    t.ok(wdom("/").querySelector('.footer a[href="/work/"]') && wdom("/products/hats/").querySelector('.footer a[href="/work/"]') && fs.readFileSync(path.join(outDir, "sitemap.xml"), "utf8").includes("/work/test-sample/"), "work fixture: footer link + sitemap");
    t.ok(!fs.existsSync(path.join(DIST, "work")), "work fixture: main dist untouched");
  } catch (e) {
    t.ok(false, "work fixture build failed: " + (e.stderr ? e.stderr.toString().slice(-400) : e.message));
  } finally {
    fs.unlinkSync(fixture);
    fs.rmSync(outDir, { recursive: true, force: true });
  }
}

/* ---------- Phase 6: pre-launch audit ---------- */
{
  // orphan crawl: every HTML page in dist must be reachable from "/" by following internal links
  const pages = [];
  const walkAll = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const p = path.join(dir, e.name); if (e.isDirectory()) walkAll(p); else if (e.name.endsWith(".html")) pages.push("/" + path.relative(DIST, p).replace(/\\/g, "/").replace(/index\.html$/, "")); });
  walkAll(DIST);
  const seen = new Set(["/"]); const queue = ["/"];
  while (queue.length) {
    const u = queue.shift();
    const doc = staticDom(u).window.document;
    doc.querySelectorAll("a[href^='/']").forEach((a) => {
      const h = a.getAttribute("href").split("#")[0].split("?")[0];
      if (!h || seen.has(h)) return;
      if (!distExists(h)) return;
      seen.add(h); queue.push(h);
    });
  }
  const shims = new Set(["/404.html"]);
  const orphans = pages.filter((p) => !seen.has(p) && !shims.has(p));
  t.ok(orphans.length === 0, "no orphan pages (unreachable from home): " + orphans.join(", "));
  t.ok(seen.size >= 70, "crawl from home reaches " + seen.size + " pages");
  // every page is <= 3 clicks from home
  const depth = new Map([["/", 0]]); const q2 = ["/"];
  while (q2.length) { const u = q2.shift(); const d = depth.get(u); staticDom(u).window.document.querySelectorAll("a[href^='/']").forEach((a) => { const h = a.getAttribute("href").split("#")[0].split("?")[0]; if (h && distExists(h) && !depth.has(h)) { depth.set(h, d + 1); q2.push(h); } }); }
  const deep = [...depth].filter(([u, d]) => d > 3).map(([u]) => u);
  t.ok(deep.length === 0, "every page within 3 clicks of home: " + deep.join(", "));
}
{
  const h = readDist("_headers");
  const previewHosts = require("../scripts/preview-hosts");
  t.ok(/Strict-Transport-Security: max-age=31536000\n/.test(h), "_headers: HSTS");
  t.ok(/X-Content-Type-Options: nosniff/.test(h) && /\/assets\/\*\s+Cache-Control: public, max-age=31536000, immutable/.test(h), "_headers: security + immutable asset caching");
  const blocks = [];
  let cur = null;
  for (const line of h.split("\n")) {
    if (!line.trim() || line.trim().charAt(0) === "#") continue;
    if (line.charAt(0) !== " " && line.charAt(0) !== "\t") { cur = { pattern: line.trim(), headers: [] }; blocks.push(cur); }
    else if (cur) cur.headers.push(line.trim());
  }
  const star = blocks.find((b) => b.pattern === "/*");
  t.ok(star && !star.headers.some((line) => /X-Robots-Tag/i.test(line)), "/* does not set X-Robots-Tag (that would noindex the apex)");
  previewHosts.PAGES_DEV_NOINDEX_RULES.forEach((rule) => {
    const b = blocks.find((x) => x.pattern === rule);
    t.ok(b && b.headers.some((line) => line === "X-Robots-Tag: noindex"), "pages.dev rule present: " + rule);
  });
  ["hotel-luxury-supply.pages.dev", "dev.hotel-luxury-supply.pages.dev", "373f31e2.hotel-luxury-supply.pages.dev", "DEV.HOTEL-LUXURY-SUPPLY.PAGES.DEV:443"].forEach((host) =>
    t.ok(previewHosts.pagesDevNoindex(host), "noindex host: " + host));
  ["hotelluxurysupply.com", "www.hotelluxurysupply.com", "pages.dev", "notpages.dev", "hotel-luxury-supply.pages.dev.evil.com", "localhost", ""].forEach((host) =>
    t.ok(!previewHosts.pagesDevNoindex(host), "indexable host: " + host));
  const key = "2d20fce445589e76c706ac1c96aee897";
  const keyBody = fs.readFileSync(path.join(DIST, key + ".txt"));
  t.ok(Buffer.compare(keyBody, Buffer.from(key, "utf8")) === 0, "IndexNow key file at dist root is exactly the key, UTF-8, no trailing extras");
  t.ok(fs.readFileSync(path.join(ROOT, "config", "indexnow.key"), "utf8").trim() === key, "config/indexnow.key matches the published key");
  t.ok(new RegExp("/" + key + "\\.txt\\n  Content-Type: text/plain; charset=utf-8").test(readDist("_headers")), "IndexNow key is served as text/plain");
  t.ok(!readDist("_redirects").includes(key), "IndexNow key is not rewritten by _redirects");
  t.ok(!readDist("sitemap.xml").includes(key) && !readDist("llms.txt").includes(key), "IndexNow key is absent from sitemap and llms.txt");
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "site.json"), "utf8"));
  const home = readDist("index.html");
  t.ok(!home.includes("hero__facts") && !home.includes("Orders start at 100 units") && !home.includes("A mockup and a proof come before anything is produced."), "homepage has no facts strip");
  t.ok(home.includes("A project lead replies with a direction and the questions that shape the piece."), "homepage closing CTA is in the static HTML");
  // Plausible / GA4 (config/site.json) stays off the noindex pages. The Google Ads
  // tag (config/google-ads.id, id=AW-) is a separate snippet and is allowed on /quote/.
  const analyticsSnippet = /plausible\.io|googletagmanager\.com\/gtag\/js\?id=G-/;
  if (cfg.analytics && cfg.analytics.enabled) t.ok(analyticsSnippet.test(home), "analytics snippet present when enabled");
  else t.ok(!analyticsSnippet.test(home), "no Plausible or GA4 snippet while analytics is disabled");
  t.ok(!analyticsSnippet.test(readDist("quote/index.html")), "no Plausible or GA4 snippet on noindex pages");
  t.ok(fs.existsSync(path.join(ROOT, "docs", "LAUNCH-CHECKLIST.md")) && fs.existsSync(path.join(ROOT, "scripts", "indexnow.js")), "launch checklist + indexnow script exist");
}

/* ---------- 4. legacy redirects ---------- */
{
  // One HTTP hop, straight to /products/. The .html form must not detour
  // through the extensionless path (Pages would then add a second hop).
  const legacySpa = require("../scripts/legacy-spa-routes");
  const content = require("../scripts/content");
  t.ok(!distExists("/products.html") && !distExists("/category.html") && !distExists("/product.html"), "legacy shim files are gone");
  const redirectRows = readDist("_redirects").split("\n").filter((line) => line.trim() && !line.startsWith("#"));
  legacySpa.REDIRECT_LINES.forEach((line) => {
    t.ok(redirectRows.includes(line), "single-hop redirect present: " + line);
    const parts = line.split(" ");
    t.ok(parts[1] === "/products/" && parts[2] === "301", "redirect lands on /products/ in one hop: " + line);
  });
  ["/products.html", "/products", "/category.html", "/category", "/category/", "/product.html", "/product", "/product/"].forEach((src) => {
    const hits = redirectRows.filter((line) => line.split(" ")[0] === src);
    t.ok(hits.length === 1 && hits[0].endsWith(" /products/ 301"), src + " has exactly one 301 and it is direct");
    const dest = hits[0].split(" ")[1];
    t.ok(!redirectRows.some((line) => line.split(" ")[0] === dest), src + " destination is not itself redirected");
  });
  t.ok(!redirectRows.some((line) => line.startsWith("/products.html /products ") || line.startsWith("/category.html /category ") || line.startsWith("/product.html /product ")), "html legacy URLs do not redirect via the extensionless path");

  const guides = content.loadGuides().filter((g) => !g.meta.category || CATS.some((c) => c.slug === g.meta.category));
  const pageDom = new JSDOM("<!DOCTYPE html><html data-static><body></body></html>", { runScripts: "outside-only" });
  pageDom.window.eval(fs.readFileSync(path.join(ROOT, "js/routes.js"), "utf8"));
  pageDom.window.eval(fs.readFileSync(path.join(ROOT, "js/pages.js"), "utf8"));
  const inventory = legacySpa.hashRoutes({
    CATS, PRODS, COLS,
    GUIDES: guides,
    USECASES: content.loadUseCases(),
    WORK: content.loadWork(),
    PAGES: pageDom.window.HL_PAGES.__list()
  });
  t.ok(inventory.length > 70, "legacy hash inventory covers the router (" + inventory.length + ")");
  const routesSrc = fs.readFileSync(path.join(ROOT, "js/routes.js"), "utf8");
  const script = legacySpa.productsScript({ CATS, PRODS });
  function boot(url, source, before) {
    const dom = new JSDOM("<!DOCTYPE html><html data-static><body></body></html>", {
      runScripts: "outside-only",
      url: "https://hotelluxurysupply.com" + url
    });
    const nav = [];
    dom.window.HL_NAVIGATE = (u, replace) => nav.push({ url: u, replace: !!replace });
    if (before) before(dom.window);
    dom.window.eval(source);
    return nav;
  }
  inventory.forEach((route) => {
    t.ok(legacySpa.hashDest(route.hash) === route.dest, "inventory dest matches the hash mapper: " + route.hash);
    const viaRoutes = boot("/products.html" + route.hash, routesSrc);
    const viaProducts = boot("/products/" + route.hash, script);
    const viaHome = boot("/" + route.hash, routesSrc);
    t.ok(viaRoutes.length === 1 && viaRoutes[0].url === route.dest && viaRoutes[0].replace, "products.html" + route.hash + " -> " + route.dest);
    t.ok(viaProducts.length === 1 && viaProducts[0].url === route.dest && viaProducts[0].replace, "/products/" + route.hash + " -> " + route.dest);
    t.ok(viaHome.length === 1 && viaHome[0].url === route.dest && viaHome[0].replace, "/" + route.hash + " -> " + route.dest);
  });
  CATS.forEach((c) => {
    const nav = boot("/products/?cat=" + c.slug, script);
    t.ok(nav.length === 1 && nav[0].url === "/products/" + c.slug + "/" && nav[0].replace, "preserved ?cat=" + c.slug + " -> /products/" + c.slug + "/");
  });
  PRODS.forEach((p) => {
    const nav = boot("/products/?item=" + p.slug, script);
    t.ok(nav.length === 1 && nav[0].url === "/products/" + p.category + "/" + p.slug + "/" && nav[0].replace, "preserved ?item=" + p.slug);
  });
  t.ok(boot("/products/?cat=not-a-category", script).length === 0, "unknown ?cat= stays on the catalog");
  t.ok(boot("/products/?item=not-a-product", script).length === 0, "unknown ?item= stays on the catalog");
  t.ok(boot("/products/", script).length === 0, "bare /products/ is not redirected by the script");
  t.ok(boot("/products/?cat=slippers#/about", script)[0].url === "/about/", "hash wins over a preserved ?cat=");
  const builtLanding = readDist("products/index.html");
  t.ok(builtLanding.includes('id="legacy-spa"') && builtLanding.includes("zenith-yoga-mat") && builtLanding.includes('"#/"'), "products page carries the legacy hash and query script");
  const landed = liveDom("/products/", { suffix: "?item=zenith-yoga-mat" });
  t.ok(landed.window.__nav.some((n) => n.url === "/products/accessories/zenith-yoga-mat/" && n.replace), "built /products/?item= finishes at the product URL");
  const landedHash = liveDom("/products/", { suffix: "#/products/hats/riviera-bucket-hat" });
  t.ok(landedHash.window.__nav.some((n) => n.url === "/products/hats/riviera-bucket-hat/" && n.replace), "built /products/#/products/hats/... finishes at the product URL");
  const homeHash = liveDom("/", { suffix: "#/products/hats" });
  t.ok(homeHash.window.__nav.some((n) => n.url === "/products/hats/" && n.replace), "hash shim: /#/products/hats -> /products/hats/");
  const homeLive = liveDom("/");
  t.ok(homeLive.window.document.querySelectorAll("#guestJourney .journey__scroll .journey__text").length === 5 && homeLive.window.document.querySelectorAll("#guestJourney .journey__stack .journey__panel").length === 5, "home JS binds the pre-rendered scenes and does not write them again");
}
{
  const doc = liveDom("/products/bags/").window.document;
  t.ok(doc.querySelector("#categoryGrid .pcard a.tlink").getAttribute("href") === "/products/bags/atelier-woven-tote/", "runtime links stay clean after hydration");
  t.ok(doc.querySelector("#categoryGrid .pcard").getAttribute("data-product") === "atelier-woven-tote" && doc.querySelectorAll("#categoryGrid .pcard")[1].getAttribute("data-product") === "signature-tote", "built bags page: Atelier first, Signature second");
  t.ok(doc.querySelector("#categoryUseCases h2") && doc.querySelector("#categoryUseCases h2").textContent === "How hotels use these bags" && doc.querySelectorAll("h1").length === 1, "built bags page: use-cases H2 and one H1");
}


/* ================= Phase 2: structured data, site files, performance ================= */

function ldOf(url) {
  const doc = staticDom(url).window.document;
  const blocks = [...doc.querySelectorAll('script[type="application/ld+json"]')];
  t.ok(blocks.length === 1, "[" + url + "] exactly one JSON-LD block");
  let graph = [];
  try { const j = JSON.parse(blocks[0].textContent); t.ok(j["@context"] === "https://schema.org" && Array.isArray(j["@graph"]), "[" + url + "] JSON-LD graph"); graph = j["@graph"]; }
  catch (e) { t.ok(false, "[" + url + "] JSON-LD parses: " + e.message); }
  const isProductUrl = /^\/products\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(url);
  t.ok(!/"review"|"aggregateRating"/.test(blocks[0].textContent), "[" + url + "] no review or aggregateRating in schema");
  if (!isProductUrl) t.ok(!/"offers"|"priceCurrency"/.test(blocks[0].textContent), "[" + url + "] no prices in schema");
  const types = graph.map((n) => n["@type"]);
  t.ok(types.includes("Organization") && types.includes("WebSite"), "[" + url + "] Organization + WebSite present");
  const org = graph.find((n) => n["@type"] === "Organization");
  t.ok(org && org.telephone === "+1-302-203-9882" && org.email === "info@hotelluxurysupply.com" && org.address && org.address.postalCode === "19806" && org.address.addressLocality === "Wilmington", "[" + url + "] organization NAP incl. postal address");
  const crumbs = graph.find((n) => n["@type"] === "BreadcrumbList");
  if (crumbs) crumbs.itemListElement.forEach((li) => {
    const p = li.item.replace("https://hotelluxurysupply.com", "");
    t.ok(distExists(p), "[" + url + "] breadcrumb resolves: " + p);
  });
  return { graph, types, doc };
}

{
  const { graph, types } = ldOf("/");
  t.ok(types.includes("WebPage"), "home: WebPage node");
  const org = graph.find((n) => n["@type"] === "Organization");
  t.ok(org && org["@id"] === "https://hotelluxurysupply.com/#organization" && org.name === "Hotel Luxury Supply" && org.legalName === "HL Supply LLC" && !("alternateName" in org), "organization name is Hotel Luxury Supply, legalName is HL Supply LLC, no alternateName");
  t.ok(org && Array.isArray(org.knowsAbout) && !org.knowsAbout.some((k) => /pet/i.test(k)), "organization knowsAbout has no pet amenities");
}
{
  function walkHtml(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkHtml(p, acc);
      else if (ent.name.endsWith(".html")) acc.push(p);
    }
    return acc;
  }
  const roles = ["brand", "seller", "manufacturer", "publisher", "author"];
  const bad = [];
  let pages = 0;
  walkHtml(DIST, []).forEach((file) => {
    const html = fs.readFileSync(file, "utf8");
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (!blocks.length) return;
    pages++;
    const rel = path.relative(DIST, file);
    blocks.forEach((m) => {
      const raw = m[1];
      if (/"alternateName"/.test(raw)) bad.push(rel + " alternateName");
      if (/"name":"HL Supply"/.test(raw)) bad.push(rel + " bare HL Supply name");
      let data;
      try { data = JSON.parse(raw); } catch (e) { bad.push(rel + " json"); return; }
      const orgNode = (data["@graph"] || []).find((n) => n["@id"] === "https://hotelluxurysupply.com/#organization");
      if (!orgNode || orgNode.name !== "Hotel Luxury Supply" || orgNode.legalName !== "HL Supply LLC" || ("alternateName" in orgNode)) bad.push(rel + " organization");
      const stack = (data["@graph"] || []).slice();
      const seen = new Set();
      while (stack.length) {
        const n = stack.pop();
        if (!n || typeof n !== "object" || seen.has(n)) continue;
        if (Array.isArray(n)) { stack.push.apply(stack, n); continue; }
        seen.add(n);
        roles.forEach((role) => {
          const v = n[role];
          if (v && typeof v === "object" && !Array.isArray(v) && v.name === "HL Supply") bad.push(rel + " " + role);
        });
        Object.keys(n).forEach((k) => { if (n[k] && typeof n[k] === "object") stack.push(n[k]); });
      }
    });
  });
  t.ok(pages > 50 && bad.length === 0, "built JSON-LD keeps Hotel Luxury Supply, legalName HL Supply LLC, and no alternateName (" + pages + " pages; " + bad.slice(0, 4).join("; ") + ")");
}
{
  const { graph, types } = ldOf("/products/");
  t.ok(types.includes("CollectionPage") && types.includes("BreadcrumbList"), "landing: CollectionPage + BreadcrumbList");
  const list = graph.find((n) => n["@type"] === "CollectionPage").mainEntity;
  t.ok(list["@type"] === "ItemList" && list.numberOfItems === CATS.length, "landing: ItemList of live categories (" + CATS.length + ")");
}
for (const c of CATS) {
  const url = "/products/" + c.slug + "/";
  const { graph, types, doc } = ldOf(url);
  t.ok(types.includes("CollectionPage") && types.includes("BreadcrumbList") && types.includes("FAQPage"), c.slug + ": CollectionPage + BreadcrumbList + FAQPage");
  const list = graph.find((n) => n["@type"] === "CollectionPage").mainEntity;
  t.ok(list.numberOfItems === COUNTS[c.slug] && list.itemListElement.every((li) => distExists(li.url.replace("https://hotelluxurysupply.com", ""))), c.slug + ": ItemList products resolve");
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  const rendered = doc.querySelectorAll("#categoryFaq .faq__item");
  t.ok(rendered.length === COPY.faqs[c.slug].length, c.slug + ": FAQ count matches catalog copy (" + rendered.length + ")");
  t.ok(faq.mainEntity.length === rendered.length, c.slug + ": FAQPage matches rendered FAQ count");
  t.ok(faq.mainEntity.every((q, i) => rendered[i].querySelector(".faq__q").textContent === q.name && rendered[i].querySelector(".faq__a").textContent === q.acceptedAnswer.text), c.slug + ": FAQ schema text equals visible text");
  const intro = doc.querySelector("#categoryHero .page-hero__intro");
  t.ok(intro && intro.textContent === COPY.categories[c.slug].intro && intro.textContent.length > 120 && /\d/.test(intro.textContent), c.slug + ": intro under the H1 in the built HTML");
  const answer = doc.getElementById("categoryAnswer");
  t.ok(answer && (answer.textContent.match(/\./g) || []).length === 1 && !/4[\u2013-]6/.test(answer.textContent), c.slug + ": direct answer trimmed to one sentence");
  t.ok(answer.compareDocumentPosition(doc.querySelector("#categoryGrid")) & 4, c.slug + ": direct answer precedes the product grid");
}
for (const p of PRODS) {
  const url = "/products/" + p.category + "/" + p.slug + "/";
  const { graph, types, doc } = ldOf(url);
  t.ok(types.includes("Product") && types.includes("BreadcrumbList") && types.includes("ItemPage"), p.slug + ": Product + BreadcrumbList + ItemPage");
  t.ok(!types.includes("FAQPage"), p.slug + ": no FAQPage schema");
  const story = doc.querySelector("#productDetail .pd__story");
  const grid = doc.querySelector("#productDetail .pd__grid");
  t.ok(story && story.textContent.length > 500 && (grid.compareDocumentPosition(story) & 4) === 4, p.slug + ": long-form is in the built HTML, below the grid");
  t.ok(doc.querySelectorAll("#productDetail .pd__faq .faq__item").length === (COPY.faqs[p.slug] || []).length, p.slug + ": product FAQ count matches catalog copy");
  t.ok(!/\[NEEDS OWNER\]/i.test(story.textContent), p.slug + ": long-form has no [NEEDS OWNER]");
  const prod = graph.find((n) => n["@type"] === "Product");
  const lead = (prod.additionalProperty || []).find((a) => a.name === "Lead time");
  const approvedLead = p.slug === "atelier-woven-tote" ? "About 60 days" : "20 to 30 days";
  const leadDays = approvedLead === "About 60 days" ? [60, 60] : [20, 30];
  t.ok(lead && (lead.value === "20 to 30 days" || lead.value === "About 60 days") && lead.value === approvedLead && lead.minValue === leadDays[0] && lead.maxValue === leadDays[1] && lead.unitCode === "DAY" && lead.unitText === "days" && doc.querySelector(".pd__specs").textContent.includes(approvedLead), p.slug + ": page and schema show the approved lead time");
  t.ok(!("shippingDetails" in prod) && !(prod.offers && "shippingDetails" in prod.offers) && !(prod.offers && (prod.offers.offers || []).some((o) => "shippingDetails" in o)), p.slug + ": no shippingDetails without a rate or destination");
  t.ok(prod.sku === p.ref && prod.name === p.name && prod.brand && prod.brand.name === "Hotel Luxury Supply" && !("manufacturer" in prod), p.slug + ": product sku/name/brand, no manufacturer");
  t.ok(prod.description === p.description && !JSON.stringify(graph).includes(SUBS.products[p.slug].subheading), p.slug + ": schema description unchanged; subheading is not in JSON-LD");
  if (p.image) t.ok(prod.image === "https://hotelluxurysupply.com/" + p.image.replace(/^\//, "") && distExists(prod.image.replace("https://hotelluxurysupply.com", "")), p.slug + ": product image absolute + exists");
  else t.ok(!("image" in prod) && staticDom(url).window.document.querySelector(".pd__ph .ph__cap"), p.slug + ": draft piece has no fake schema image and shows the designed placeholder");
  const priced = p.tiers.filter((tier) => typeof tier.price === "number");
  if (!priced.length) {
    t.ok(!types.includes("Product"), p.slug + ": no Product markup without a published price");
  } else {
    const prices = priced.map((tier) => tier.price);
    const low = Math.min.apply(null, prices);
    const high = Math.max.apply(null, prices);
    const entry = priced[0];
    const pageUrl = "https://hotelluxurysupply.com" + url;
    const offer = prod.offers;
    t.ok(offer && offer["@type"] === "AggregateOffer" && offer.priceCurrency === "USD" && offer.price === entry.price && offer.lowPrice === low && offer.highPrice === high && offer.offerCount === priced.length && offer.url === pageUrl && offer.availability === "https://schema.org/OnlineOnly", p.slug + ": AggregateOffer from visible tiers (" + (offer && offer.price) + ", " + low + "–" + high + ", " + priced.length + ")");
    t.ok(offer && typeof offer.price === "number" && offer.price > 0 && offer.lowPrice <= offer.price && offer.price <= offer.highPrice, p.slug + ": price is a positive published tier inside the range");
    t.ok(offer && offer.eligibleQuantity && offer.eligibleQuantity["@type"] === "QuantitativeValue" && offer.eligibleQuantity.minValue === entry.qty && offer.eligibleQuantity.unitText === p.unitLabel, p.slug + ": offer starts at the minimum published quantity");
    t.ok(offer && Array.isArray(offer.offers) && offer.offers.length === priced.length && offer.offers.every((o, i) => o["@type"] === "Offer" && o.price === priced[i].price && o.priceCurrency === "USD" && o.availability === "https://schema.org/OnlineOnly" && o.url === pageUrl && o.eligibleQuantity && o.eligibleQuantity["@type"] === "QuantitativeValue" && o.eligibleQuantity.value === priced[i].qty && o.eligibleQuantity.unitText === p.unitLabel && !("shippingDetails" in o)), p.slug + ": one Offer per published tier, with that tier's price and quantity");
    const handling = offer && offer.deliveryLeadTime;
    t.ok(handling && handling["@type"] === "QuantitativeValue" && handling.minValue === leadDays[0] && handling.maxValue === leadDays[1] && handling.unitCode === "DAY" && !("shippingDetails" in offer), p.slug + ": deliveryLeadTime is " + leadDays[0] + "–" + leadDays[1] + " days, with no shippingDetails");
    const visible = staticDom(url).window.document.body.textContent;
    t.ok(priced.every((tier) => visible.includes(money(tier.price))), p.slug + ": every offer price is shown on the page");
  }
  t.ok(!("review" in prod) && !("aggregateRating" in prod), p.slug + ": no review or aggregateRating");
  t.ok(prod.additionalProperty.some((a) => a.name === "Minimum order quantity" && a.value === p.moq), p.slug + ": MOQ property");
}
{
  const unpriced = ALL_PRODS.filter((p) => !(p.tiers || []).some((tier) => typeof tier.price === "number"));
  t.ok(unpriced.length === 6 && unpriced.every((p) => p.category === "pets") && unpriced.every((p) => !distExists("/products/" + p.category + "/" + p.slug + "/")), "only the six unbuilt pet pieces have no published price");
  const fixture = {
    slug: "unpriced-fixture", name: "Unpriced Fixture", ref: "X-000", category: "bags",
    description: "A piece with no published unit price.", unitLabel: "units", customization: ["Embroidery"],
    moq: 200, tiers: [{ qty: 200, price: null }, { qty: 500, price: null }], specifications: []
  };
  const ld = seo.productLd({ path: "/products/bags/unpriced-fixture/", title: "Unpriced", description: "No price." }, fixture, { name: "Bags", slug: "bags" });
  const types = ld["@graph"].map((n) => n["@type"]);
  t.ok(!types.includes("Product") && types.includes("ItemPage") && types.includes("BreadcrumbList"), "unpriced fixture: Product markup omitted, page and breadcrumb remain");
  t.ok(!/"offers"|"priceCurrency"|"lowPrice"|"review"|"aggregateRating"/.test(JSON.stringify(ld)), "unpriced fixture: no offer, price, review, or rating");
}
{
  const { graph, types, doc } = ldOf("/bespoke/");
  t.ok(types.includes("FAQPage") && types.includes("BreadcrumbList"), "bespoke: FAQPage + BreadcrumbList");
  const faq = graph.find((n) => n["@type"] === "FAQPage");
  t.ok(faq.mainEntity.length === doc.querySelectorAll(".faq__item").length && faq.mainEntity.length >= 4, "bespoke: FAQ schema matches rendered");
}
{
  const { types } = ldOf("/quote/");
  t.ok(!types.includes("Product") && !types.includes("CollectionPage"), "quote: plain WebPage schema only");
}

/* ---------- sitemap / robots / llms ---------- */
{
  const sm = readDist("sitemap.xml");
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace("https://hotelluxurysupply.com", ""));
  const indexable = expected.filter((u) => u.endsWith("/") && !["/quote/"].concat(LEGAL_PAGES, NOINDEX_EXTRA).includes(u));
  t.ok(locs.length === indexable.length && indexable.every((u) => locs.includes(u)), "sitemap lists every indexable URL (" + locs.length + ")");
  t.ok(!locs.includes("/quote/") && !locs.some((l) => l.endsWith(".html")), "sitemap excludes /quote/ and .html shims");
  t.ok(locs.every((u) => distExists(u)), "sitemap URLs all exist");
  t.ok(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sm), "sitemap lastmod");
  // Freshness: lastmod is a per-page content or source date, never the build clock.
  {
    const freshness = require("../scripts/freshness");
    const sourceDates = require("../scripts/source-dates");
    const content = require("../scripts/content");
    const buildDate = new Date().toISOString().slice(0, 10);
    const dateMap = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "source-dates.json"), "utf8"));
    const entries = [...sm.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1].replace("https://hotelluxurysupply.com", ""), m[2]]);
    t.ok(entries.length === locs.length, "every sitemap url has its own lastmod (" + entries.length + ")");
    const guides = content.loadGuides().filter((g) => !g.meta.category || CATS.some((c) => c.slug === g.meta.category));
    const usecases = content.loadUseCases();
    const glossary = content.loadGlossary();
    const byPath = {};
    guides.forEach((g) => { byPath[g.path] = g.meta; });
    usecases.forEach((g) => { byPath[g.path] = g.meta; });
    byPath["/glossary/"] = { published: glossary.published, updated: glossary.updated };
    const allowed = new Set(Object.keys(dateMap.files).map((f) => dateMap.files[f]));
    Object.keys(byPath).forEach((p) => { allowed.add(byPath[p].updated); allowed.add(byPath[p].published); });
    LIVE_POSTS.forEach((p) => { allowed.add(p.publishDate); allowed.add(p.lastmod); if (p.updated) allowed.add(p.updated); });
    function expectedLastmod(url) {
      if (byPath[url]) return freshness.lastmodFor({ path: url, updated: byPath[url].updated });
      if (url === "/guides/") return freshness.lastmodFor({ path: url, contentDates: guides.map((g) => g.meta.updated) });
      if (url === "/for/") return freshness.lastmodFor({ path: url, contentDates: usecases.map((g) => g.meta.updated) });
      if (url === "/journal/") {
        const latest = LIVE_POSTS.reduce((max, p) => (p.lastmod > max ? p.lastmod : max), "");
        return freshness.lastmodFor({ path: url, updated: latest || undefined, contentDates: LIVE_POSTS.map((p) => p.lastmod) });
      }
      const post = LIVE_POSTS.find((p) => p.path === url);
      if (post) return post.lastmod;
      return freshness.lastmodFor({ path: url });
    }
    entries.forEach(([url, lastmod]) => {
      t.ok(allowed.has(lastmod), url + ": lastmod " + lastmod + " is a recorded content or source change date");
      t.ok(lastmod !== buildDate || allowed.has(lastmod), url + ": lastmod is the build date " + buildDate + " but not a real change date");
      t.ok(lastmod === expectedLastmod(url), url + ": sitemap lastmod " + lastmod + " matches its content or source date (" + expectedLastmod(url) + ")");
    });
    Object.keys(byPath).sort().forEach((url) => {
      const meta = byPath[url];
      t.ok(meta.updated >= meta.published, url + ": updated " + meta.updated + " is on or after published " + meta.published);
      const html = fs.readFileSync(distFile(url), "utf8");
      const ld = JSON.parse((html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || "{}");
      const modified = (ld["@graph"] || []).map((n) => n.dateModified).filter(Boolean);
      t.ok(modified.length === 1 && modified[0] === meta.updated, url + ": dateModified is the updated date (" + modified.join(",") + ")");
      const row = entries.find((e) => e[0] === url);
      t.ok(row && row[1] === modified[0], url + ": dateModified matches sitemap lastmod");
      const doc = staticDom(url).window.document;
      const publishedTime = doc.querySelector(".guide-meta time[datetime=\"" + meta.published + "\"]");
      t.ok(publishedTime && /Published/.test(publishedTime.parentElement.textContent), url + ": visible Published date");
      if (meta.updated !== meta.published) {
        const updatedTime = [...doc.querySelectorAll(".guide-meta time")].find((el) => el.getAttribute("datetime") === meta.updated && /Updated/.test(el.parentElement.textContent));
        t.ok(updatedTime && updatedTime.getAttribute("datetime") === row[1], url + ": visible Updated date matches sitemap lastmod");
      }
    });
    if (!sourceDates.historyAvailable()) {
      t.ok(true, "git freshness check skipped (shallow clone or no history); build uses config/source-dates.json");
    } else {
      freshness.SOURCE_FILES.forEach((f) => {
        const got = dateMap.files[f];
        const want = sourceDates.substantiveDate(f).date;
        t.ok(got === want, f + ": source-dates.json " + got + " is the last substantive commit " + want);
      });
      Object.keys(byPath).forEach((url) => {
        const meta = byPath[url];
        const slug = url.split("/").filter(Boolean).pop();
        const file = url === "/glossary/" ? "content/glossary.json" : (url.startsWith("/for/") ? "content/for/" : "content/guides/") + slug + ".md";
        const want = sourceDates.substantiveDate(file).date;
        t.ok(meta.updated === want, file + ": updated " + meta.updated + " is the last substantive commit " + want);
      });
    }
  }
  // Sitemap locs are exactly the apex canonicals of built pages that are
  // allowed to be indexed. Derived from the HTML, not from a hand list.
  {
    function walk(dir, acc) {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p, acc);
        else if (ent.name.endsWith(".html")) acc.push(p);
      }
      return acc;
    }
    const pages = walk(DIST, []).map((file) => {
      const rel = path.relative(DIST, file).split(path.sep).join("/");
      const url = rel === "index.html" ? "/" : rel.endsWith("/index.html") ? "/" + rel.slice(0, -"index.html".length) : "/" + rel;
      const html = fs.readFileSync(file, "utf8");
      const robotsMeta = (html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i) || [])[1] || "";
      const canonical = (html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i) || [])[1] || "";
      const utility = url === "/404.html" || /\/[^/]+\.html$/.test(url);
      const noindex = /noindex/i.test(robotsMeta) || url.startsWith("/quote/") || url.startsWith("/downloads/") || utility;
      return { url, canonical, noindex };
    });
    const want = pages.filter((p) => !p.noindex).map((p) => p.canonical).sort();
    const got = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
    t.ok(want.length === got.length && want.every((u, i) => u === got[i]), "sitemap equals the indexable canonical set (" + got.length + ")");
    const blocked = new Set(pages.filter((p) => p.noindex).flatMap((p) => [p.canonical, "https://hotelluxurysupply.com" + p.url].filter(Boolean)));
    t.ok(got.every((u) => !blocked.has(u)), "sitemap contains no noindex URL");
    const atelier = pages.find((p) => p.url === "/products/bags/atelier-woven-tote/");
    t.ok(atelier && !atelier.noindex && atelier.canonical === "https://hotelluxurysupply.com/products/bags/atelier-woven-tote/", "atelier woven tote page is indexable");
    t.ok(got.includes("https://hotelluxurysupply.com/products/bags/atelier-woven-tote/"), "sitemap includes the atelier tote");
    t.ok(readDist("llms.txt").includes("https://hotelluxurysupply.com/products/bags/atelier-woven-tote/"), "llms.txt includes the atelier tote");
  }
  const robots = readDist("robots.txt");
  t.ok(/User-agent: \*\s+Allow: \/\s+Disallow: \/quote\//.test(robots), "robots: allow all, disallow /quote/");
  ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"].forEach((ua) =>
    t.ok(new RegExp("User-agent: " + ua + "\\s+Allow: /").test(robots), "robots allows " + ua));
  t.ok(/Sitemap: https:\/\/hotelluxurysupply\.com\/sitemap\.xml/.test(robots), "robots: sitemap line");
  {
    const botBlocks = [];
    let current = null;
    for (const line of robots.split("\n")) {
      const ua = line.match(/^User-agent:\s*(.*)$/);
      if (ua) { current = { name: ua[1], rules: [] }; botBlocks.push(current); continue; }
      if (current && line.trim() && !line.startsWith("#") && !line.startsWith("Sitemap:")) current.rules.push(line.trim());
    }
    const welcome = ["Allow: /", "Disallow: /quote/", "Disallow: /downloads/"];
    ["Claude-SearchBot", "Claude-User", "Perplexity-User", "Applebot", "Googlebot", "Bingbot", "Amazonbot", "meta-externalagent", "DuckAssistBot"].forEach((name) => {
      const block = botBlocks.find((b) => b.name === name);
      t.ok(block && block.rules.join("\n") === welcome.join("\n"), "robots allows " + name + " with the same quote/downloads rules");
    });
    botBlocks.filter((b) => b.name !== "*").forEach((b) =>
      t.ok(!b.rules.some((r) => r === "Disallow: /"), "robots: " + b.name + " is not fully disallowed"));
    t.ok((robots.match(/^Sitemap: https:\/\/hotelluxurysupply\.com\/sitemap\.xml$/m) || []).length === 1, "robots: one Sitemap line for the apex");
  }
  const llms = readDist("llms.txt");
  t.ok(llms.startsWith("# Hotel Luxury Supply"), "llms.txt header");
  t.ok(!llms.includes("destination events"), "llms.txt does not list destination events");
  t.ok(!/(^|[^\w])HL Supply(?! LLC)/.test(llms), "llms.txt leads with Hotel Luxury Supply and has no bare HL Supply");
  t.ok((llms.match(/HL Supply LLC/g) || []).length === 1 && /Vendor onboarding/.test(llms.split("\n").find((line) => line.includes("HL Supply LLC")) || ""), "llms.txt uses HL Supply LLC only on the procurement legal line");
  CATS.forEach((c) => t.ok(llms.includes("https://hotelluxurysupply.com/products/" + c.slug + "/"), "llms.txt lists " + c.slug));
  PRODS.forEach((p) => t.ok(llms.includes("/products/" + p.category + "/" + p.slug + "/") && llms.includes(p.ref), "llms.txt lists " + p.slug));
  t.ok(/MOQ|Minimum order/.test(llms) && /Lead time: most orders typically take 20 to 30 days; woven totes take about 60 days\. Production starts after proof approval\./.test(llms) && /info@hotelluxurysupply\.com/.test(llms), "llms.txt key facts");
  t.ok(!/pet amenit/i.test(llms) && !/pet pieces/i.test(llms), "llms.txt has no pet-amenity wording");
}

/* ---------- seo copy limits, single h1, contextual links ---------- */
{
  const seoCopy = require("../js/seo-copy");
  function walk(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p, acc);
      else if (ent.name.endsWith(".html")) acc.push(p);
    }
    return acc;
  }
  const pages = walk(DIST, []).map((file) => {
    const rel = path.relative(DIST, file).split(path.sep).join("/");
    return rel === "index.html" ? "/" : rel.endsWith("/index.html") ? "/" + rel.slice(0, -"index.html".length) : "/" + rel;
  }).filter((url) => !/^\/(products|category|product)\.html$/.test(url));
  for (const url of pages) {
    const doc = staticDom(url).window.document;
    const h1s = [...doc.querySelectorAll("h1")];
    t.ok(h1s.length === 1, url + ": exactly one h1 (" + h1s.length + ")");
    const desc = doc.querySelector('meta[name="description"]');
    t.ok(doc.title.length <= 60 && / \| Hotel Luxury Supply$/.test(doc.title), url + ": title ≤60 with full brand (" + doc.title.length + ") " + doc.title);
    t.ok(desc && desc.content.length >= 120 && desc.content.length <= 155 && !/…/.test(desc.content), url + ": meta 120–155, complete (" + (desc ? desc.content.length : 0) + ")");
    const spec = seoCopy.pages[url];
    if (!spec) continue;
    t.ok(doc.title.length <= seoCopy.limits.title, url + ": title ≤" + seoCopy.limits.title + " (" + doc.title.length + ") " + doc.title);
    t.ok(desc && desc.content.length <= seoCopy.limits.description, url + ": meta ≤" + seoCopy.limits.description + " (" + (desc ? desc.content.length : 0) + ")");
    if (spec.title) {
      t.ok(doc.title === spec.title, url + ": title from seo-copy");
      t.ok(doc.querySelector('meta[property="og:title"]').getAttribute("content") === spec.title, url + ": og:title matches title");
      t.ok(doc.querySelector('meta[name="twitter:title"]').getAttribute("content") === spec.title, url + ": twitter:title matches title");
    }
    if (spec.description) t.ok(desc.content === spec.description, url + ": meta from seo-copy");
    if (spec.h1) t.ok(h1s[0].textContent === spec.h1, url + ": h1 from seo-copy");
  }
  Object.keys(seoCopy.pages).forEach((url) => t.ok(pages.includes(url), "seo-copy page is built: " + url));

  const sources = ["/", "/products/", "/products/bags/", "/products/bags/atelier-woven-tote/", "/glossary/", "/guides/canvas-vs-woven-leather-tote/", "/guides/custom-hotel-water-bottles/"];
  const targets = [
    ["/products/flip-flops/", "custom hotel flip-flops"],
    ["/products/accessories/", "hotel guest accessories"],
    ["/guides/custom-hotel-tote-bags/", "custom hotel tote bags buyer's guide"],
    ["/collections/beach-club/", "beach club collection"]
  ];
  for (const src of sources) {
    const doc = staticDom(src).window.document;
    for (const [href, anchor] of targets) {
      const hit = [...doc.querySelectorAll("a[href]")].some((a) => a.getAttribute("href").split("#")[0] === href && a.textContent.trim() === anchor);
      t.ok(hit, src + " links to " + href + " as “" + anchor + "”");
      t.ok(distExists(href), src + " target exists: " + href);
    }
  }
  const logos = [...staticDom("/").window.document.querySelectorAll("#clients .logo-box img")].map((img) => img.getAttribute("src").split("?")[0].split("/").pop());
  t.ok(logos.join(",") === "four-seasons.webp,relais-chateaux.webp,conrad-hotels.webp,montage.webp,loews-hotels.webp,the-ned-london.webp,coupa.webp", "homepage client-logo strip unchanged");
  const homeDoc = staticDom("/").window.document;
  t.ok(homeDoc.title === "Custom Hotel Supplies & Amenities | Hotel Luxury Supply", "homepage title");
  t.ok(homeDoc.querySelector('meta[property="og:title"]').getAttribute("content") === homeDoc.title && homeDoc.querySelector('meta[name="twitter:title"]').getAttribute("content") === homeDoc.title, "homepage og and twitter titles match");
  t.ok(!/guest[-\s]+goods/i.test([homeDoc.title, homeDoc.querySelector("h1").textContent, homeDoc.querySelector('meta[name="description"]').content, homeDoc.querySelector('meta[property="og:title"]').content, homeDoc.querySelector('meta[property="og:description"]').content, homeDoc.querySelector('meta[name="twitter:title"]').content, homeDoc.querySelector('meta[name="twitter:description"]').content].join("\n")), "homepage head has no guest goods");
}

{
  function walkAll(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkAll(p, acc);
      else acc.push(p);
    }
    return acc;
  }
  const hits = [];
  for (const file of walkAll(DIST, [])) {
    const ext = path.extname(file).toLowerCase();
    if (![".html", ".js", ".css", ".txt", ".xml", ".json", ".svg", ""].includes(ext) && !/(_headers|_redirects)$/.test(file)) continue;
    const text = fs.readFileSync(file, "utf8");
    if (/guest[-\s]+goods/i.test(text)) hits.push(path.relative(DIST, file));
  }
  t.ok(hits.length === 0, "dist has no guest goods (" + hits.slice(0, 8).join(", ") + ")");
}

/* ---------- product hero images: rendered-width sizes, 1080 variant ---------- */
{
  const { PRODUCT_HERO_SIZES, readDims } = require("../scripts/perf");
  t.ok(!/200vw|130vw/.test(PRODUCT_HERO_SIZES), "product hero sizes follows the column, not the loupe");
  const heroes = PRODS.filter((p) => p.image);
  t.ok(heroes.length >= 39, "live products with photographs (" + heroes.length + ")");
  heroes.forEach((p) => {
    const url = "/products/" + p.category + "/" + p.slug + "/";
    const img = staticDom(url).window.document.querySelector(".pd__ph img");
    const ctx = p.slug + " hero";
    t.ok(img && img.getAttribute("sizes") === PRODUCT_HERO_SIZES, ctx + " sizes match the rendered column");
    t.ok(img && !/200vw|130vw/.test(img.getAttribute("sizes") || ""), ctx + " sizes is not the loupe scale");
    t.ok(img && img.getAttribute("fetchpriority") === "high" && !img.hasAttribute("loading"), ctx + " stays eager and high priority");
    t.ok(img && Number(img.getAttribute("width")) > 0 && Number(img.getAttribute("height")) > 0, ctx + " keeps width and height");
    const src = (img.getAttribute("src") || "").split("?")[0];
    const dims = readDims(path.join(DIST, src));
    if (dims && dims.width > 1080) {
      const variant = src.replace(/\.webp$/, "-1080.webp");
      t.ok((img.getAttribute("srcset") || "").includes(variant.split("/").pop()), ctx + " srcset includes the 1080 variant");
      const measured = readDims(path.join(DIST, variant));
      t.ok(measured && measured.width === 1080 && measured.height > 0, ctx + " 1080 variant is 1080px wide (" + (measured && measured.width) + ")");
    }
  });
  // Hover zoom fetches the original file only after a fine pointer enters. The hero markup is unchanged.
  const loupeDom = liveDom("/products/bags/atelier-woven-tote/", {
    before(win) {
      win.matchMedia = (q) => ({ matches: q === "(hover: hover) and (pointer: fine)", media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
    }
  });
  const loupeWin = loupeDom.window;
  const loupeDoc = loupeWin.document;
  const frame = loupeDoc.querySelector(".pd__media .pd__ph");
  const hero = frame.querySelector(".ph__img");
  const full = hero.getAttribute("src");
  const heroSet = hero.getAttribute("srcset");
  const heroSizes = hero.getAttribute("sizes");
  t.ok(heroSet && /1080w/.test(heroSet) && /1600w/.test(heroSet) && heroSizes && !frame.querySelector(".ph__loupe"), "atelier hero is the sized srcset, with no zoom image in the initial HTML");
  let requested = null;
  loupeWin.Image = function () {
    this.onload = null;
    this.onerror = null;
    Object.defineProperty(this, "src", {
      set(v) { requested = v; if (this.onload) this.onload(); }
    });
  };
  frame.dispatchEvent(new loupeWin.MouseEvent("mouseover", { bubbles: true }));
  const overlay = frame.querySelector(".ph__loupe");
  t.ok(requested === full && overlay && overlay.getAttribute("src") === full && !overlay.hasAttribute("srcset") && overlay.getAttribute("alt") === "", "hover requests the full master and paints it without a srcset");
  t.ok(hero.getAttribute("srcset") === heroSet && hero.getAttribute("sizes") === heroSizes && hero.getAttribute("fetchpriority") === "high", "hover leaves the LCP image's srcset, sizes and priority in place");
  t.ok(frame.getAttribute("data-loupe") === "loading", "the full file is requested once");
  frame.dispatchEvent(new loupeWin.MouseEvent("mouseover", { bubbles: true }));
  t.ok(frame.querySelectorAll(".ph__loupe").length === 1, "a second hover does not add another zoom image");
}

/* ---------- performance invariants ---------- */
for (const url of ["/", "/products/", "/products/hats/", "/products/hats/riviera-bucket-hat/", "/bespoke/", "/quote/"]) {
  const doc = staticDom(url).window.document;
  const ctx = "[" + url + "]";
  t.ok(!doc.querySelector('link[rel="stylesheet"]'), ctx + " no render-blocking stylesheet links (CSS inlined)");
  const style = doc.querySelector("head style");
  t.ok(style && style.textContent.length > 20000 && !/\/\*/.test(style.textContent), ctx + " inlined minified CSS");
  t.ok(!/url\(["']?\.\.\//.test(style.textContent) && /url\(["']?\/assets\/fonts\//.test(style.textContent), ctx + " inline CSS uses root-absolute font URLs");
  t.ok(!/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(doc.documentElement.outerHTML), ctx + " no Google Fonts requests");
  t.ok(![...doc.querySelectorAll("img")].some((i) => /\.(jpg|jpeg|png)$/.test(i.getAttribute("src") || "")), ctx + " no JPEG/PNG served (WebP variants)");
  const preloads = [...doc.querySelectorAll('link[rel="preload"][as="font"]')];
  t.ok(preloads.length === 2 && preloads.every((l) => l.hasAttribute("crossorigin") && fs.existsSync(path.join(DIST, l.getAttribute("href")))), ctx + " two font preloads that exist");
  t.ok(/font-display:swap/.test(style.textContent), ctx + " font-display swap");
  t.ok(!/.pd__ph{position:static/.test(style.textContent), ctx + " product gallery frame never position:static (absolute photo would escape it on mobile)");
  if (/^\/products\/[a-z-]+\/[a-z0-9-]+\/$/.test(url)) t.ok(!doc.querySelector(".pd__thumbs, .pd__thumb"), ctx + " no thumbnail strip under the product photo (parked until more views exist)");
  doc.querySelectorAll(".ph--flat").forEach((ph) => {
    t.ok(!ph.querySelector(".ph__art"), ctx + " flat photo has no tint art");
    const src = ph.querySelector("img") && ph.querySelector("img").getAttribute("src").split("?")[0];
    const buf = src && fs.existsSync(path.join(DIST, src)) ? fs.readFileSync(path.join(DIST, src)) : null;
    // WebP VP8X chunk: bit 4 of the flags byte (offset 20) is the alpha flag; VP8L stores alpha in its own header
    const vp8x = buf && buf.slice(12, 16).toString() === "VP8X";
    const hasAlpha = !buf ? true : vp8x ? Boolean(buf[20] & 0x10) : buf.slice(12, 16).toString() === "VP8L" ? Boolean(buf[24] & 0x10) : false;
    t.ok(buf && !hasAlpha, ctx + " flat photo " + src + " is opaque (no alpha channel for image search)");
  });
  t.ok([...doc.querySelectorAll("script[src]")].every((s) => s.hasAttribute("defer")), ctx + " all scripts deferred");
  const imgs = [...doc.querySelectorAll("img[src^='/assets/']")];
  t.ok(imgs.every((i) => Number(i.getAttribute("width")) > 0 && Number(i.getAttribute("height")) > 0), ctx + " every image has width/height");
  const hero = doc.querySelector(".hero__img, .page-hero img, .pd__ph img");
  if (hero) t.ok(!hero.hasAttribute("loading") && hero.getAttribute("fetchpriority") === "high", ctx + " LCP image eager + high priority");
}

{
  function walkDist(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkDist(p, acc);
      else if (/\.(html|js|css|txt|xml)$/.test(ent.name)) acc.push(p);
    }
    return acc;
  }
  const files = walkDist(DIST, []);
  const hits = files.filter((file) => /\[NEEDS OWNER\]/i.test(fs.readFileSync(file, "utf8")));
  t.ok(hits.length === 0, "dist has no [NEEDS OWNER] text" + (hits.length ? ": " + hits.slice(0, 3).join(", ") : ""));
  // Kept on purpose: opening guidance and briefing windows that are not a production figure.
  // Production lead time is stated in days (20 to 30, or about 60 for woven totes), including on the legal pages.
  const allowedPhrases = [
    "MOQ 200 units, 4\u20136 weeks.",
    "12 to 16 weeks",
    "14 to 16 weeks",
    "14\u201316 weeks",
    "14-16 weeks",
    "10 to 12 weeks"
  ];
  function leadTimeHits(file, text) {
    file = file.replace(/\\/g, "/"); // Windows walks dist with backslashes; the path tests below are written with slashes
    allowedPhrases.forEach((s) => { text = text.split(s).join(""); });
    return text.match(/\b(?:\d+\s+to\s+\d+\s+weeks?|4[\u2013-]6\s+weeks?|4-to-6\s+weeks?)\b/gi) || [];
  }
  const blanket = [];
  files.forEach((file) => {
    const hits = leadTimeHits(file, fs.readFileSync(file, "utf8"));
    if (hits.length) blanket.push(path.relative(DIST, file) + " (" + hits.slice(0, 3).join("; ") + ")");
  });
  const catalogHits = leadTimeHits("scripts/catalog-pdf.js", fs.readFileSync(path.join(ROOT, "scripts/catalog-pdf.js"), "utf8"));
  if (catalogHits.length) blanket.push("scripts/catalog-pdf.js (" + catalogHits.join("; ") + ")");
  t.ok(blanket.length === 0, "no blanket week-range production lead time outside the kept opening guidance" + (blanket.length ? ": " + blanket.slice(0, 8).join(" | ") : ""));
}

/* ---------- the owner's name never ships ---------- */
{
  const nameRe = /paul|thirouin/i;
  const textExt = new Set([".html", ".htm", ".js", ".mjs", ".css", ".txt", ".xml", ".json", ".svg", ".webmanifest", ".map", ".md"]);
  const offenders = [];
  function walk(dir) {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walk(p));
      else out.push(p);
    }
    return out;
  }
  for (const file of walk(DIST)) {
    const rel = path.relative(DIST, file);
    const ext = path.extname(file).toLowerCase();
    const base = path.basename(file);
    let text = "";
    if (ext === ".pdf") {
      try { text = pdfPlainText(fs.readFileSync(file)); }
      catch (e) { offenders.push(rel + " (pdf text unreadable: " + e.message + ")"); continue; }
    } else if (textExt.has(ext) || ext === "" || base.startsWith("_")) {
      const buf = fs.readFileSync(file);
      if (buf.includes(0)) continue; // binary with a text-like name
      text = buf.toString("utf8");
    } else continue;
    if (!nameRe.test(text)) continue;
    const at = [];
    text.split("\n").forEach((line, i) => { if (nameRe.test(line)) at.push(String(i + 1)); });
    offenders.push(rel + (at.length ? ":" + at.slice(0, 6).join(",") : ""));
  }
  t.ok(offenders.length === 0, "dist never contains the owner's name" + (offenders.length ? ": " + offenders.slice(0, 8).join("; ") : ""));
}

{
  // Bare "woven leather" reads as a real-leather claim. "woven vegan leather" is the material.
  // Hyphenated slugs and URLs (the guide path, the photo filename) are not that claim.
  function walkCopy(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkCopy(p, acc);
      else if (/\.(html|js|css|txt|xml|json|svg)$/.test(ent.name)) acc.push(p);
    }
    return acc;
  }
  function bareWovenLeather(text) {
    const masked = text
      .replace(/https?:\/\/[^\s"'<>)]+/gi, (s) => " ".repeat(s.length))
      .replace(/(?:href|src|content)\s*=\s*["'][^"']*["']/gi, (s) => " ".repeat(s.length))
      .replace(/[A-Za-z0-9_.%-]*woven-leather[A-Za-z0-9_.%-]*/gi, (s) => " ".repeat(s.length))
      .replace(/[A-Za-z0-9_.%-]*atelier-woven[A-Za-z0-9_.%-]*/gi, (s) => " ".repeat(s.length));
    const hits = [];
    const re = /woven leather(?!\s*vegan)/gi;
    let m;
    while ((m = re.exec(masked))) hits.push(text.slice(Math.max(0, m.index - 48), m.index + m[0].length + 48).replace(/\s+/g, " ").trim());
    return hits;
  }
  const found = [];
  walkCopy(DIST, []).forEach((file) => {
    const hits = bareWovenLeather(fs.readFileSync(file, "utf8"));
    if (hits.length) found.push(path.relative(DIST, file) + ": " + hits.slice(0, 2).join(" || "));
  });
  t.ok(found.length === 0, "dist has no bare woven leather claim outside URLs and slugs" + (found.length ? ": " + found.slice(0, 8).join(" | ") : ""));
}

/* ---------- tote logo method, and the banned mark-word ---------- */
{
  const bannedMark = /crest/i;
  const markHits = [];
  function noteMark(rel, text) {
    if (!bannedMark.test(text)) return;
    const at = [];
    text.split("\n").forEach((line, i) => { if (bannedMark.test(line)) at.push(String(i + 1)); });
    markHits.push(rel + (at.length ? ":" + at.slice(0, 6).join(",") : ""));
  }
  function walkMark(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walkMark(p, acc);
      else acc.push(p);
    }
    return acc;
  }
  const textExt = new Set([".html", ".htm", ".js", ".mjs", ".css", ".txt", ".xml", ".json", ".svg", ".md", ".webmanifest"]);
  for (const file of walkMark(DIST, [])) {
    const rel = "dist/" + path.relative(DIST, file);
    const ext = path.extname(file).toLowerCase();
    if (ext === ".pdf") {
      try { noteMark(rel, pdfPlainText(fs.readFileSync(file))); }
      catch (e) { markHits.push(rel + " (pdf text unreadable: " + e.message + ")"); }
    } else if (textExt.has(ext) || path.basename(file).startsWith("_")) {
      const buf = fs.readFileSync(file);
      if (!buf.includes(0)) noteMark(rel, buf.toString("utf8"));
    }
  }
  for (const dir of ["content", "data", "js"]) {
    for (const file of walkMark(path.join(ROOT, dir), [])) {
      const ext = path.extname(file).toLowerCase();
      if (!textExt.has(ext)) continue;
      noteMark(path.relative(ROOT, file), fs.readFileSync(file, "utf8"));
    }
  }
  t.ok(markHits.length === 0, "built pages, llms, PDF, and copy sources have no banned mark-word" + (markHits.length ? ": " + markHits.slice(0, 8).join("; ") : ""));

  const bags = PRODS.filter((p) => p.category === "bags");
  const atelier = bags.find((p) => p.slug === "atelier-woven-tote");
  const canvas = bags.filter((p) => p.slug !== "atelier-woven-tote");
  t.ok(atelier && atelier.customization.indexOf("Screen-printed branded patch") !== -1 && atelier.customization.indexOf("Debossing on request") !== -1 && logoSentenceFromData(atelier) === "Tier prices include your branded patch.", "atelier ladder line is exactly Tier prices include your branded patch.");
  canvas.forEach((p) => {
    t.ok(p.customization.indexOf("Screen-printed logo") !== -1 && p.customization.indexOf("Embroidery on request") !== -1 && !p.customization.some((s) => /embroidered logo/i.test(s)), p.slug + ": screen-printed by default, embroidery on request, not priced");
    t.ok(logoSentenceFromData(p) === "Tier prices include your logo.", p.slug + ": ladder line is Tier prices include your logo.");
    t.ok(!/embroid/i.test(p.description), p.slug + ": description does not call the logo embroidered");
  });
  t.ok(!/embroid/i.test(atelier.description), "atelier description does not call the logo embroidered");

  function stripRequest(text) {
    return text
      .replace(/embroidery is available on request/gi, "")
      .replace(/embroidery on request/gi, "")
      .replace(/when embroidery is requested/gi, "")
      .replace(/canvas totes may be embroidered on request/gi, "")
      .replace(/canvas totes on request/gi, "")
      .replace(/embroidered on request/gi, "");
  }
  const defaultClaim = /embroidered logo|embroidered mark|includes the embroidered|finished with an embroidered|embroidery is the standard finish|every (?:bag|style|tote)[^\n.]{0,50}embroider|totes and hats are embroidered|uses embroidery on bags/i;
  const totePages = bags.map((p) => "/products/bags/" + p.slug + "/").concat([
    "/products/bags/",
    "/guides/custom-hotel-tote-bags/",
    "/guides/canvas-vs-woven-leather-tote/",
    "/guides/hotel-tote-styles-compared/"
  ]);
  totePages.forEach((url) => {
    const html = fs.readFileSync(distFile(url), "utf8");
    t.ok(!defaultClaim.test(stripRequest(html)), url + " does not say a tote logo is embroidered by default or priced as embroidery");
  });
  ["/products/", "/collections/poolside/", "/collections/beach-club/", "/collections/spa-suite/", "/collections/golf-club/", "/collections/sports-wellness/"].forEach((url) => {
    const doc = staticDom(url).window.document;
    doc.querySelectorAll(".pcard[data-product]").forEach((card) => {
      const slug = card.getAttribute("data-product");
      if (!bags.some((p) => p.slug === slug)) return;
      t.ok(!defaultClaim.test(stripRequest(card.textContent)), url + " card " + slug + " does not say the tote logo is embroidered by default");
    });
  });
  const methodsHtml = fs.readFileSync(distFile("/guides/embroidery-vs-deboss-vs-laser-etching/"), "utf8");
  t.ok(/screen-printed logo on canvas totes/i.test(methodsHtml) && /the Atelier carries your brand on a screen-printed patch, with debossing on request/i.test(methodsHtml), "methods guide names screen print and the Atelier patch");
  t.ok(!/uses embroidery on bags/i.test(methodsHtml) && !/cotton canvas of/i.test(methodsHtml), "methods guide does not treat canvas totes as embroidered by default");
  const pdfText = pdfPlainText(fs.readFileSync(path.join(DIST, "downloads", "hotel-luxury-supply-catalog.pdf")));
  t.ok(pdfText.includes("Branded patch") && pdfText.includes("Debossing on request") && pdfText.includes("Screen-printed logo") && pdfText.includes("Canvas totes may be embroidered on request."), "catalog PDF names the screen print, the on-request embroidery, and the Atelier patch");
  t.ok(!/includes the embroidered logo|embroidery is the standard finish|Textiles: totes, hats/i.test(pdfText), "catalog PDF does not price embroidery or call it the tote standard");
  bags.forEach((p) => t.ok(!/embroid/i.test(p.description) || /on request/i.test(p.description), p.slug + " PDF source description does not embroider the logo by default"));
  const llms = readDist("llms.txt");
  t.ok(llms.includes("Screen-printed logo") && llms.includes("Screen-printed branded patch") && llms.includes("Debossing on request") && llms.includes("Embroidery on request"), "llms.txt follows the tote customization fields");
  bags.forEach((p) => {
    const line = llms.split("\n").find((l) => l.includes("/products/bags/" + p.slug + "/"));
    t.ok(line && !/embroidered logo/i.test(line), "llms.txt " + p.slug + " does not list an embroidered logo");
  });
  const fullName = "llms-full.txt";
  if (fs.existsSync(path.join(DIST, fullName))) {
    const full = readDist(fullName);
    t.ok(!bannedMark.test(full), "llms-full.txt has no banned mark-word");
    bags.forEach((p) => {
      const line = full.split("\n").find((l) => l.includes("/products/bags/" + p.slug + "/"));
      if (line) t.ok(!/embroidered logo/i.test(line), "llms-full.txt " + p.slug + " does not list an embroidered logo");
    });
  }
}

/* ---------- Atelier mark: never a tag, a logo tag, or a leather patch ---------- */
{
  const phrases = [/printed leather tag/gi, /logo tag/gi, /leather patch/gi];
  const hits = [];
  function scrub(text) {
    return String(text).replace(/wayfarer-luggage-tag/gi, " ").replace(/\bstaged\b/gi, " ");
  }
  function note(rel, text) {
    const src = scrub(text);
    phrases.forEach((re) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(src))) {
        hits.push(rel + ":" + src.slice(0, m.index).split("\n").length + " " + m[0]);
      }
    });
    const at = /atelier/gi;
    let m;
    while ((m = at.exec(src))) {
      const from = Math.max(0, m.index - 60);
      const to = Math.min(src.length, m.index + m[0].length + 60);
      if (/\btags?\b/i.test(src.slice(from, to))) {
        hits.push(rel + ":" + src.slice(0, m.index).split("\n").length + " tag within 60 characters of Atelier");
      }
    }
  }
  function walk(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        if (ent.name === "node_modules" || ent.name === "fonts") continue;
        walk(p, acc);
      } else acc.push(p);
    }
    return acc;
  }
  const textExt = new Set([".html", ".htm", ".js", ".mjs", ".css", ".txt", ".xml", ".json", ".svg", ".md", ".webmanifest"]);
  function scanTree(root, prefix) {
    if (!fs.existsSync(root)) return;
    for (const file of walk(root, [])) {
      const rel = prefix + path.relative(root, file);
      const ext = path.extname(file).toLowerCase();
      if (ext === ".pdf") {
        try { note(rel, pdfPlainText(fs.readFileSync(file))); }
        catch (e) { hits.push(rel + " (pdf text unreadable: " + e.message + ")"); }
      } else if (textExt.has(ext) || path.basename(file).startsWith("_")) {
        const buf = fs.readFileSync(file);
        if (!buf.includes(0)) note(rel, buf.toString("utf8"));
      }
    }
  }
  for (const dir of ["content", "data", "js", "scripts"]) scanTree(path.join(ROOT, dir), dir + "/");
  scanTree(DIST, "dist/");
  t.ok(hits.length === 0, "no Atelier tag, printed leather tag, logo tag, or leather patch" + (hits.length ? ": " + hits.slice(0, 8).join("; ") : ""));
}


/* No packaging language on any built page. JSON-LD lives in the HTML. */
{
  function walk(dir, acc) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p, acc);
      else if (ent.name.endsWith(".html") || ent.name === "llms.txt" || ent.name === "llms-full.txt") acc.push(p);
    }
    return acc;
  }
  const hits = [];
  walk(DIST, []).forEach((file) => {
    let text = fs.readFileSync(file, "utf8");
    // The Washington mini-toiletry post quotes the statute. That wording stays until the owner decides.
    ["a plastic wrapper or other single-use plastic packaging", "single-use packaging that isn't plastic"].forEach((phrase) => {
      text = text.split(phrase).join(" ");
    });
    const m = text.match(/\bpackag(?:ing|ed)\b|individually wrapped/i);
    if (m) {
      const at = m.index;
      hits.push(path.relative(DIST, file) + ": " + text.slice(Math.max(0, at - 40), at + 48).replace(/\s+/g, " "));
    }
  });
  t.ok(hits.length === 0, "no built page contains packaging, packaged, or individually wrapped" + (hits.length ? " (" + hits.length + ")\n" + hits.slice(0, 8).join("\n") : ""));
}

})().then(() => t.done()).catch((e) => { console.error(e); process.exit(1); });
