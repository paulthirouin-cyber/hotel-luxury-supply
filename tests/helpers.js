// Shared jsdom helpers for the HL Supply test suites.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));

const CATALOG_SCRIPTS = [
  "js/routes.js", "js/journal.js", "js/leads.js", "js/main.js", "js/mobile-menu.js", "js/categories.js", "js/products.js",
  "js/collections.js", "js/seo-copy.js", "js/catalog-copy.js", "js/pricing.js", "js/capture.js", "js/quote-store.js", "js/pages.js", "js/catalog.js", "js/quote-pdf.js",
  "js/quote-page.js", "js/bespoke-page.js", "js/bespoke-drawers.js"
];

function stub(win) {
  // Never let a test reach Formspree. Suites that submit install their own fetch.
  win.fetch = () => Promise.reject(new Error("blocked test fetch"));
  win.matchMedia = win.matchMedia || (() => ({ matches: false, addEventListener() {}, addListener() {} }));
  win.scrollTo = () => {};
  win.print = () => { win.__printed = true; };
  win.Element.prototype.scrollIntoView = win.Element.prototype.scrollIntoView || function () {};
  win.IntersectionObserver = win.IntersectionObserver || class { observe(){} unobserve(){} disconnect(){} };
  win.requestAnimationFrame = win.requestAnimationFrame || ((fn) => setTimeout(fn, 0));
}

/** products.html at a given hash route, all scripts executed. */
function catalogDom(hash) {
  const dom = new JSDOM(read("products.html"), {
    runScripts: "outside-only",
    url: "https://test.local/products.html" + (hash || "")
  });
  stub(dom.window);
  dom.window.HL_CATALOG_COPY_DATA = JSON.parse(read("data/catalog-copy.json"));
  dom.window.HL_PRODUCT_SUBHEADINGS = JSON.parse(read("data/product-subheadings.json"));
  CATALOG_SCRIPTS.forEach((f) => dom.window.eval(read(f)));
  return dom;
}

/** index.html with homepage scripts (category cards rendered). */
function homeDom() {
  const dom = new JSDOM(read("index.html"), {
    runScripts: "outside-only",
    url: "https://test.local/index.html"
  });
  stub(dom.window);
  ["js/routes.js", "js/journal.js", "js/categories.js", "js/seo-copy.js", "js/category-section.js"].forEach((f) => dom.window.eval(read(f)));
  return dom;
}

/** The built single-file preview, with location.hash frozen (artifact sandbox). */
function previewDom(previewPath) {
  const html = fs.readFileSync(previewPath, "utf8");
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://artifact.test/p" });
  const win = dom.window;
  stub(win);
  win.eval('window.__FROZEN={get hash(){return ""},set hash(v){}}');
  [...win.document.querySelectorAll("script")].forEach((s) => {
    if (s.textContent.trim()) {
      win.eval(s.textContent.split("window.location.hash").join("window.__FROZEN.hash"));
    }
  });
  return dom;
}

/** Load raw data files in a sandbox window. */
function data() {
  const dom = new JSDOM("", { runScripts: "outside-only" });
  dom.window.HL_CATALOG_COPY_DATA = JSON.parse(read("data/catalog-copy.json"));
  dom.window.HL_PRODUCT_SUBHEADINGS = JSON.parse(read("data/product-subheadings.json"));
  dom.window.eval(read("js/categories.js"));
  dom.window.eval(read("js/products.js"));
  dom.window.eval(read("js/collections.js"));
  dom.window.eval(read("js/seo-copy.js"));
  dom.window.eval(read("js/catalog-copy.js"));
  const ALL_CATS = dom.window.HL_CATEGORIES, ALL_PRODS = dom.window.HL_PRODUCTS;
  const CATS = ALL_CATS.filter((c) => !c.comingSoon); // live categories (what gets pages); ALL_* for data integrity
  const PRODS = ALL_PRODS.filter((p) => CATS.some((c) => c.slug === p.category));
  return { CATS, PRODS, COLS: dom.window.HL_COLLECTIONS, ALL_CATS, ALL_PRODS };
}

function harness(name) {
  let failures = 0;
  return {
    ok(cond, msg) { if (!cond) { failures++; console.log("FAIL:", msg); } },
    warn(msg) { console.log("WARN:", msg); },
    done() {
      console.log(failures === 0 ? `\n${name}: ALL PASSED` : `\n${name}: ${failures} FAILURES`);
      process.exit(failures ? 1 : 0);
    }
  };
}

const click = (win, el) => el.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
const type = (win, el, v) => { el.value = v; el.dispatchEvent(new win.Event("input", { bubbles: true })); };

/** Stub window.fetch as Formspree: records every POST (FormData parsed), answers 200 (or fails on request). */
function spyFormspree(win) {
  const sent = [];
  sent.mode = "ok"; // "ok" | "500" | "network"
  win.fetch = (url, opts) => {
    const fields = {}, files = [];
    for (const [k, v] of opts.body.entries()) {
      if (typeof v === "object" && v && v.name !== undefined && v.size !== undefined) files.push({ field: k, name: v.name, size: v.size });
      else fields[k] = k in fields ? fields[k] + "\n" + v : v;
    }
    sent.push({ url, accept: opts.headers && opts.headers.Accept, fields, files, type: fields.form_type, isFormData: opts.body instanceof win.FormData });
    if (sent.mode === "network") return Promise.reject(new Error("offline"));
    if (sent.mode === "500") return Promise.resolve({ ok: false, status: 500 });
    return Promise.resolve({ ok: true, status: 200 });
  };
  return sent;
}
const flush = () => new Promise((r) => setTimeout(r, 25));

module.exports = { spyFormspree, flush, ROOT, read, exists, stub, catalogDom, homeDom, previewDom, data, harness, click, type };
