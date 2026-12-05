// Accessibility regressions for WCAG 2.2 AA fixes:
// S1 autocomplete, S2 quote errors, S3 skip link + main, M2 contact errors,
// M4 scrollable tables, M5 journey names. The axe pass lives in a11y-axe.js.
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { catalogDom, homeDom, harness, click, type, read, ROOT } = require("./helpers");

const t = harness("A11Y SUITE");
const DIST = path.join(ROOT, "dist");

function described(doc, el) {
  const id = el.getAttribute("aria-describedby");
  const node = id && doc.getElementById(id);
  return node ? node.textContent : "";
}

/* ---------- S1: autocomplete tokens (1.3.5 / H98) ---------- */
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  win.HLQuote.add("signature-tote", 200);
  win.HLQuotePage.render();
  const tokens = { "pd-name": "name", "pd-email": "email", "pd-phone": "tel", "pd-property": "organization" };
  Object.keys(tokens).forEach((id) => {
    t.ok(doc.getElementById(id).getAttribute("autocomplete") === tokens[id], "quote " + id + " autocomplete=" + tokens[id]);
  });
  ["pd-propertyType", "pd-destination", "pd-deliveryDate", "pd-notes"].forEach((id) => {
    const el = doc.getElementById(id);
    t.ok(el && !el.hasAttribute("autocomplete"), "quote " + id + " has no autocomplete token");
  });
}
{
  const doc = catalogDom("#/bespoke").window.document;
  const tokens = { "bf-name": "name", "bf-email": "email", "bf-phone": "tel", "bf-property": "organization" };
  Object.keys(tokens).forEach((id) => {
    t.ok(doc.getElementById(id).getAttribute("autocomplete") === tokens[id], "bespoke " + id + " autocomplete=" + tokens[id]);
  });
  ["bf-propertyType", "bf-projectType", "bf-category", "bf-quantity", "bf-deliveryDate", "bf-notes", "bf-pantone", "bf-material", "bf-dimensions", "bf-packaging"].forEach((id) => {
    const el = doc.getElementById(id);
    t.ok(el && !el.hasAttribute("autocomplete"), "bespoke " + id + " has no autocomplete token");
  });
  t.ok(doc.getElementById("bf-website").getAttribute("autocomplete") === "off", "bespoke honeypot stays autocomplete=off");
}

/* ---------- S2: quote errors name fields, aria-invalid, aria-describedby, focus ---------- */
{
  const dom = catalogDom("#/quote");
  const win = dom.window, doc = win.document;
  win.HLQuote.add("signature-tote", 200);
  win.HLQuotePage.render();
  click(win, doc.getElementById("btnPdf"));
  const err = doc.getElementById("pdError");
  t.ok(err && !err.hidden && err.getAttribute("role") === "alert", "quote error summary is an alert");
  t.ok(/Name/.test(err.textContent) && /Email/.test(err.textContent) && /Property \/ Company \/ Event Name/.test(err.textContent), "quote empty submit names the missing fields");
  ["pd-name", "pd-email", "pd-property"].forEach((id) => {
    const el = doc.getElementById(id);
    t.ok(el.getAttribute("aria-invalid") === "true" && described(doc, el).length > 8, "quote " + id + " aria-invalid + describedby");
  });
  t.ok(doc.activeElement === doc.getElementById("pd-name"), "quote empty submit focuses the first invalid field");
  type(win, doc.getElementById("pd-name"), "Claire");
  type(win, doc.getElementById("pd-property"), "Grand Riviera");
  type(win, doc.getElementById("pd-email"), "not-an-email");
  click(win, doc.getElementById("btnSubmit"));
  t.ok(/name@domain\.com/.test(err.textContent) && /Email/.test(err.textContent), "quote invalid email suggests the format and names the field");
  t.ok(doc.getElementById("pd-email").getAttribute("aria-invalid") === "true" && /name@domain\.com/.test(described(doc, doc.getElementById("pd-email"))), "quote email error is tied to the field");
  t.ok(doc.getElementById("pd-name").getAttribute("aria-invalid") !== "true", "quote valid name is not left invalid");
  t.ok(doc.activeElement === doc.getElementById("pd-email"), "quote invalid email receives focus");
}

