// Hotel Luxury Supply — content engine (Phase 4): guides + glossary rendered at build.
// Reads content/guides/*.md and content/glossary.json, resolves internal
// link shorthands against the live data, and returns page HTML + schema
// inputs for build.js. Everything here runs in Node only.

const fs = require("fs");
const path = require("path");
const md = require("./markdown");
const { readDims } = require("./perf");

const ROOT = path.join(__dirname, "..");
const esc = md.esc;

// A collection is a content folder served under its own URL prefix:
//   content/guides/*.md → /guides/<slug>/   (type: guide | comparison)
//   content/for/*.md    → /for/<slug>/      (type: usecase)
//   content/work/*.md   → /work/<slug>/     (type: work — case studies; the
//                         section renders only when at least one entry exists)
// Files starting with "_" are drafts: never built (HL_INCLUDE_DRAFTS=1 to test).
function loadCollection(folder, prefix) {
  const dir = path.join(ROOT, "content", folder);
  if (!fs.existsSync(dir)) return [];
  const drafts = !!process.env.HL_INCLUDE_DRAFTS;
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md") && !/^_?readme\.md$/i.test(f) && (drafts || !f.startsWith("_"))).map((f) => {
    const slug = f.replace(/\.md$/, "").replace(/^_+/, "");
    const src = fs.readFileSync(path.join(dir, f), "utf8");
    const { meta } = md.parseFrontMatter(src);
    meta.type = meta.type || (folder === "for" ? "usecase" : folder === "work" ? "work" : "guide");
    assertContentDates(meta, folder + "/" + f);
    return { slug, src, meta, path: prefix + slug + "/", collection: folder };
  }).sort((a, b) => a.slug.localeCompare(b.slug));
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
function assertContentDates(meta, label) {
  if (!ISO_DATE.test(meta.published || "")) throw new Error(label + ": needs published: YYYY-MM-DD");
  if (!ISO_DATE.test(meta.updated || "")) throw new Error(label + ": needs updated: YYYY-MM-DD");
  if (meta.updated < meta.published) throw new Error(label + ": updated " + meta.updated + " is before published " + meta.published);
}

function loadGuides() { return loadCollection("guides", "/guides/"); }
function loadUseCases() { return loadCollection("for", "/for/"); }
function loadWork() { return loadCollection("work", "/work/"); }
const list = (v) => (v ? String(v).split(",").map((s) => s.trim()).filter(Boolean) : []);

function loadGlossary() {
  const file = path.join(ROOT, "content", "glossary.json");
  if (!fs.existsSync(file)) return { title: "Glossary", intro: "", terms: [] };
  const glossary = JSON.parse(fs.readFileSync(file, "utf8"));
  assertContentDates(glossary, "content/glossary.json");
  return glossary;
}

// Resolve [text](kind:slug) shorthands to real URLs; throws on unknown targets
// so a broken internal link fails the build instead of shipping.
function makeResolver(data) {
  const { CATS, PRODS, GUIDES, PAGES, GLOSSARY } = data;
  return function resolve(kind, slug) {
    if (kind === "product") {
      const p = PRODS.find((x) => x.slug === slug);
      if (!p) throw new Error("unknown product link: " + slug);
      return "/products/" + p.category + "/" + p.slug + "/";
    }
    if (kind === "category") {
      if (!CATS.find((c) => c.slug === slug)) throw new Error("unknown category link: " + slug);
      return "/products/" + slug + "/";
    }
    if (kind === "guide") {
      if (!GUIDES.find((g) => g.slug === slug)) throw new Error("unknown guide link: " + slug);
      return "/guides/" + slug + "/";
    }
    if (kind === "for") {
      if (!(data.USECASES || []).find((g) => g.slug === slug)) throw new Error("unknown use-case link: " + slug);
      return "/for/" + slug + "/";
    }
    if (kind === "for") {
      if (!(data.USECASES || []).find((g) => g.slug === slug)) throw new Error("unknown use-case link: " + slug);
      return "/for/" + slug + "/";
    }
    if (kind === "collection") {
      if (!(data.COLS || []).find((c) => c.slug === slug)) throw new Error("unknown collection link: " + slug);
      return "/collections/" + slug + "/";
    }
    if (kind === "work") {
      if (!(data.WORK || []).find((g) => g.slug === slug)) throw new Error("unknown work link: " + slug);
      return "/work/" + slug + "/";
    }
    if (kind === "blog") {
      if (!(data.POSTS || []).find((p) => p.slug === slug)) throw new Error("unknown blog link: " + slug);
      const base = (data.JOURNAL && data.JOURNAL.slug) || "/journal/";
      return base + slug + "/";
    }
    if (kind === "glossary") {
      if (!GLOSSARY.terms.find((t) => t.slug === slug)) throw new Error("unknown glossary link: " + slug);
      return "/glossary/#" + slug;
    }
    if (kind === "page") {
      if (slug === "quote") return "/quote/";
      if (slug === "bespoke") return "/bespoke/";
      if (slug === "collections") return "/collections/";
      if (slug === "work") { if (!(data.WORK || []).length) throw new Error("work link but no case studies exist"); return "/work/"; }
      if (!PAGES[slug]) throw new Error("unknown page link: " + slug);
      return PAGES[slug].path;
    }
    throw new Error("unknown link kind: " + kind);
  };
}

