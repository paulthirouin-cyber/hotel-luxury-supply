// Legacy SPA entry points. Cloudflare Pages strips ".html", so a file
// named products.html was served at /products (200, the old shim) and
// collided with /products/index.html. These rules are static 301s, one
// hop, straight to the canonical catalog. /products.html does not go via
// /products, and /category.html does not go via /category.
//
// Hash fragments never reach the server. The browser keeps them on the
// Location URL, so /products.html#/products/hats arrives as
// /products/#/products/hats. A script on that page (productsScript) maps
// the hash, and also ?cat= / ?item= which Pages preserves onto /products/
// because _redirects cannot match a query string.
//
// The hash inventory is every route the catalog router still accepts.
// Expected destinations are the clean URLs, not the output of the mapper,
// so a test can catch the mapper and routes.js drifting apart.

const REDIRECT_LINES = [
  "/products.html /products/ 301",
  "/products /products/ 301",
  "/category.html /products/ 301",
  "/category /products/ 301",
  "/category/ /products/ 301",
  "/product.html /products/ 301",
  "/product /products/ 301",
  "/product/ /products/ 301"
];

function hashRoutes(data) {
  const CATS = data.CATS || [];
  const PRODS = data.PRODS || [];
  const COLS = data.COLS || [];
  const GUIDES = data.GUIDES || [];
  const USECASES = data.USECASES || [];
  const WORK = data.WORK || [];
  const PAGES = data.PAGES || [];
  const out = [];
  function add(hash, dest) { out.push({ hash: hash, dest: dest }); }

  add("#/products", "/products/");
  CATS.forEach((c) => add("#/products/" + c.slug, "/products/" + c.slug + "/"));
  PRODS.forEach((p) => add("#/products/" + p.category + "/" + p.slug, "/products/" + p.category + "/" + p.slug + "/"));

  add("#/bespoke", "/bespoke/");
  add("#/bespoke?category=hats", "/bespoke/?category=hats");
  add("#/bespoke?collection=poolside", "/bespoke/?collection=poolside");

  add("#/collections", "/collections/");
  COLS.forEach((c) => add("#/collections/" + c.slug, "/collections/" + c.slug + "/"));

  add("#/guides", "/guides/");
  GUIDES.forEach((g) => add("#/guides/" + g.slug, "/guides/" + g.slug + "/"));
  add("#/glossary", "/glossary/");

  add("#/for", "/for/");
  USECASES.forEach((u) => add("#/for/" + u.slug, "/for/" + u.slug + "/"));

  if (WORK.length) {
    add("#/work", "/work/");
    WORK.forEach((w) => add("#/work/" + w.slug, "/work/" + w.slug + "/"));
  }

  add("#/quote", "/quote/");
  PAGES.forEach((slug) => add("#/" + slug, "/" + slug + "/"));
  return out;
}

// Same shape HLRoutes.href produces for a "#/..." route in static mode.
// Kept here so the products-page script and routes.js can be compared
// against the inventory above, not against each other alone.
function hashDest(hash) {
  let r = String(hash || "");
  if (r.charAt(0) === "#") r = r.slice(1);
  if (r.charAt(0) === "/") r = r.slice(1);
  let q = "";
  const i = r.indexOf("?");
  if (i > -1) { q = r.slice(i + 1); r = r.slice(0, i); }
  r = r.replace(/\/+$/, "");
  return "/" + (r ? r + "/" : "") + (q ? "?" + q : "");
}

function queryRules(data) {
  const items = {};
  (data.PRODS || []).forEach((p) => { items[p.slug] = "/products/" + p.category + "/" + p.slug + "/"; });
  return {
    items: items,
    categories: (data.CATS || []).map((c) => c.slug)
  };
}

// Inline script for /products/ only. Runs from the head, before the
// deferred bundle, and finishes a legacy hash or a preserved ?cat= / ?item=.
function productsScript(data) {
  const rules = queryRules(data);
  return [
    "(function(){",
    "function go(url){",
    "if(typeof window.HL_NAVIGATE===\"function\")return window.HL_NAVIGATE(url,true);",
    "if(window.HLRoutes&&window.HLRoutes.go)return window.HLRoutes.go(url,true);",
    "window.location.replace(url);",
    "}",
    "function fromHash(hash){",
    "var r=String(hash||\"\");",
    "if(r.charAt(0)===\"#\")r=r.slice(1);",
    "if(r.charAt(0)===\"/\")r=r.slice(1);",
    "var q=\"\",i=r.indexOf(\"?\");",
    "if(i>-1){q=r.slice(i+1);r=r.slice(0,i);}",
    "r=r.replace(/^[\\/\\\\]+/,\"\").replace(/\\/+$/,\"\");",
    "return \"/\"+(r?r+\"/\":\"\")+(q?\"?\"+q:\"\");",
    "}",
    "var hash=window.location.hash||\"\";",
    "if(hash.indexOf(\"#/\")===0){go(fromHash(hash));return;}",
    "var params=new URLSearchParams(window.location.search||\"\");",
    "var item=params.get(\"item\")||\"\";",
    "var ITEMS=" + JSON.stringify(rules.items) + ";",
    "if(item){if(ITEMS[item])go(ITEMS[item]);return;}",
    "var cat=(params.get(\"cat\")||\"\").replace(/[^a-z0-9-]/g,\"\");",
    "var CATS=" + JSON.stringify(rules.categories) + ";",
    "if(cat&&CATS.indexOf(cat)!==-1)go(\"/products/\"+cat+\"/\");",
    "})();"
  ].join("");
}

module.exports = { REDIRECT_LINES, hashRoutes, hashDest, queryRules, productsScript };