/* ---------- M2: contact errors focus the first field and describe it ---------- */
{
  const dom = catalogDom("#/contact");
  const win = dom.window, doc = win.document;
  click(win, doc.getElementById("cfSubmit"));
  const err = doc.getElementById("cfError");
  t.ok(!err.hidden && /Name/.test(err.textContent) && /Email/.test(err.textContent) && /Message/.test(err.textContent), "contact empty submit names Name, Email, and Message");
  ["cf-name", "cf-email", "cf-message"].forEach((id) => {
    const el = doc.getElementById(id);
    t.ok(el.getAttribute("aria-invalid") === "true" && described(doc, el).length > 8, "contact " + id + " aria-invalid + describedby");
  });
  t.ok(doc.activeElement === doc.getElementById("cf-name"), "contact empty submit focuses the first invalid field");
  type(win, doc.getElementById("cf-name"), "Claire");
  type(win, doc.getElementById("cf-message"), "Arrival totes.");
  type(win, doc.getElementById("cf-email"), "claire-at-hotel");
  click(win, doc.getElementById("cfSubmit"));
  t.ok(/name@domain\.com/.test(err.textContent), "contact invalid email suggests name@domain.com");
  t.ok(doc.activeElement === doc.getElementById("cf-email") && doc.getElementById("cf-email").getAttribute("aria-invalid") === "true", "contact invalid email is marked and focused");
}

/* ---------- M5: journey button names start with the visible text (2.5.3) ---------- */
{
  const dom = homeDom();
  const win = dom.window;
  win.matchMedia = (q) => ({
    matches: String(q).indexOf("min-width: 900px") !== -1,
    media: String(q),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {}
  });
  win.eval(read("js/homepage-scenes.js"));
  win.eval(read("js/guest-journey.js"));
  const stops = [...win.document.querySelectorAll(".journey__stop")];
  t.ok(stops.length === 5, "desktop guest journey renders five scene buttons");
  stops.forEach((btn) => {
    const visible = (btn.querySelector(".journey__stop-num").textContent + " " + btn.querySelector(".journey__stop-name").textContent).replace(/\s+/g, " ").trim();
    const name = (btn.getAttribute("aria-label") || btn.textContent || "").replace(/\s+/g, " ").trim();
    t.ok(name.indexOf(visible) === 0, "journey name starts with visible text (“" + visible + "” / “" + name + "”)");
  });
}

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  t.ok(false, "dist exists (run node build.js first)");
  t.done();
}

/* ---------- S3: one main landmark and a skip link on every built page ---------- */
function walkHtml(dir, acc) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkHtml(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}
const pages = walkHtml(DIST, []);
t.ok(pages.length > 80, "built HTML pages checked for landmarks (" + pages.length + ")");
// Legacy redirect stubs. seo-static-scenes-redirects deletes these files;
// they are not documents, so they are not required to carry a main landmark.
const LEGACY_SHIMS = new Set(["products.html", "category.html", "product.html"]);
pages.forEach((file) => {
  const rel = path.relative(DIST, file);
  if (LEGACY_SHIMS.has(rel)) return;
  const doc = new JSDOM(fs.readFileSync(file, "utf8")).window.document;
  const mains = [...doc.querySelectorAll("main")];
  t.ok(mains.length === 1 && mains[0].id === "main", rel + ": exactly one <main id=\"main\"> (" + mains.length + ")");
  const skip = doc.querySelector("a.skip-link");
  const firstLink = doc.body && doc.body.querySelector("a");
  t.ok(skip && skip.getAttribute("href") === "#main" && firstLink === skip, rel + ": skip link is the first link and points at #main");
});