function labelFor(ref, data) {
  const [kind, slug] = ref.includes(":") ? ref.split(":") : ["page", ref];
  if (kind === "product") { const p = data.PRODS.find((x) => x.slug === slug); return p ? p.name : slug; }
  if (kind === "category") { const c = data.CATS.find((x) => x.slug === slug); return c ? c.name : slug; }
  if (kind === "guide") { const g = data.GUIDES.find((x) => x.slug === slug); return g ? g.meta.title.replace(/:.*$/, "") : slug; }
  if (kind === "for") { const g = (data.USECASES || []).find((x) => x.slug === slug); return g ? g.meta.title : slug; }
  if (kind === "for") { const g = (data.USECASES || []).find((x) => x.slug === slug); return g ? g.meta.title : slug; }
  if (kind === "collection") { const c = (data.COLS || []).find((x) => x.slug === slug); return c ? c.title : slug; }
  if (kind === "blog") { const p = (data.POSTS || []).find((x) => x.slug === slug); return p ? p.title : slug; }
  if (kind === "glossary") { const t = data.GLOSSARY.terms.find((x) => x.slug === slug); return t ? t.term : slug; }
  if (slug === "quote") return "Quote cart";
  if (slug === "bespoke") return "Bespoke Design Studio";
  const pg = data.PAGES[slug];
  return pg ? pg.crumb || pg.title : slug;
}

function crumbs(items) {
  return '<nav class="pd__crumbs" aria-label="Breadcrumb">' +
    items.map((it, i) => (i < items.length - 1
      ? '<a href="' + esc(it.href) + '">' + esc(it.name) + '</a><span aria-hidden="true">/</span>'
      : '<span aria-current="page">' + esc(it.name) + "</span>")).join("") +
    "</nav>";
}

function readingTime(words) { return Math.max(1, Math.round(words / 230)); }

// Grid variant so a row never ends in a lone card: five → 3 + 2, six → 3 + 3.
function gridClass(n) { return n === 5 ? " gcards--five" : n === 6 ? " gcards--six" : ""; }

