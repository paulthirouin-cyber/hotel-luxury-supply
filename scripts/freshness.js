// Per-page sitemap <lastmod>. Never the build clock.
//
// Content pages (/guides/:slug/, /for/:slug/, /glossary/, /work/:slug/)
// take the date from their own `updated` field, the same value the visible
// Updated <time> and Article/WebPage dateModified use.
//
// Templated pages (home, catalog, categories, products, collections,
// bespoke, static pages, and the guides/for/work indexes) take the newest
// substantive git commit date of their source data and template files.
// Those dates live in config/source-dates.json, which `node scripts/source-dates.js`
// regenerates from a full clone. The build only reads the file.
//
// Cloudflare Pages may build from a shallow clone. `git log` there is either
// empty or stops at the shallow boundary, so a build-time git query can stamp
// lastmod with the deploy day and teach Google to ignore it. The committed
// map is the whole source of truth for templated pages: same commit, same
// sitemap, shallow or not. A missing date throws. The build does not invent one.

const fs = require("fs");
const path = require("path");

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAP_PATH = path.join(__dirname, "..", "config", "source-dates.json");

// Shared catalog shell (header, footer, nav). A real change here is a
// change on every page rendered from products.html.
const SHELL = ["products.html"];

const HOME_FILES = ["index.html", "js/homepage-scenes.js", "js/guest-journey.js", "js/categories.js", "js/category-section.js", "js/seo-copy.js"];
const CATALOG_FILES = SHELL.concat(["js/catalog.js", "js/categories.js", "js/products.js", "js/seo-copy.js", "js/catalog-copy.js", "data/catalog-copy.json"]);
const PRODUCT_FILES = SHELL.concat(["js/catalog.js", "js/categories.js", "js/products.js", "js/pricing.js", "js/seo-copy.js", "js/catalog-copy.js", "data/catalog-copy.json"]);
const COLLECTION_INDEX_FILES = SHELL.concat(["js/catalog.js", "js/collections.js", "js/seo-copy.js"]);
const COLLECTION_FILES = SHELL.concat(["js/catalog.js", "js/collections.js", "js/products.js", "js/seo-copy.js"]);
const BESPOKE_FILES = SHELL.concat(["js/bespoke-page.js", "js/bespoke-drawers.js", "js/seo-copy.js"]);
const STATIC_FILES = SHELL.concat(["js/pages.js"]);
// Guides, programs, and work indexes. The sentences on those pages live in
// scripts/content.js, which also renders the articles, so dating the index
// from that file would move it on every content-engine commit. The index
// changes when an entry's `updated` date does (passed as contentDates) or
// when the shared shell does.
const INDEX_FILES = SHELL.slice();

const STATIC_PATHS = ["/about/", "/process/", "/contact/", "/catalog/"];

function filesFor(urlPath) {
  if (urlPath === "/") return HOME_FILES;
  if (urlPath === "/products/") return CATALOG_FILES;
  if (/^\/products\/[a-z0-9-]+\/$/.test(urlPath)) return CATALOG_FILES;
  if (/^\/products\/[a-z0-9-]+\/[a-z0-9-]+\/$/.test(urlPath)) return PRODUCT_FILES;
  if (urlPath === "/collections/") return COLLECTION_INDEX_FILES;
  if (/^\/collections\/[a-z0-9-]+\/$/.test(urlPath)) return COLLECTION_FILES;
  if (urlPath === "/bespoke/") return BESPOKE_FILES;
  if (urlPath === "/pricing/" || urlPath === "/procurement/" || urlPath === "/programs/summer-pool-beach/" || urlPath === "/specs/" || /^\/specs\/[a-z0-9-]+\/$/.test(urlPath)) {
    return SHELL.concat(["js/products.js", "js/pricing.js", "js/catalog.js"]);
  }
  if (urlPath === "/guides/" || urlPath === "/for/" || urlPath === "/work/" || urlPath === "/journal/") return INDEX_FILES;
  if (STATIC_PATHS.indexOf(urlPath) !== -1) return STATIC_FILES;
  return null;
}

const SOURCE_FILES = Array.from(new Set(
  HOME_FILES.concat(CATALOG_FILES, PRODUCT_FILES, COLLECTION_INDEX_FILES, COLLECTION_FILES, BESPOKE_FILES, STATIC_FILES, INDEX_FILES)
)).sort();

let cached = null;
function map() {
  if (cached) return cached;
  if (!fs.existsSync(MAP_PATH)) {
    throw new Error("config/source-dates.json is missing. Run: node scripts/source-dates.js");
  }
  cached = JSON.parse(fs.readFileSync(MAP_PATH, "utf8"));
  return cached;
}

function assertDate(value, label) {
  if (!DATE.test(value || "")) {
    throw new Error("lastmod for " + label + " must be YYYY-MM-DD from content or config/source-dates.json, never the build clock (got " + value + ")");
  }
  return value;
}

// meta.updated wins (content pages). Otherwise the newest source-file date,
// also considering meta.contentDates (updated dates of entries an index lists).
function lastmodFor(meta) {
  const label = meta.path || "(unknown path)";
  if (meta.updated) return assertDate(meta.updated, label);
  const files = filesFor(meta.path);
  if (!files) {
    throw new Error("no lastmod source for " + label + ": set meta.updated, or add a rule in scripts/freshness.js");
  }
  const filesMap = (map().files) || {};
  let max = "0000-00-00";
  files.forEach((f) => {
    const d = assertDate(filesMap[f], f + " in config/source-dates.json");
    if (d > max) max = d;
  });
  (meta.contentDates || []).forEach((d) => {
    const v = assertDate(d, label + " listed entry");
    if (v > max) max = v;
  });
  return max;
}

module.exports = { DATE, SOURCE_FILES, filesFor, lastmodFor, assertDate, MAP_PATH };