/* ---------- M3: footer column labels are h2, styled as the old h3 ---------- */
{
  const home = new JSDOM(fs.readFileSync(path.join(DIST, "index.html"), "utf8")).window.document;
  const bags = new JSDOM(fs.readFileSync(path.join(DIST, "products", "bags", "index.html"), "utf8")).window.document;
  [home, bags].forEach((doc, i) => {
    const heads = [...doc.querySelectorAll("footer.footer h2")].map((h) => h.textContent.trim());
    t.ok(doc.querySelectorAll("footer.footer h3").length === 0 && heads.join("|") === "The Collection|Design Studio|Programs|Contact", (i ? "bags" : "home") + ": footer headings are h2 and keep the column labels");
  });
  t.ok(/\.footer h2 \{[^}]*font-size:\s*11px/.test(read("css/styles.css")), "footer h2 keeps the 11px label styling");
}

/* ---------- M1: scroll padding matches the 84px sticky header ---------- */
t.ok(/scroll-padding-top:\s*110px/.test(read("css/styles.css")), "html scroll-padding-top is 110px");

/* ---------- M4: scrollable tables are keyboard regions named from the heading ---------- */
{
  const guide = new JSDOM(fs.readFileSync(path.join(DIST, "guides", "custom-hotel-flip-flops", "index.html"), "utf8")).window.document;
  const tables = [...guide.querySelectorAll(".table-wrap")];
  t.ok(tables.length >= 1, "flip-flop guide has a table region");
  tables.forEach((wrap) => {
    t.ok(wrap.getAttribute("tabindex") === "0" && wrap.getAttribute("role") === "region" && (wrap.getAttribute("aria-label") || "").length > 2, "table region is focusable and named: " + wrap.getAttribute("aria-label"));
  });
  const compare = new JSDOM(fs.readFileSync(path.join(DIST, "guides", "350ml-vs-500ml-hotel-bottles", "index.html"), "utf8")).window.document;
  const glance = compare.querySelector('.table-wrap[aria-label="At a glance"]');
  t.ok(glance && glance.getAttribute("tabindex") === "0", "comparison table is named from the nearest heading");
}

/* ---------- M10: collection names stay inline in the sentence ---------- */
{
  const bags = new JSDOM(fs.readFileSync(path.join(DIST, "products", "bags", "index.html"), "utf8")).window.document;
  const line = bags.querySelector(".guide-link__collections");
  t.ok(line && /Curated in:\s*Poolside,\s*Beach Club/.test(line.textContent.replace(/\s+/g, " ")) && !line.querySelector(".col-chip"), "bags collection links stay inline, with the comma attached");
  t.ok(/Curated in:[\s\S]*\./.test(line.textContent), "the curated-in sentence keeps its period");
}