// At-a-glance facts for a guide or program, derived from the pieces it covers.
function factsHTML(prods, cat) {
  if (!prods || !prods.length) return "";
  const fmt = (n) => n.toLocaleString("en-US");
  const moqOf = (p) => (p.moq != null ? p.moq : p.tiers[0].qty);
  const CAT_LABEL = { bags: "Totes", hats: "Hats", bottles: "Bottles", "flip-flops": "Flip-flops", "leather-goods": "Leather", slippers: "Slippers", accessories: "Accessories", pets: "Pets" };
  const CAT_ORDER = ["bags", "hats", "bottles", "flip-flops", "leather-goods", "slippers", "accessories", "pets"];
  function span(list) {
    const moqs = list.map(moqOf);
    const lo = Math.min(...moqs), hi = Math.max(...moqs);
    const units = [...new Set(list.map((p) => p.unitLabel))];
    const unit = units.length === 1 ? units[0] : "units";
    return (lo === hi ? fmt(lo) : fmt(lo) + "\u2013" + fmt(hi)) + " " + unit;
  }
  const byCat = new Map();
  prods.forEach((p) => {
    if (!byCat.has(p.category)) byCat.set(p.category, []);
    byCat.get(p.category).push(p);
  });
  const catKeys = [...byCat.keys()].sort((a, b) => CAT_ORDER.indexOf(a) - CAT_ORDER.indexOf(b));
  const minimum = catKeys.length > 1
    ? catKeys.map((slug) => (CAT_LABEL[slug] || slug) + " " + span(byCat.get(slug))).join(" \u00b7 ")
    : span(prods);
  // Logo methods follow the same pieces. A single-category guide stays on its own products.
  const basis = cat && byCat.size > 1 && byCat.has(cat.slug) ? byCat.get(cat.slug) : prods;
  const METHODS = [[/embroidery on request/i, "Embroidery on request"], [/debossing on request/i, "Debossing on request"], [/screen-print/i, "Screen print"], [/embroider/i, "Embroidery"], [/deboss/i, "Debossing"], [/laser/i, "Laser etching"], [/print/i, "Print"], [/molded|mould/i, "Molded outsole"], [/woven label/i, "Woven label"]];
  let methods = [];
  basis.forEach((p) => (p.customization || []).forEach((c) => {
    const hit = METHODS.find(([re]) => re.test(c));
    if (hit && !methods.includes(hit[1])) methods.push(hit[1]);
  }));
  // "Embroidery" and "Embroidery on request" are different jobs. Name each once.
  if (methods.includes("Embroidery") && methods.includes("Embroidery on request")) {
    const emb = [];
    const screen = [];
    const add = (list, name) => { if (name && !list.includes(name)) list.push(name); };
    basis.forEach((p) => {
      const text = (p.customization || []).join("\n");
      if (/embroidery on request/i.test(text)) {
        if (/screen-print/i.test(text)) add(screen, "canvas totes");
      } else if (/embroider/i.test(text)) {
        add(emb, p.category === "hats" ? "caps" : p.category === "slippers" ? "slippers" : p.slug === "solace-sleeping-mask" ? "sleep masks" : (CAT_LABEL[p.category] || p.category));
      }
    });
    const clarified = [];
    if (emb.length) clarified.push("Embroidery (" + emb.join(", ") + ")");
    if (screen.length) clarified.push("Screen print (" + screen.join(", ") + ", embroidery on request)");
    methods = clarified.concat(methods.filter((m) => m !== "Embroidery" && m !== "Embroidery on request" && m !== "Screen print"));
  }
  const tierCounts = [...new Set(prods.map((p) => p.tiers.length))];
  const tierLabel = tierCounts.length === 1 ? tierCounts[0] + " per piece" : "On each product";
  const leadValues = new Set(prods.map((p) => {
    const spec = (p.specifications || []).find((s) => s.label === "Lead time");
    return spec ? spec.value : "";
  }));
  const turnaround = leadValues.has("About 60 days") && leadValues.has("20 to 30 days")
    ? "typically 20 to 30 days; woven totes about 60 days"
    : leadValues.has("About 60 days")
      ? "about 60 days"
      : "typically 20 to 30 days";
  const cells = [["Minimum", minimum], ["Quantity tiers", tierLabel], ["Logo", methods.slice(0, 3).join(" \u00b7 ") || "Confirmed on proof"], ["Colors", "Any custom color"], ["Turnaround", turnaround]];
  return '<dl class="facts" aria-label="At a glance">' + cells.map(([k, v]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>";
}

function fmtDate(iso) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

function cardEyebrow(g) {
  if (g.meta.type === "work") return "Case study" + (g.meta.propertyType ? " \u00b7 " + g.meta.propertyType : "");
  if (g.meta.type === "comparison") return "Comparison";
  if (g.meta.type === "usecase") return "For " + (g.meta.audience || "properties");
  return g.categoryName || "Guide";
}

function guideCard(g) {
  return '<a class="gcard" href="' + esc(g.path) + '">' +
    '<span class="eyebrow">' + esc(cardEyebrow(g)) + "</span>" +
    "<h2>" + esc(g.meta.title.replace(/: The Complete Buyer.s Guide$/, "").replace(/:.*$/, "")) + "</h2>" +
    "<p>" + esc(g.meta.summary || g.meta.description) + "</p>" +
    '<span class="tlink">' + (g.meta.type === "work" ? "Read the case study" : "Read the guide") + "</span></a>";
}

// Case studies that reference a program (/for/ slug) or a collection.
// Returns "" when none exist, so pages stay placeholder-free.
function relatedWorkHTML(data, ref) {
  const WORK = data.WORK || [];
  const hits = WORK.filter((w) => (ref.program && list(w.meta.programs).includes(ref.program)) || (ref.collection && list(w.meta.collections).includes(ref.collection)));
  if (!hits.length) return "";
  return '<section class="guide-related work-related"><div class="section-head"><span class="eyebrow">Work</span><h2>Related projects</h2></div>' +
    '<div class="gcards">' + hits.slice(0, 3).map(guideCard).join("") + "</div>" +
    '<p class="page-note"><a href="/work/">All case studies</a></p></section>';
}

/* ---------------- guide page ---------------- */

// Guide photographs live in assets/guides/. A JPEG is served as its WebP sibling
// when one exists. A -1200 sibling is the responsive hero (srcset, not lazy).
function guideImageFor(src) {
  const clean = String(src || "").replace(/&amp;/g, "&");
  if (!clean.startsWith("/assets/guides/")) return null;
  let rel = clean.replace(/^\//, "");
  const webpRel = rel.replace(/\.jpe?g$/i, ".webp");
  if (webpRel !== rel && fs.existsSync(path.join(ROOT, webpRel))) rel = webpRel;
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return null;
  const dims = readDims(file);
  const smallRel = rel.replace(/\.webp$/i, "-1200.webp");
  const smallFile = path.join(ROOT, smallRel);
  const hasSmall = smallRel !== rel && fs.existsSync(smallFile);
  const out = { src: "/" + rel, width: dims && dims.width, height: dims && dims.height, eager: hasSmall };
  if (hasSmall && dims) {
    const small = readDims(smallFile) || { width: 1200 };
    out.srcset = "/" + smallRel + " " + small.width + "w, /" + rel + " " + dims.width + "w";
    out.sizes = "(max-width: 900px) 100vw, 760px";
  }
  return out;
}

let pricingApi = null;
function pricing() {
  if (pricingApi) return pricingApi;
  const win = {};
  const code = fs.readFileSync(path.join(ROOT, "js/pricing.js"), "utf8");
  pricingApi = new Function("window", code + "\nreturn window.HLPricing;")(win);
  return pricingApi;
}
function expandTierGaps(src, prods, where) {
  return String(src).replace(/\{\{tier-gap:([a-z0-9-]+)\}\}/g, function (_, slug) {
    const product = prods.find((p) => p.slug === slug);
    if (!product) throw new Error(where + ": unknown tier-gap product " + slug);
    return pricing().tierGapSentence(product);
  });
}

function renderGuide(guide, data, helpers) {
  const { CATS, PRODS, GUIDES, GLOSSARY } = data;
  const resolver = makeResolver(data);
  const links = new Set();
  const terms = GLOSSARY.terms.map((t) => ({ slug: t.slug, term: t.term, pattern: t.pattern }));
  const r = md.render(expandTierGaps(guide.src, PRODS, guide.slug), { resolver, onLink: (h) => links.add(h), terms, glossaryHref: "/glossary/", maxAutoLinks: 12, imageFor: guideImageFor });
  const meta = r.meta;
  const cat = CATS.find((c) => c.slug === meta.category);
  const listed = meta.products ? String(meta.products).split(",").map((s) => s.trim()).filter(Boolean) : null;
  if (listed) listed.forEach((s) => { if (!PRODS.find((p) => p.slug === s)) throw new Error(guide.slug + ": unknown product in front matter: " + s); });
  const prods = listed ? listed.map((s) => PRODS.find((p) => p.slug === s)) : PRODS.filter((p) => p.category === meta.category);
  const isUse = meta.type === "usecase";
  const isWork = meta.type === "work";
  const pool = isWork ? (data.WORK || []) : isUse ? (data.USECASES || []) : GUIDES;
  const sameType = pool.filter((g) => g.slug !== guide.slug && (g.meta.type || "guide") === (meta.type || "guide"));
  const otherType = pool.filter((g) => g.slug !== guide.slug && (g.meta.type || "guide") !== (meta.type || "guide"));
  const others = sameType.concat(otherType).slice(0, 6);
  const rootCrumb = isWork ? { name: "Work", href: "/work/" } : isUse ? { name: "For", href: "/for/" } : { name: "Guides", href: "/guides/" };
  const eyebrow = isWork ? "Case study" + (meta.propertyType ? " \u00b7 " + meta.propertyType : "") : isUse ? "For " + (meta.audience || "properties") : (meta.type === "comparison" ? "Comparison" : "Buying guide" + (cat ? " \u00b7 " + cat.name : ""));

  // body without the H1 (the template renders it) and with FAQ answers kept
  const body = r.html.replace(/^<h1>[\s\S]*?<\/h1>\n?/, "");

  const toc = r.headings.length
    ? '<aside class="guide-toc"><nav aria-label="Contents"><span class="eyebrow">Contents</span><ol>' +
      r.headings.map((h) => '<li><a href="#' + esc(h.id) + '">' + esc(h.text) + "</a></li>").join("") + "</ol></nav></aside>"
    : "";

  const productsTitle = listed
    ? (isWork ? "The pieces in this project" : isUse ? "The pieces this program is built from" : "Products compared in this guide")
    : (cat ? "Every " + cat.name.toLowerCase() + " style in the catalog" : "Products");
  const products = prods.length
    ? '<section class="guide-products" aria-labelledby="guideProductsTitle">' +
      '<div class="section-head"><span class="eyebrow">' + (isUse ? "The collection" : "In this guide") + '</span><h2 id="guideProductsTitle">' + esc(productsTitle) + "</h2></div>" +
      '<div class="pgrid">' + prods.map((p) => helpers.cardHTML(p)).join("") + "</div>" +
      '<div class="btn-row">' + (cat ? '<a class="btn btn--solid" href="/products/' + esc(meta.category) + '/">' + esc(guide.slug === "custom-hotel-leather-goods" ? "View the leather goods for hotels" : "View the " + cat.name + " collection") + "</a>" : '<a class="btn btn--solid" href="/products/">Explore the catalog</a>') + '<a class="btn" href="/quote/">Build a Quote</a></div>' +
      "</section>"
    : "";

  const related = (isWork && !others.length ? "" : '<section class="guide-related"><div class="section-head"><span class="eyebrow">' + (isWork ? "More work" : isUse ? "Other programs" : "More guides") + '</span><h2>' + (isWork ? "Other projects" : isUse ? "Custom goods for other properties and events" : "Other guides") + "</h2></div>" +
    '<div class="gcards' + gridClass(others.length) + '">' + others.map(guideCard).join("") + "</div>") +
    (isWork ? '<p class="page-note">' + list(meta.programs).map((s) => { const g = (data.USECASES || []).find((x) => x.slug === s); return g ? '<a href="/for/' + s + '/">' + esc(g.meta.title) + "</a>" : ""; }).filter(Boolean).concat(list(meta.collections).map((s) => { const c = (data.COLS || []).find((x) => x.slug === s); return c ? '<a href="/collections/' + s + '/">' + esc(c.title) + "</a>" : ""; }).filter(Boolean)).join(" \u00b7 ") + "</p>" : "") +
    (isUse ? relatedWorkHTML(data, { program: guide.slug }) : "") +
    '<p class="page-note">Unfamiliar term? The <a href="/glossary/">hospitality customization glossary</a> defines MOQs, tiers, proofs, embroidery, debossing, laser etching, and more.</p></section>';

  const html =
    crumbs([{ name: "Home", href: "/" }, rootCrumb, { name: meta.title.replace(/: The Complete Buyer.s Guide$/, "").replace(/:.*$/, "") }]) +
    '<header class="page-intro guide-intro">' +
    '<span class="eyebrow">' + esc(eyebrow) + "</span>" +
    "<h1>" + esc(meta.title) + "</h1>" +
    '<p class="guide-meta"><span>Published <time datetime="' + esc(meta.published) + '">' + esc(fmtDate(meta.published)) + "</time></span>" +
    (meta.updated && meta.updated !== meta.published ? '<span>Updated <time datetime="' + esc(meta.updated) + '">' + esc(fmtDate(meta.updated)) + "</time></span>" : "") +
    "<span>" + readingTime(r.words) + " min read</span><span>By Hotel Luxury Supply</span></p>" +
    "</header>" +
    (meta.answer ? '<p class="category-answer">' + esc(meta.answer) + "</p>" : "") +
    (isWork ? "" : factsHTML(prods, cat)) +
    '<div class="guide-layout">' + toc + '<article class="guide-body">' + body + "</article></div>" +
    products + related;

  return { html, meta, faqs: r.faqs, words: r.words, headings: r.headings, links: [...links], category: cat, products: prods };
}

/* ---------------- guides index ---------------- */

function renderGuidesIndex(data) {
  const { GUIDES } = data;
  const buying = GUIDES.filter((g) => g.meta.type !== "comparison");
  const comparisons = GUIDES.filter((g) => g.meta.type === "comparison");
  const usecases = data.USECASES || [];
  return crumbs([{ name: "Home", href: "/" }, { name: "Guides" }]) +
    '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Guides</span><h1>Buying guides for custom hospitality products</h1>' +
    '<p class="page-intro__lede">What to specify, what it costs to get wrong, and how the design studio produces it: one guide per category, written for the people who commission custom hotel supplies for hotels, resorts, clubs, and spas.</p></header>' +
    '<div class="gcards gcards--index">' + buying.map(guideCard).join("") + "</div>" +
    (comparisons.length ? '<section class="page-section"><div class="section-head"><span class="eyebrow">Comparisons</span><h2>Side by side</h2></div><div class="gcards' + gridClass(comparisons.length) + '">' + comparisons.map(guideCard).join("") + "</div></section>" : "") +
    (usecases.length ? '<section class="page-section"><div class="section-head"><span class="eyebrow">By property and event</span><h2>Custom goods for your program</h2></div><div class="gcards' + gridClass(usecases.length) + '">' + usecases.map(guideCard).join("") + '</div><p class="page-note"><a href="/for/">All programs</a></p></section>' : "") +
    '<section class="page-section page-section--tint"><h2>Glossary</h2><p>Every term used in these guides, defined in plain language: MOQ, quantity tiers, proof, mockup, embroidery, deboss, laser etching, Pantone matching, lead time, and more.</p><p><a class="tlink" href="/glossary/">Open the glossary</a></p></section>';
}

/* ---------------- glossary ---------------- */

function renderGlossary(data) {
  const { GLOSSARY } = data;
  const sorted = [...GLOSSARY.terms].sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));
  const letters = [];
  const groups = {};
  sorted.forEach((t) => {
    const L = t.term.replace(/^\d/, "#").charAt(0).toUpperCase();
    if (!groups[L]) { groups[L] = []; letters.push(L); }
    groups[L].push(t);
  });
  const resolver = makeResolver(data);
  const parked = data.PARKED || new Set();
  const relLinks = (t) => (t.related || []).filter((ref) => !parked.has(ref.split(":").pop())).map((ref) => {
    const [kind, slug] = ref.includes(":") ? ref.split(":") : ["page", ref];
    return '<a href="' + esc(resolver(kind, slug)) + '">' + esc(labelFor(ref, data)) + "</a>";
  }).join("");

  const note = GLOSSARY.note
    ? md.render(GLOSSARY.note, { resolver: resolver, terms: [], maxAutoLinks: 0 }).html
    : "";
  return crumbs([{ name: "Home", href: "/" }, { name: "Guides", href: "/guides/" }, { name: "Glossary" }]) +
    '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Glossary</span><h1>' + esc(GLOSSARY.title) + "</h1>" +
    '<p class="guide-meta"><span>Published <time datetime="' + esc(GLOSSARY.published) + '">' + esc(fmtDate(GLOSSARY.published)) + "</time></span>" +
    (GLOSSARY.updated && GLOSSARY.updated !== GLOSSARY.published ? '<span>Updated <time datetime="' + esc(GLOSSARY.updated) + '">' + esc(fmtDate(GLOSSARY.updated)) + "</time></span>" : "") +
    "</p>" +
    '<p class="page-intro__lede">' + esc(GLOSSARY.intro) + "</p>" + note + "</header>" +
    '<nav class="glossary-index" aria-label="Alphabetical index">' + letters.map((L) => '<a href="#letter-' + L.toLowerCase() + '">' + L + "</a>").join("") + "</nav>" +
    letters.map((L) =>
      '<section class="glossary-group" id="letter-' + L.toLowerCase() + '"><h2>' + L + "</h2><dl>" +
      groups[L].map((t) =>
        '<div class="glossary-term" id="' + esc(t.slug) + '"><dt>' + esc(t.term) + "</dt><dd><p>" + esc(t.definition) + "</p>" +
        (t.related && relLinks(t) ? '<p class="glossary-related"><span>See</span>' + relLinks(t) + "</p>" : "") + "</dd></div>").join("") +
      "</dl></section>").join("") +
    '<section class="page-cta"><h2>Need a term defined for your project?</h2><p>A project lead answers specification questions before a quote is ever built. Send the brief and we’ll translate it into product terms.</p>' +
    '<div class="btn-row"><a class="btn btn--solid" href="/contact/">Talk to a project lead</a><a class="btn" href="/guides/">Read the guides</a></div></section>';
}

function renderUseCasesIndex(data) {
  const usecases = data.USECASES || [];
  return crumbs([{ name: "Home", href: "/" }, { name: "For" }]) +
    '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Programs</span><h1>Custom hotel supplies by property type</h1>' +
    '<p class="page-intro__lede">Golf resorts, beach clubs, spas, openings, the groups a property hosts, and the incentive programs that arrive each ask something different of a branded collection. These pages show what properties commission for each, built from the catalog, with the quantities and timelines that fit.</p></header>' +
    '<div class="gcards gcards--index' + gridClass(usecases.length) + '">' + usecases.map(guideCard).join("") + "</div>" +
    '<section class="page-section page-section--tint"><h2>Buying guides and comparisons</h2><p>Materials, minimums, logo methods, and timelines by category, plus side-by-side comparisons of the decisions buyers ask about most.</p><p><a class="tlink" href="/guides/">Read the guides</a></p></section>';
}

function renderWorkIndex(data) {
  const WORK = data.WORK || [];
  return crumbs([{ name: "Home", href: "/" }, { name: "Work" }]) +
    '<header class="page-intro"><span class="eyebrow">Hotel Luxury Supply / Work</span><h1>Projects from the design studio</h1>' +
    '<p class="page-intro__lede">Programs and collections produced for properties, written up with the brief, the pieces, and what the property learned. Each is a real project; names appear only with the property\u2019s permission.</p></header>' +
    '<div class="gcards gcards--index">' + WORK.map(guideCard).join("") + "</div>" +
    '<section class="page-section page-section--tint"><h2>Start your own</h2><p>Every project begins with a brief: the guest moment, the pieces, the colors, the quantity, the date.</p><p><a class="tlink" href="/contact/">Talk to a project lead</a></p></section>';
}

module.exports = { loadGuides, loadUseCases, loadWork, loadCollection, loadGlossary, makeResolver, renderGuide, renderGuidesIndex, renderUseCasesIndex, renderWorkIndex, renderGlossary, relatedWorkHTML, readingTime, crumbs, fmtDate };