/* ---------- M7: accessibility statement is WCAG 2.2 AA, partial, with a contact route ---------- */
{
  const doc = new JSDOM(fs.readFileSync(path.join(DIST, "accessibility", "index.html"), "utf8")).window.document;
  const text = doc.body.textContent;
  t.ok(/WCAG 2\.2/.test(text) && /partially conforms/.test(text) && /December 5, 2026/.test(text), "statement names WCAG 2.2, partial conformance, and the review date");
  t.ok(/not a certification/.test(text) && !/WCAG 2\.1/.test(text) && !/certified/i.test(text), "statement does not claim certification or WCAG 2.1");
  t.ok(doc.querySelector('a[href="/contact/"]') && doc.querySelector('a[href="mailto:info@hotelluxurysupply.com"]') && doc.querySelector('a[href="tel:+13022039882"]'), "statement keeps a contact route");
  t.ok(/not a tagged PDF/.test(text) && doc.querySelector('a[href="/catalog/accessible/"]'), "statement points at the HTML catalog and names the PDF limit");
  t.ok((doc.body.textContent.match(/Last reviewed December 5, 2026/g) || []).length === 1, "statement has one review date");
  t.ok(!/Effective January 2026/.test(text) && !/screen reader/i.test(text), "statement does not mix in the legal effective date or claim assistive-technology testing");
}
{
  const catalog = new JSDOM(fs.readFileSync(path.join(DIST, "catalog", "index.html"), "utf8")).window.document;
  t.ok(!catalog.getElementById("catalog-html") && catalog.querySelector('a[href="/catalog/accessible/"]'), "catalog download page links to the HTML version and does not embed it");
  const doc = new JSDOM(fs.readFileSync(path.join(DIST, "catalog", "accessible", "index.html"), "utf8")).window.document;
  t.ok(doc.getElementById("catalog-html") && doc.querySelectorAll("#catalog-html article").length >= 30, "HTML catalog lists the pieces on its own page");
  t.ok(/noindex/.test((doc.querySelector('meta[name="robots"]') || {}).content || ""), "HTML catalog is noindex");
  function piece(name) {
    return [...doc.querySelectorAll("#catalog-html article")].find((a) => (a.querySelector("h4") || {}).textContent && a.querySelector("h4").textContent.indexOf(name) !== -1);
  }
  const atelier = piece("Atelier");
  const sovereign = piece("Sovereign");
  const slipper = piece("Cloud Fleece");
  t.ok(atelier && /1,000 at \$58\.99/.test(atelier.textContent) && /Quoted on request/.test(atelier.textContent) && !/1,000\+/.test(atelier.textContent), "Atelier HTML ladder closes at 1,000 and quotes above it");
  t.ok(sovereign && /1,000 at \$17\.99/.test(sovereign.textContent) && /Quoted on request/.test(sovereign.textContent) && !/1,000\+/.test(sovereign.textContent), "Sovereign HTML ladder closes at 1,000 and quotes above it");
  t.ok(slipper && /5,000\+ at \$1\.95/.test(slipper.textContent) && !/Quoted on request/.test(slipper.textContent), "other products keep the open top tier");
  ["350ml-vs-500ml-hotel-bottles", "canvas-vs-woven-leather-tote", "hotel-slipper-materials-compared"].forEach((slug) => {
    const guide = new JSDOM(fs.readFileSync(path.join(DIST, "guides", slug, "index.html"), "utf8")).window.document;
    const empty = [...guide.querySelectorAll("th")].filter((th) => !th.textContent.trim());
    t.ok(empty.length === 0 && guide.querySelector('th') && /Feature/.test(guide.body.innerHTML), slug + ": no empty th; corner cell is Feature");
  });
}
{
  const dom = catalogDom("#/catalog");
  const win = dom.window, doc = win.document;
  click(win, doc.getElementById("catSubmit"));
  const err = doc.getElementById("catError");
  t.ok(!err.hidden && /Name/.test(err.textContent) && /Work email/.test(err.textContent), "catalog empty submit names the fields");
  t.ok(doc.activeElement === doc.getElementById("cat-name") && doc.getElementById("cat-name").getAttribute("aria-invalid") === "true", "catalog focuses and marks the first field");
}
{
  const dom = homeDom();
  const win = dom.window;
  win.eval(read("js/leads.js"));
  win.eval(read("js/concierge-bell.js"));
  const doc = win.document;
  click(win, doc.querySelector(".cbell-submit"));
  const err = doc.getElementById("cbellError");
  t.ok(err && !err.hidden && /Please enter your name/.test(err.textContent), "concierge empty submit shows a message");
  t.ok(doc.getElementById("cbellName").getAttribute("aria-invalid") === "true" && described(doc, doc.getElementById("cbellName")).indexOf("name") !== -1, "concierge name is marked and described");
  t.ok(doc.activeElement === doc.getElementById("cbellName"), "concierge focuses the first invalid field");
  t.ok(/\(required\)/.test(doc.querySelector('label[for="cbellMessage"]').textContent), "concierge message label says required");
}

t.done();
